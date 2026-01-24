"""Scene rendering engine."""

from html import escape
from typing import Optional
from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton

from bot.models.player import PlayerState
from bot.models.campaign import Campaign, Node, Option
from bot.engine.conditions import check_conditions


def get_available_options(player: PlayerState, node: Node) -> list[tuple[int, Option]]:
    """
    Get list of available options based on player conditions.
    Returns tuples of (index, option).
    """
    available = []
    for i, option in enumerate(node.options):
        if check_conditions(player, option.conditions):
            available.append((i, option))
    return available


def build_keyboard(
    player: PlayerState,
    node: Node,
    max_buttons_per_row: int = 1
) -> Optional[InlineKeyboardMarkup]:
    """Build inline keyboard from available options."""
    available = get_available_options(player, node)
    
    if not available:
        return None
    
    buttons = []
    current_row = []
    
    for i, option in available:
        # Use option id or index as callback data
        callback_data = option.id or f"opt_{i}"
        button = InlineKeyboardButton(
            text=option.label,
            callback_data=callback_data
        )
        current_row.append(button)
        
        if len(current_row) >= max_buttons_per_row:
            buttons.append(current_row)
            current_row = []
    
    if current_row:
        buttons.append(current_row)
    
    return InlineKeyboardMarkup(inline_keyboard=buttons)


def format_scene_text(
    player: PlayerState,
    node: Node,
    additional_messages: Optional[list[str]] = None
) -> str:
    """
    Format scene text with player state info.
    Includes status bar and any additional messages.
    Uses HTML formatting.
    """
    parts = []
    
    # Scene text (escape HTML entities)
    scene_text = escape(node.get_text())
    parts.append(scene_text)
    
    # Additional messages (from effects/checks) - already HTML formatted, don't escape
    if additional_messages:
        for msg in additional_messages:
            parts.append(f"\n{msg}")
    
    return "\n\n".join(parts)


def format_status_bar(player: PlayerState) -> str:
    """Format a compact status bar for the player."""
    parts = []
    
    # Health
    hp_bar = "❤️" * min(player.hp // 5, 4) + "🖤" * max(0, 4 - player.hp // 5)
    parts.append(f"{hp_bar} {player.hp}/{player.max_hp}")
    
    # Resources
    if player.ammo > 0:
        parts.append(f"🔫 {player.ammo}")
    if player.medkits > 0:
        parts.append(f"💉 {player.medkits}")
    if player.throne > 0:
        parts.append(f"💰 {player.throne}")
    
    # Corruption/Suspicion
    if player.corruption > 0:
        parts.append(f"☠️ {player.corruption}")
    if player.suspicion > 0:
        parts.append(f"👁️ {player.suspicion}")
    
    return " | ".join(parts)


def format_skill_check_result(
    success: bool,
    stat: str,
    roll: int,
    modifier: int,
    total: int,
    dc: int
) -> str:
    """Format a skill check result message (HTML)."""
    stat_names = {
        "might": "Сила",
        "agility": "Ловкость",
        "intellect": "Интеллект",
        "willpower": "Воля",
        "tech": "Техника"
    }
    stat_display = stat_names.get(stat, stat.capitalize())
    
    mod_sign = "+" if modifier >= 0 else ""
    result_emoji = "✅" if success else "❌"
    
    return (
        f"🎲 <b>Проверка {escape(stat_display)}</b> (DC {dc})\n"
        f"Бросок: {roll} {mod_sign}{modifier} = {total} {result_emoji}"
    )


def get_option_by_callback(node: Node, callback_data: str) -> Optional[tuple[int, Option]]:
    """Get option by callback data."""
    # Check by explicit id first
    for i, option in enumerate(node.options):
        if option.id == callback_data:
            return (i, option)
    
    # Check by index format
    if callback_data.startswith("opt_"):
        try:
            index = int(callback_data[4:])
            if 0 <= index < len(node.options):
                return (index, node.options[index])
        except ValueError:
            pass
    
    return None
