"""Tests for condition evaluation engine."""

import pytest
from bot.models.player import PlayerState
from bot.models.campaign import Condition, ConditionType
from bot.engine.conditions import check_condition, check_conditions


@pytest.fixture
def player():
    """Create a test player."""
    return PlayerState(
        user_id=12345,
        campaign_id="test_campaign",
        current_node="start",
        might=12,
        agility=10,
        intellect=14,
        willpower=8,
        tech=11,
        hp=15,
        ammo=5,
        throne=100,
        corruption=2,
        reputation={"inquisition": 3, "mechanicus": 1},
        items=["lasgun", "medkit"],
        statuses=["blessed"],
        flags={"met_informant": True, "found_clue": False}
    )


class TestStatConditions:
    """Tests for stat-based conditions."""
    
    def test_stat_gte_pass(self, player):
        condition = Condition(type=ConditionType.STAT_GTE, stat="might", value=10)
        assert check_condition(player, condition) is True
    
    def test_stat_gte_fail(self, player):
        condition = Condition(type=ConditionType.STAT_GTE, stat="willpower", value=10)
        assert check_condition(player, condition) is False
    
    def test_stat_lte_pass(self, player):
        condition = Condition(type=ConditionType.STAT_LTE, stat="willpower", value=10)
        assert check_condition(player, condition) is True
    
    def test_stat_lte_fail(self, player):
        condition = Condition(type=ConditionType.STAT_LTE, stat="intellect", value=10)
        assert check_condition(player, condition) is False


class TestResourceConditions:
    """Tests for resource-based conditions."""
    
    def test_resource_gte_pass(self, player):
        condition = Condition(type=ConditionType.RESOURCE_GTE, key="ammo", value=5)
        assert check_condition(player, condition) is True
    
    def test_resource_gte_fail(self, player):
        condition = Condition(type=ConditionType.RESOURCE_GTE, key="ammo", value=10)
        assert check_condition(player, condition) is False
    
    def test_resource_lte_pass(self, player):
        condition = Condition(type=ConditionType.RESOURCE_LTE, key="corruption", value=5)
        assert check_condition(player, condition) is True


class TestReputationConditions:
    """Tests for reputation-based conditions."""
    
    def test_reputation_gte_pass(self, player):
        condition = Condition(type=ConditionType.REPUTATION_GTE, faction="inquisition", value=2)
        assert check_condition(player, condition) is True
    
    def test_reputation_gte_fail(self, player):
        condition = Condition(type=ConditionType.REPUTATION_GTE, faction="inquisition", value=5)
        assert check_condition(player, condition) is False
    
    def test_reputation_unknown_faction(self, player):
        condition = Condition(type=ConditionType.REPUTATION_GTE, faction="unknown", value=1)
        assert check_condition(player, condition) is False


class TestItemConditions:
    """Tests for item-based conditions."""
    
    def test_has_item_pass(self, player):
        condition = Condition(type=ConditionType.HAS_ITEM, id="lasgun")
        assert check_condition(player, condition) is True
    
    def test_has_item_fail(self, player):
        condition = Condition(type=ConditionType.HAS_ITEM, id="plasma_gun")
        assert check_condition(player, condition) is False
    
    def test_not_has_item_pass(self, player):
        condition = Condition(type=ConditionType.NOT_HAS_ITEM, id="plasma_gun")
        assert check_condition(player, condition) is True
    
    def test_not_has_item_fail(self, player):
        condition = Condition(type=ConditionType.NOT_HAS_ITEM, id="lasgun")
        assert check_condition(player, condition) is False


class TestStatusConditions:
    """Tests for status-based conditions."""
    
    def test_has_status_pass(self, player):
        condition = Condition(type=ConditionType.HAS_STATUS, status="blessed")
        assert check_condition(player, condition) is True
    
    def test_has_status_fail(self, player):
        condition = Condition(type=ConditionType.HAS_STATUS, status="cursed")
        assert check_condition(player, condition) is False


class TestFlagConditions:
    """Tests for flag-based conditions."""
    
    def test_flag_is_true_pass(self, player):
        condition = Condition(type=ConditionType.FLAG_IS, flag="met_informant", value=True)
        assert check_condition(player, condition) is True
    
    def test_flag_is_false_pass(self, player):
        condition = Condition(type=ConditionType.FLAG_IS, flag="found_clue", value=False)
        assert check_condition(player, condition) is True
    
    def test_flag_is_fail(self, player):
        condition = Condition(type=ConditionType.FLAG_IS, flag="met_informant", value=False)
        assert check_condition(player, condition) is False
    
    def test_flag_unknown(self, player):
        condition = Condition(type=ConditionType.FLAG_IS, flag="unknown_flag", value=True)
        assert check_condition(player, condition) is False


class TestLogicalOperators:
    """Tests for logical condition operators."""
    
    def test_all_pass(self, player):
        condition = Condition(all=[
            Condition(type=ConditionType.STAT_GTE, stat="might", value=10),
            Condition(type=ConditionType.HAS_ITEM, id="lasgun")
        ])
        assert check_condition(player, condition) is True
    
    def test_all_fail(self, player):
        condition = Condition(all=[
            Condition(type=ConditionType.STAT_GTE, stat="might", value=10),
            Condition(type=ConditionType.STAT_GTE, stat="willpower", value=10)
        ])
        assert check_condition(player, condition) is False
    
    def test_any_pass(self, player):
        condition = Condition(any=[
            Condition(type=ConditionType.STAT_GTE, stat="might", value=15),
            Condition(type=ConditionType.HAS_ITEM, id="lasgun")
        ])
        assert check_condition(player, condition) is True
    
    def test_any_fail(self, player):
        condition = Condition(any=[
            Condition(type=ConditionType.STAT_GTE, stat="might", value=15),
            Condition(type=ConditionType.HAS_ITEM, id="plasma_gun")
        ])
        assert check_condition(player, condition) is False
    
    def test_not_pass(self, player):
        condition = Condition(not_=Condition(type=ConditionType.HAS_ITEM, id="plasma_gun"))
        assert check_condition(player, condition) is True
    
    def test_not_fail(self, player):
        condition = Condition(not_=Condition(type=ConditionType.HAS_ITEM, id="lasgun"))
        assert check_condition(player, condition) is False
    
    def test_nested_logic(self, player):
        """Test complex nested conditions."""
        condition = Condition(all=[
            Condition(any=[
                Condition(type=ConditionType.STAT_GTE, stat="might", value=12),
                Condition(type=ConditionType.STAT_GTE, stat="agility", value=12)
            ]),
            Condition(not_=Condition(type=ConditionType.HAS_STATUS, status="cursed"))
        ])
        assert check_condition(player, condition) is True


class TestCheckConditions:
    """Tests for checking multiple conditions."""
    
    def test_empty_conditions(self, player):
        assert check_conditions(player, []) is True
    
    def test_all_conditions_pass(self, player):
        conditions = [
            Condition(type=ConditionType.STAT_GTE, stat="might", value=10),
            Condition(type=ConditionType.HAS_ITEM, id="lasgun")
        ]
        assert check_conditions(player, conditions) is True
    
    def test_one_condition_fails(self, player):
        conditions = [
            Condition(type=ConditionType.STAT_GTE, stat="might", value=10),
            Condition(type=ConditionType.STAT_GTE, stat="willpower", value=10)
        ]
        assert check_conditions(player, conditions) is False
