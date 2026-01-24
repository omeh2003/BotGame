"""Condition evaluation engine."""

from typing import Union
from bot.models.player import PlayerState
from bot.models.campaign import Condition, ConditionType


def check_condition(player: PlayerState, condition: Condition) -> bool:
    """
    Evaluate a condition against player state.
    Supports nested all/any/not logical operators.
    """
    # Handle logical operators first
    if condition.all is not None:
        return all(check_condition(player, c) for c in condition.all)
    
    if condition.any is not None:
        return any(check_condition(player, c) for c in condition.any)
    
    if condition.not_ is not None:
        return not check_condition(player, condition.not_)
    
    # Handle specific condition types
    if condition.type is None:
        return True  # Empty condition is always true
    
    return _evaluate_condition(player, condition)


def _evaluate_condition(player: PlayerState, condition: Condition) -> bool:
    """Evaluate a specific condition type."""
    cond_type = condition.type
    
    # Get the key (handle aliases)
    key = condition.key or condition.stat
    value = condition.value
    
    if cond_type == ConditionType.STAT_GTE:
        if key is None or value is None:
            return False
        return player.get_stat(key) >= int(value)
    
    elif cond_type == ConditionType.STAT_LTE:
        if key is None or value is None:
            return False
        return player.get_stat(key) <= int(value)
    
    elif cond_type == ConditionType.RESOURCE_GTE:
        if key is None or value is None:
            return False
        return player.get_resource(key) >= int(value)
    
    elif cond_type == ConditionType.RESOURCE_LTE:
        if key is None or value is None:
            return False
        return player.get_resource(key) <= int(value)
    
    elif cond_type == ConditionType.REPUTATION_GTE:
        faction = condition.faction
        if faction is None or value is None:
            return False
        return player.reputation.get(faction, 0) >= int(value)
    
    elif cond_type == ConditionType.HAS_ITEM:
        item_id = condition.id or condition.item
        if item_id is None:
            return False
        return item_id in player.items
    
    elif cond_type == ConditionType.NOT_HAS_ITEM:
        item_id = condition.id or condition.item
        if item_id is None:
            return True
        return item_id not in player.items
    
    elif cond_type == ConditionType.HAS_STATUS:
        status_id = condition.id or condition.status
        if status_id is None:
            return False
        return status_id in player.statuses
    
    elif cond_type == ConditionType.NOT_HAS_STATUS:
        status_id = condition.id or condition.status
        if status_id is None:
            return True
        return status_id not in player.statuses
    
    elif cond_type == ConditionType.FLAG_IS:
        flag = condition.flag or condition.key
        if flag is None:
            return False
        expected = condition.value if condition.value is not None else True
        return player.flags.get(flag, False) == expected
    
    return False


def check_conditions(player: PlayerState, conditions: list[Condition]) -> bool:
    """Check all conditions in a list (implicit AND)."""
    if not conditions:
        return True
    return all(check_condition(player, c) for c in conditions)
