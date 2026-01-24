"""Start command and archetype selection handlers."""

from html import escape
from aiogram import Router, F
from aiogram.filters import Command
from aiogram.types import Message, CallbackQuery, InlineKeyboardMarkup, InlineKeyboardButton
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup

from bot.db.repository import PlayerRepository
from bot.models.player import ARCHETYPES
from bot.engine.loader import get_campaign, list_campaigns

router = Router()
repo = PlayerRepository()


class GameStates(StatesGroup):
    """FSM states for the game."""
    selecting_campaign = State()
    selecting_archetype = State()
    playing = State()


@router.message(Command("start"))
async def cmd_start(message: Message, state: FSMContext):
    """Handle /start command."""
    user_id = message.from_user.id
    
    # Check if player exists
    player = await repo.get_player(user_id)
    
    if player:
        # Existing player - ask if they want to continue or restart
        keyboard = InlineKeyboardMarkup(inline_keyboard=[
            [InlineKeyboardButton(text="▶️ Продолжить игру", callback_data="continue_game")],
            [InlineKeyboardButton(text="🔄 Начать заново", callback_data="restart_game")],
        ])
        
        campaign_name = escape(player.campaign_id)
        archetype_name = escape(ARCHETYPES.get(player.archetype, {}).get('name', 'Неизвестно'))
        
        await message.answer(
            f"<b>Добро пожаловать назад, агент.</b>\n\n"
            f"Вы находитесь в кампании: <i>{campaign_name}</i>\n"
            f"Архетип: <i>{archetype_name}</i>",
            reply_markup=keyboard,
            parse_mode="HTML"
        )
    else:
        # New player - start campaign selection
        await show_campaign_selection(message, state)


async def show_campaign_selection(message: Message, state: FSMContext):
    """Show available campaigns."""
    campaigns = list_campaigns()
    
    if not campaigns:
        await message.answer(
            "⚠️ <b>Нет доступных кампаний.</b>\n\n"
            "Убедитесь, что папка <code>campaigns/</code> содержит хотя бы одну кампанию.",
            parse_mode="HTML"
        )
        return
    
    buttons = []
    for campaign_id in campaigns:
        campaign = get_campaign(campaign_id)
        if campaign:
            title = campaign.campaign.title
        else:
            title = campaign_id
        buttons.append([InlineKeyboardButton(
            text=f"📜 {title}",
            callback_data=f"campaign_{campaign_id}"
        )])
    
    keyboard = InlineKeyboardMarkup(inline_keyboard=buttons)
    
    await message.answer(
        "⚔️ <b>WARHAMMER 40,000: ТЕНИ ИМПЕРИУМА</b>\n\n"
        "<i>В мрачной тьме далёкого будущего есть только война...</i>\n\n"
        "Выберите кампанию:",
        reply_markup=keyboard,
        parse_mode="HTML"
    )
    await state.set_state(GameStates.selecting_campaign)


@router.callback_query(F.data == "restart_game")
async def on_restart(callback: CallbackQuery, state: FSMContext):
    """Handle restart game request."""
    await repo.delete_player(callback.from_user.id)
    await callback.answer("Прогресс сброшен")
    await show_campaign_selection(callback.message, state)


@router.callback_query(F.data == "continue_game")
async def on_continue(callback: CallbackQuery, state: FSMContext):
    """Handle continue game request."""
    from bot.handlers.game import render_current_scene
    
    player = await repo.get_player(callback.from_user.id)
    if not player:
        await callback.answer("Игрок не найден")
        return
    
    await state.set_state(GameStates.playing)
    await render_current_scene(callback.message, player)
    await callback.answer()


@router.callback_query(F.data.startswith("campaign_"))
async def on_campaign_selected(callback: CallbackQuery, state: FSMContext):
    """Handle campaign selection."""
    campaign_id = callback.data[9:]  # Remove "campaign_" prefix
    
    campaign = get_campaign(campaign_id)
    if not campaign:
        await callback.answer("Кампания не найдена", show_alert=True)
        return
    
    # Save selected campaign
    await state.update_data(campaign_id=campaign_id)
    
    # Show archetype selection
    await show_archetype_selection(callback.message, campaign_id)
    await state.set_state(GameStates.selecting_archetype)
    await callback.answer()


async def show_archetype_selection(message: Message, campaign_id: str):
    """Show archetype selection."""
    buttons = []
    
    for arch_id, arch_data in ARCHETYPES.items():
        buttons.append([InlineKeyboardButton(
            text=f"🎭 {arch_data['name']}",
            callback_data=f"archetype_{arch_id}"
        )])
    
    keyboard = InlineKeyboardMarkup(inline_keyboard=buttons)
    
    # Build description
    descriptions = []
    for arch_id, arch_data in ARCHETYPES.items():
        name = escape(arch_data['name'])
        desc = escape(arch_data['description'])
        descriptions.append(f"<b>{name}</b>\n<i>{desc}</i>")
    
    await message.edit_text(
        "👤 <b>Выберите архетип персонажа:</b>\n\n" +
        "\n\n".join(descriptions),
        reply_markup=keyboard,
        parse_mode="HTML"
    )


