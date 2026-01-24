"""Dice rolling and skill check engine with deterministic seeding."""

import random
from dataclasses import dataclass
from typing import Optional

from bot.models.player import PlayerState


@dataclass
class SkillCheckResult:
    """Result of a skill check."""
    success: bool
    roll: int
    modifier: int
    total: int
    dc: int
    stat: str


def seeded_roll(seed: int, counter: int, sides: int = 20) -> int:
    """
    Generate a deterministic roll based on seed and counter.
    This allows reproducing the same sequence of rolls.
    """
    rng = random.Random(seed + counter)
    return rng.randint(1, sides)


def skill_check(
    player: PlayerState,
    stat: str,
    dc: int,
    modifier_bonus: int = 0
) -> SkillCheckResult:
    """
    Perform a skill check.
    
    Args:
        player: Player state
        stat: Stat name to check (might, agility, intellect, willpower, tech)
        dc: Difficulty class to beat
        modifier_bonus: Additional bonus/penalty to the roll
    
    Returns:
        SkillCheckResult with success status and roll details
    """
    # Get roll using seeded random
    roll = seeded_roll(player.rng_seed, player.rng_counter, 20)
    
    # Increment counter for next roll
    player.rng_counter += 1
    
    # Calculate modifier from stat (stat - 10 gives -X to +X range)
    stat_value = player.get_stat(stat)
    modifier = (stat_value - 10) + modifier_bonus
    
    total = roll + modifier
    success = total >= dc
    
    return SkillCheckResult(
        success=success,
        roll=roll,
        modifier=modifier,
        total=total,
        dc=dc,
        stat=stat
    )


def roll_dice(sides: int = 20, count: int = 1) -> list[int]:
    """Roll multiple dice (non-deterministic, for general use)."""
    return [random.randint(1, sides) for _ in range(count)]


def roll_table_weighted(
    player: PlayerState,
    weights: list[int]
) -> int:
    """
    Roll on a weighted table and return the index.
    Uses seeded random for determinism.
    """
    total_weight = sum(weights)
    roll = seeded_roll(player.rng_seed, player.rng_counter, total_weight)
    player.rng_counter += 1
    
    cumulative = 0
    for i, weight in enumerate(weights):
        cumulative += weight
        if roll <= cumulative:
            return i
    
    return len(weights) - 1  # Fallback to last entry
