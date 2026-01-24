"""Main game loop handlers."""

import logging
from html import escape
from typing import Optional

from aiogram import Router, F
from aiogram.types import Message, CallbackQuery, InlineKeyboardMarkup, InlineKeyboardButton
from aiogram.fsm.context import FSMContext

from bot.db.repository import PlayerRepository
from bot.models.player import PlayerState
from bot.models.campaign import Campaign, Node, Option
from bot.engine.loader import get_campaign
from bot.engine.conditions import check_conditions
from bot.engine.effects import apply_effects
from bot.engine.dice import skill_check
from bot.engine.scene import (
    build_keyboard,
    format_scene_text,
    format_status_bar,
    format_skill_check_result,
    get_option_by_callback,
    get_available_options,
)

logger = logging.getLogger(__name__)

router = Router()
repo = PlayerRepository()


async def render_current_scene(
    message: Message,
    player: PlayerState,
    additional_messages: Optional[list[str]] = None,
    is_new: bool = False
) -> None:
    """Render the current scene for the player."""
    campaign = get_campaign(player.campaign_id)
    if not campaign:
        await message.edit_text("❌ Ошибка: кампания не найдена")
        return
    
    node = campaign.get_node(player.current_node)
    if not node:
        await message.edit_text(f"❌ Ошибка: узел '{escape(player.current_node)}' не найден")
        return
    
    # Build scene text
    text = format_scene_text(player, node, additional_messages)
    
    # Add status bar
    status = format_status_bar(player)
    full_text = f"{text}\n\n{'─' * 20}\n{status}"
    
    # Build keyboard
    keyboard = build_keyboard(player, node)
    
    # Check for dead end (no available options) - add restart button
    if not keyboard:
        full_text += "\n\n<i>[Конец пути]</i>"
        keyboard = InlineKeyboardMarkup(inline_keyboard=[
            [InlineKeyboardButton(text="🔄 Начать заново", callback_data="restart_game")]
        ])
    
    # Send or edit message
    try:
        if is_new:
            await message.answer(
                full_text,
                reply_markup=keyboard,
                parse_mode="HTML"
            )
        else:
            await message.edit_text(
                full_text,
                reply_markup=keyboard,
                parse_mode="HTML"
            )
    except Exception as e:
        # Fallback if edit fails
        logger.warning(f"Failed to edit message: {e}")
        await message.answer(
            full_text,
            reply_markup=keyboard,
            parse_mode="HTML"
        )


async def process_option(
    player: PlayerState,
    campaign: Campaign,
    option: Option
) -> tuple[bool, list[str]]:
    """
    Process selected option: run checks, apply effects, determine next node.
    Returns (overall_success, messages).
    """
    messages = []
    overall_success = True
    action = option.action
    
    # Run skill checks
    for check in action.checks:
        result = skill_check(player, check.stat, check.dc)
        
        # Format check result message
        check_msg = format_skill_check_result(
            result.success,
            result.stat,
            result.roll,
            result.modifier,
            result.total,
            result.dc
        )
        messages.append(check_msg)
        
        if result.success:
            # Apply on_success effects
            effect_result = apply_effects(player, check.on_success, campaign)
            messages.extend(effect_result.messages)
        else:
            overall_success = False
            # Apply on_fail effects
            effect_result = apply_effects(player, check.on_fail, campaign)
            messages.extend(effect_result.messages)
    
    # Apply action effects
    effect_result = apply_effects(player, action.effects, campaign)
    messages.extend(effect_result.messages)
    
    # Determine next node
    if action.goto:
        if action.goto.next:
            player.current_node = action.goto.next
        elif overall_success and action.goto.success:
            player.current_node = action.goto.success
        elif not overall_success and action.goto.fail:
            player.current_node = action.goto.fail
        elif action.goto.success:
            # Default to success if only success path exists
            player.current_node = action.goto.success
    
    return overall_success, messages


async def process_on_enter_effects(
    player: PlayerState,
    campaign: Campaign,
    node: Node
) -> list[str]:
    """Process on_enter effects for a node."""
    if not node.on_enter:
        return []
    
    result = apply_effects(player, node.on_enter, campaign)
    return result.messages


@router.callback_query(F.data.startswith("opt_") | F.data.regexp(r"^[a-z_]+$"))
async def on_option_selected(callback: CallbackQuery, state: FSMContext):
    """Handle option selection in game."""
    user_id = callback.from_user.id
    
    # Get player state
    player = await repo.get_player(user_id)
    if not player:
        await callback.answer("Игра не найдена. Используйте /start")
        return
    
    # Get campaign
    campaign = get_campaign(player.campaign_id)
    if not campaign:
        await callback.answer("Кампания не найдена", show_alert=True)
        return
    
    # Get current node
    node = campaign.get_node(player.current_node)
    if not node:
        await callback.answer("Узел не найден", show_alert=True)
        return
    
    # Find selected option
    option_data = get_option_by_callback(node, callback.data)
    if not option_data:
        await callback.answer("Действие не найдено")
        return
    
    index, option = option_data
    
    # Verify conditions are still met
    if not check_conditions(player, option.conditions):
        await callback.answer("Это действие больше недоступно", show_alert=True)
        return
    
    # Log action
    old_node = player.current_node
    await repo.log_action(
        user_id=user_id,
        action_type="option_selected",
        node_from=old_node,
        details={"option_index": index, "option_label": option.label}
    )
    
    # Process the option
    success, messages = await process_option(player, campaign, option)
    
    # Process on_enter effects for new node (if changed)
    if player.current_node != old_node:
        new_node = campaign.get_node(player.current_node)
        if new_node:
            enter_messages = await process_on_enter_effects(player, campaign, new_node)
            messages.extend(enter_messages)
        
        await repo.log_action(
            user_id=user_id,
            action_type="node_transition",
            node_from=old_node,
            node_to=player.current_node
        )
    
    # Save player state
    await repo.save_player(player)
    
    # Check for death
    if player.hp <= 0:
        await callback.message.edit_text(
            "💀 <b>ВЫ ПОГИБЛИ</b>\n\n"
            "<i>Ваше тело останется безымянным в бесконечных коридорах улья. "
            "Империум не заметит вашей потери.</i>\n\n"
            "Используйте /start чтобы начать заново.",
            parse_mode="HTML"
        )
        await callback.answer("Вы погибли...")
        return
    
    # Render new scene
    await render_current_scene(callback.message, player, messages)
    await callback.answer()


@router.callback_query()
async def on_unknown_callback(callback: CallbackQuery):
    """Handle unknown callback queries."""
    logger.warning(f"Unknown callback: {callback.data}")
    await callback.answer("Неизвестное действие")