@router.callback_query(F.data.startswith("archetype_"), GameStates.selecting_archetype)
async def on_archetype_selected(callback: CallbackQuery, state: FSMContext):
    """Handle archetype selection and start the game."""
    from bot.handlers.game import render_current_scene
    
    archetype_id = callback.data[10:]  # Remove "archetype_" prefix
    
    if archetype_id not in ARCHETYPES:
        await callback.answer("Неверный архетип", show_alert=True)
        return
    
    data = await state.get_data()
    campaign_id = data.get("campaign_id")
    
    if not campaign_id:
        await callback.answer("Ошибка: кампания не выбрана", show_alert=True)
        return
    
    campaign = get_campaign(campaign_id)
    if not campaign:
        await callback.answer("Кампания не найдена", show_alert=True)
        return
    
    # Create player
    archetype_data = ARCHETYPES[archetype_id]
    player = await repo.create_player(
        user_id=callback.from_user.id,
        campaign_id=campaign_id,
        start_node=campaign.start_node,
        archetype=archetype_id,
        archetype_data=archetype_data
    )
    
    await callback.answer(f"Вы выбрали: {archetype_data['name']}")
    await state.set_state(GameStates.playing)
    
    # Show first scene
    await render_current_scene(callback.message, player, is_new=True)


@router.message(Command("status"))
async def cmd_status(message: Message):
    """Show current player status, then re-render scene with buttons."""
    from bot.handlers.game import render_current_scene
    
    player = await repo.get_player(message.from_user.id)
    
    if not player:
        await message.answer("У вас нет активной игры. Используйте /start")
        return
    
    archetype_name = escape(ARCHETYPES.get(player.archetype, {}).get("name", "Неизвестно"))
    
    # Stats
    stats_text = (
        f"💪 Сила: {player.might}\n"
        f"🏃 Ловкость: {player.agility}\n"
        f"🧠 Интеллект: {player.intellect}\n"
        f"🔮 Воля: {player.willpower}\n"
        f"⚙️ Техника: {player.tech}"
    )
    
    # Resources
    resources_text = (
        f"❤️ Здоровье: {player.hp}/{player.max_hp}\n"
        f"🔫 Патроны: {player.ammo}\n"
        f"💉 Аптечки: {player.medkits}\n"
        f"💰 Троны: {player.throne}\n"
        f"☠️ Порча: {player.corruption}\n"
        f"👁️ Подозрение: {player.suspicion}"
    )
    
    # Reputation
    rep_lines = []
    for faction, value in player.reputation.items():
        rep_lines.append(f"  {escape(faction)}: {value}")
    rep_text = "\n".join(rep_lines) if rep_lines else "  Нет"
    
    # Items
    items_text = ", ".join(escape(i) for i in player.items) if player.items else "Пусто"
    
    # Statuses
    statuses_text = ", ".join(escape(s) for s in player.statuses) if player.statuses else "Нет"
    
    # Send status
    await message.answer(
        f"📋 <b>СТАТУС АГЕНТА</b>\n\n"
        f"🎭 Архетип: <i>{archetype_name}</i>\n"
        f"📍 Узел: <code>{escape(player.current_node)}</code>\n\n"
        f"<b>Характеристики:</b>\n{stats_text}\n\n"
        f"<b>Ресурсы:</b>\n{resources_text}\n\n"
        f"<b>Репутация:</b>\n{rep_text}\n\n"
        f"<b>Инвентарь:</b> {items_text}\n\n"
        f"<b>Статусы:</b> {statuses_text}",
        parse_mode="HTML"
    )
    
    # Re-render current scene with buttons below status
    await render_current_scene(message, player, is_new=True)


@router.message(Command("help"))
async def cmd_help(message: Message):
    """Show help message."""
    await message.answer(
        "📖 <b>СПРАВКА</b>\n\n"
        "<b>Команды:</b>\n"
        "/start - Начать игру или продолжить\n"
        "/status - Показать статус персонажа\n"
        "/help - Эта справка\n\n"
        "<b>Как играть:</b>\n"
        "1. Читайте текст сцены\n"
        "2. Выбирайте действие кнопками\n"
        "3. Некоторые действия требуют проверок навыков\n"
        "4. Следите за ресурсами и порчей\n\n"
        "<i>В мрачной тьме далёкого будущего есть только война...</i>",
        parse_mode="HTML"
    )
