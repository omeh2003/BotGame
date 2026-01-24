"""Tests for effect application engine."""

import pytest
from bot.models.player import PlayerState
from bot.models.campaign import Effect, EffectType, Campaign, CampaignMeta, Node, LootEntry
from bot.engine.effects import apply_effect, apply_effects


@pytest.fixture
def player():
    """Create a test player."""
    return PlayerState(
        user_id=12345,
        campaign_id="test_campaign",
        current_node="start",
        might=10,
        agility=10,
        hp=15,
        max_hp=20,
        ammo=5,
        throne=100,
        corruption=0,
        reputation={"inquisition": 2},
        items=["lasgun"],
        statuses=["blessed"],
        flags={"found_clue": True},
        rng_seed=42
    )


@pytest.fixture
def campaign():
    """Create a test campaign with loot tables."""
    return Campaign(
        campaign=CampaignMeta(id="test", title="Test Campaign"),
        start_node="start",
        nodes={"start": Node(text="Test node")},
        tables={
            "test_loot": [
                LootEntry(weight=100, effects=[
                    Effect(type=EffectType.ADD_ITEM, id="test_item"),
                    Effect(type=EffectType.MESSAGE, text="You found something!")
                ])
            ]
        }
    )


class TestModifyEffects:
    """Tests for modify effects."""
    
    def test_modify_stat(self, player):
        effect = Effect(type=EffectType.MODIFY_STAT, stat="might", delta=2)
        apply_effect(player, effect)
        assert player.might == 12
    
    def test_modify_stat_negative(self, player):
        effect = Effect(type=EffectType.MODIFY_STAT, stat="agility", delta=-3)
        apply_effect(player, effect)
        assert player.agility == 7
    
    def test_modify_resource(self, player):
        effect = Effect(type=EffectType.MODIFY_RESOURCE, key="ammo", delta=5)
        apply_effect(player, effect)
        assert player.ammo == 10
    
    def test_modify_resource_negative(self, player):
        effect = Effect(type=EffectType.MODIFY_RESOURCE, key="throne", delta=-30)
        apply_effect(player, effect)
        assert player.throne == 70
    
    def test_modify_hp_bounded(self, player):
        """HP should not exceed max_hp."""
        effect = Effect(type=EffectType.MODIFY_RESOURCE, key="hp", delta=10)
        apply_effect(player, effect)
        assert player.hp == 20  # max_hp
    
    def test_modify_hp_min_zero(self, player):
        """HP should not go below 0."""
        effect = Effect(type=EffectType.MODIFY_RESOURCE, key="hp", delta=-100)
        apply_effect(player, effect)
        assert player.hp == 0
    
    def test_modify_reputation(self, player):
        effect = Effect(type=EffectType.MODIFY_REPUTATION, faction="inquisition", delta=1)
        apply_effect(player, effect)
        assert player.reputation["inquisition"] == 3
    
    def test_modify_reputation_new_faction(self, player):
        effect = Effect(type=EffectType.MODIFY_REPUTATION, faction="mechanicus", delta=2)
        apply_effect(player, effect)
        assert player.reputation["mechanicus"] == 2


class TestItemEffects:
    """Tests for item-related effects."""
    
    def test_add_item(self, player):
        effect = Effect(type=EffectType.ADD_ITEM, id="medkit")
        apply_effect(player, effect)
        assert "medkit" in player.items
    
    def test_add_item_no_duplicate(self, player):
        effect = Effect(type=EffectType.ADD_ITEM, id="lasgun")
        apply_effect(player, effect)
        assert player.items.count("lasgun") == 1
    
    def test_remove_item(self, player):
        effect = Effect(type=EffectType.REMOVE_ITEM, id="lasgun")
        apply_effect(player, effect)
        assert "lasgun" not in player.items
    
    def test_remove_item_not_present(self, player):
        effect = Effect(type=EffectType.REMOVE_ITEM, id="nonexistent")
        apply_effect(player, effect)  # Should not raise


class TestStatusEffects:
    """Tests for status-related effects."""
    
    def test_add_status(self, player):
        effect = Effect(type=EffectType.ADD_STATUS, status="cursed")
        apply_effect(player, effect)
        assert "cursed" in player.statuses
    
    def test_add_status_no_duplicate(self, player):
        effect = Effect(type=EffectType.ADD_STATUS, status="blessed")
        apply_effect(player, effect)
        assert player.statuses.count("blessed") == 1
    
    def test_remove_status(self, player):
        effect = Effect(type=EffectType.REMOVE_STATUS, status="blessed")
        apply_effect(player, effect)
        assert "blessed" not in player.statuses


class TestFlagEffects:
    """Tests for flag-related effects."""
    
    def test_set_flag_true(self, player):
        effect = Effect(type=EffectType.SET_FLAG, flag="new_flag", value=True)
        apply_effect(player, effect)
        assert player.flags["new_flag"] is True
    
    def test_set_flag_false(self, player):
        effect = Effect(type=EffectType.SET_FLAG, flag="found_clue", value=False)
        apply_effect(player, effect)
        assert player.flags["found_clue"] is False
    
    def test_set_flag_default_true(self, player):
        effect = Effect(type=EffectType.SET_FLAG, flag="another_flag")
        apply_effect(player, effect)
        assert player.flags["another_flag"] is True


class TestMessageEffect:
    """Tests for message effects."""
    
    def test_message_returned(self, player):
        effect = Effect(type=EffectType.MESSAGE, text="Hello, world!")
        result = apply_effect(player, effect)
        assert "Hello, world!" in result.messages


class TestRollTableEffect:
    """Tests for roll_table effect."""
    
    def test_roll_table(self, player, campaign):
        effect = Effect(type=EffectType.ROLL_TABLE, table="test_loot")
        result = apply_effect(player, effect, campaign)
        
        assert "test_item" in player.items
        assert "You found something!" in result.messages


class TestApplyEffects:
    """Tests for applying multiple effects."""
    
    def test_apply_multiple_effects(self, player):
        effects = [
            Effect(type=EffectType.MODIFY_RESOURCE, key="ammo", delta=-1),
            Effect(type=EffectType.ADD_ITEM, id="empty_clip"),
            Effect(type=EffectType.MESSAGE, text="Click!")
        ]
        result = apply_effects(player, effects)
        
        assert player.ammo == 4
        assert "empty_clip" in player.items
        assert "Click!" in result.messages
    
    def test_apply_empty_effects(self, player):
        result = apply_effects(player, [])
        assert result.messages == []
