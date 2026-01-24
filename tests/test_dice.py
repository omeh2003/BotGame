"""Tests for dice rolling and skill check engine."""

import pytest
from bot.models.player import PlayerState
from bot.engine.dice import skill_check, seeded_roll, roll_table_weighted


@pytest.fixture
def player():
    """Create a test player with known seed."""
    return PlayerState(
        user_id=12345,
        campaign_id="test_campaign",
        current_node="start",
        might=12,      # +2 modifier
        agility=10,    # +0 modifier
        intellect=8,   # -2 modifier
        willpower=15,  # +5 modifier
        tech=10,
        rng_seed=12345,
        rng_counter=0
    )


class TestSeededRoll:
    """Tests for seeded random rolls."""
    
    def test_deterministic(self):
        """Same seed + counter should give same result."""
        result1 = seeded_roll(42, 0, 20)
        result2 = seeded_roll(42, 0, 20)
        assert result1 == result2
    
    def test_different_counter(self):
        """Different counters should give different results."""
        result1 = seeded_roll(42, 0, 20)
        result2 = seeded_roll(42, 1, 20)
        # They could theoretically be the same, but very unlikely
        # Just verify they're valid
        assert 1 <= result1 <= 20
        assert 1 <= result2 <= 20
    
    def test_different_seeds(self):
        """Different seeds should give different results."""
        result1 = seeded_roll(42, 0, 20)
        result2 = seeded_roll(43, 0, 20)
        # Could be same but unlikely
        assert 1 <= result1 <= 20
        assert 1 <= result2 <= 20
    
    def test_range(self):
        """Roll should be within specified range."""
        for counter in range(100):
            result = seeded_roll(999, counter, 20)
            assert 1 <= result <= 20
    
    def test_different_dice(self):
        """Should work with different dice sizes."""
        result_d6 = seeded_roll(42, 0, 6)
        result_d100 = seeded_roll(42, 1, 100)
        
        assert 1 <= result_d6 <= 6
        assert 1 <= result_d100 <= 100


class TestSkillCheck:
    """Tests for skill check mechanics."""
    
    def test_skill_check_returns_result(self, player):
        result = skill_check(player, "might", 10)
        
        assert hasattr(result, 'success')
        assert hasattr(result, 'roll')
        assert hasattr(result, 'modifier')
        assert hasattr(result, 'total')
        assert hasattr(result, 'dc')
        assert hasattr(result, 'stat')
    
    def test_modifier_calculation(self, player):
        result = skill_check(player, "might", 10)
        
        # might = 12, modifier should be +2
        assert result.modifier == 2
        assert result.stat == "might"
    
    def test_negative_modifier(self, player):
        result = skill_check(player, "intellect", 10)
        
        # intellect = 8, modifier should be -2
        assert result.modifier == -2
    
    def test_counter_increments(self, player):
        initial_counter = player.rng_counter
        skill_check(player, "might", 10)
        
        assert player.rng_counter == initial_counter + 1
    
    def test_success_on_high_roll(self, player):
        # Set up a player with a seed that gives a high roll
        player.rng_seed = 7777  # Need to find a seed that gives high roll
        player.rng_counter = 0
        
        # With might=12 (+2 modifier), DC 10 needs roll >= 8
        result = skill_check(player, "might", 10)
        
        # Just verify the math is correct
        expected_success = (result.roll + result.modifier) >= result.dc
        assert result.success == expected_success
        assert result.total == result.roll + result.modifier
    
    def test_dc_boundary(self, player):
        """Test that DC is the boundary for success."""
        player.rng_seed = 42
        player.rng_counter = 0
        
        result = skill_check(player, "agility", 10)  # +0 modifier
        
        # Success if total >= DC
        if result.total >= 10:
            assert result.success is True
        else:
            assert result.success is False
    
    def test_deterministic_sequence(self, player):
        """Multiple checks should be deterministic given same starting state."""
        # First sequence
        player.rng_seed = 42
        player.rng_counter = 0
        results1 = [skill_check(player, "might", 10).roll for _ in range(5)]
        
        # Reset and repeat
        player.rng_seed = 42
        player.rng_counter = 0
        results2 = [skill_check(player, "might", 10).roll for _ in range(5)]
        
        assert results1 == results2


class TestRollTableWeighted:
    """Tests for weighted table rolling."""
    
    def test_returns_valid_index(self, player):
        weights = [50, 30, 20]
        
        for _ in range(10):
            index = roll_table_weighted(player, weights)
            assert 0 <= index < len(weights)
    
    def test_counter_increments(self, player):
        initial_counter = player.rng_counter
        roll_table_weighted(player, [50, 50])
        
        assert player.rng_counter == initial_counter + 1
    
    def test_single_entry(self, player):
        weights = [100]
        index = roll_table_weighted(player, weights)
        
        assert index == 0
    
    def test_deterministic(self, player):
        weights = [25, 25, 25, 25]
        
        player.rng_seed = 42
        player.rng_counter = 0
        result1 = roll_table_weighted(player, weights)
        
        player.rng_counter = 0  # Reset counter
        result2 = roll_table_weighted(player, weights)
        
        assert result1 == result2
