"""Effect application engine."""

from html import escape
from typing import Optional, TYPE_CHECKING
from dataclasses import dataclass, field

from bot.models.player import PlayerState
from bot.models.campaign import Effect, EffectType

if TYPE_CHECKING:
    from bot.models.campaign import Campaign


@dataclass
class EffectResult:
    """Result of applying effects, including any messages to show."""
    messages: list[str] = field(default_factory=list)
    rolled_effects: list[Effect] = field(default_factory=list)


def apply_effect(
    player: PlayerState,
    effect: Effect,
    campaign: Optional["Campaign"] = None
) -> EffectResult:
    """
    Apply a single effect to player state.
    Returns any messages generated.
    """
    result = EffectResult()
    effect_type = effect.type
    
    if effect_type == EffectType.MODIFY_STAT:
        key = effect.key or effect.stat
        if key and effect.delta is not None:
            player.modify_stat(key, effect.delta)
    
    elif effect_type == EffectType.MODIFY_RESOURCE:
        key = effect.key
        if key and effect.delta is not None:
            player.modify_resource(key, effect.delta)
    
    elif effect_type == EffectType.MODIFY_REPUTATION:
        faction = effect.faction
        if faction and effect.delta is not None:
            current = player.reputation.get(faction, 0)
            player.reputation[faction] = current + effect.delta
    
    elif effect_type == EffectType.ADD_ITEM:
        item_id = effect.id or effect.item
        if item_id and item_id not in player.items:
            player.items.append(item_id)
    
    elif effect_type == EffectType.REMOVE_ITEM:
        item_id = effect.id or effect.item
        if item_id and item_id in player.items:
            player.items.remove(item_id)
    
    elif effect_type == EffectType.ADD_STATUS:
        status_id = effect.id or effect.status
        if status_id and status_id not in player.statuses:
            player.statuses.append(status_id)
    
    elif effect_type == EffectType.REMOVE_STATUS:
        status_id = effect.id or effect.status
        if status_id and status_id in player.statuses:
            player.statuses.remove(status_id)
    
    elif effect_type == EffectType.SET_FLAG:
        flag = effect.flag or effect.key
        if flag:
            value = effect.value if effect.value is not None else True
            player.flags[flag] = bool(value)
    
    elif effect_type == EffectType.ROLL_TABLE:
        if effect.table and campaign:
            table = campaign.get_table(effect.table)
            if table:
                from bot.engine.dice import roll_table_weighted
                weights = [entry.weight for entry in table]
                index = roll_table_weighted(player, weights)
                entry = table[index]
                # Apply effects from rolled entry
                for sub_effect in entry.effects:
                    sub_result = apply_effect(player, sub_effect, campaign)
                    result.messages.extend(sub_result.messages)
                    result.rolled_effects.append(sub_effect)
    
    elif effect_type == EffectType.MESSAGE:
        if effect.text:
            # Escape and wrap in italic for effect messages
            result.messages.append(f"💬 <i>{escape(effect.text)}</i>")
    
    return result


def apply_effects(
    player: PlayerState,
    effects: list[Effect],
    campaign: Optional["Campaign"] = None
) -> EffectResult:
    """Apply a list of effects and collect all messages."""
    combined_result = EffectResult()
    
    for effect in effects:
        result = apply_effect(player, effect, campaign)
        combined_result.messages.extend(result.messages)
        combined_result.rolled_effects.extend(result.rolled_effects)
    
    return combined_result
