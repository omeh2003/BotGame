"""Tests for JSON Schema validation."""

import json
import pytest
from pathlib import Path

import jsonschema


@pytest.fixture
def campaign_schema():
    """Load the campaign JSON schema."""
    schema_path = Path("schemas/campaign.schema.json")
    if not schema_path.exists():
        pytest.skip("Schema file not found")
    
    with open(schema_path) as f:
        return json.load(f)


@pytest.fixture
def example_campaign():
    """Load the example campaign."""
    campaign_dir = Path("campaigns/hive_tithes")
    if not campaign_dir.exists():
        pytest.skip("Example campaign not found")
    
    # Load and merge campaign files
    with open(campaign_dir / "manifest.json") as f:
        campaign = json.load(f)
    
    with open(campaign_dir / "nodes.json") as f:
        campaign["nodes"] = json.load(f)
    
    with open(campaign_dir / "tables.json") as f:
        campaign["tables"] = json.load(f)
    
    return campaign


class TestCampaignSchema:
    """Tests for campaign schema validation."""
    
    def test_example_campaign_valid(self, campaign_schema, example_campaign):
        """The example campaign should be valid according to schema."""
        try:
            jsonschema.validate(example_campaign, campaign_schema)
        except jsonschema.ValidationError as e:
            pytest.fail(f"Campaign validation failed: {e.message}")
    
    def test_campaign_requires_id(self, campaign_schema):
        """Campaign must have an id."""
        invalid = {
            "campaign": {"title": "Test"},  # Missing id
            "start_node": "start",
            "nodes": {"start": {"text": "Hello"}}
        }
        
        with pytest.raises(jsonschema.ValidationError):
            jsonschema.validate(invalid, campaign_schema)
    
    def test_campaign_requires_start_node(self, campaign_schema):
        """Campaign must have a start_node."""
        invalid = {
            "campaign": {"id": "test", "title": "Test"},
            # Missing start_node
            "nodes": {"start": {"text": "Hello"}}
        }
        
        with pytest.raises(jsonschema.ValidationError):
            jsonschema.validate(invalid, campaign_schema)
    
    def test_campaign_requires_nodes(self, campaign_schema):
        """Campaign must have nodes."""
        invalid = {
            "campaign": {"id": "test", "title": "Test"},
            "start_node": "start"
            # Missing nodes
        }
        
        with pytest.raises(jsonschema.ValidationError):
            jsonschema.validate(invalid, campaign_schema)
    
    def test_minimal_valid_campaign(self, campaign_schema):
        """A minimal campaign should be valid."""
        minimal = {
            "campaign": {"id": "test", "title": "Test Campaign"},
            "start_node": "start",
            "nodes": {
                "start": {
                    "text": "Welcome to the test campaign.",
                    "options": [
                        {"label": "Continue", "action": {"goto": {"next": "end"}}}
                    ]
                },
                "end": {
                    "text": "The end."
                }
            }
        }
        
        # Should not raise
        jsonschema.validate(minimal, campaign_schema)
    
    def test_node_requires_text(self, campaign_schema):
        """Every node must have text."""
        invalid = {
            "campaign": {"id": "test", "title": "Test"},
            "start_node": "start",
            "nodes": {
                "start": {
                    # Missing text
                    "options": []
                }
            }
        }
        
        with pytest.raises(jsonschema.ValidationError):
            jsonschema.validate(invalid, campaign_schema)
    
    def test_effect_type_required(self, campaign_schema):
        """Effects must have a type."""
        invalid = {
            "campaign": {"id": "test", "title": "Test"},
            "start_node": "start",
            "nodes": {
                "start": {
                    "text": "Test",
                    "on_enter": [
                        {"key": "hp", "delta": 5}  # Missing type
                    ]
                }
            }
        }
        
        with pytest.raises(jsonschema.ValidationError):
            jsonschema.validate(invalid, campaign_schema)
    
    def test_skill_check_requires_stat_and_dc(self, campaign_schema):
        """Skill checks must have stat and dc."""
        invalid = {
            "campaign": {"id": "test", "title": "Test"},
            "start_node": "start",
            "nodes": {
                "start": {
                    "text": "Test",
                    "options": [{
                        "label": "Try",
                        "action": {
                            "checks": [
                                {"stat": "might"}  # Missing dc
                            ]
                        }
                    }]
                }
            }
        }
        
        with pytest.raises(jsonschema.ValidationError):
            jsonschema.validate(invalid, campaign_schema)


class TestCampaignIntegrity:
    """Tests for campaign content integrity (not schema)."""
    
    def test_start_node_exists(self, example_campaign):
        """The start_node must exist in nodes."""
        start = example_campaign["start_node"]
        assert start in example_campaign["nodes"], f"Start node '{start}' not found"
    
    def test_all_goto_targets_exist(self, example_campaign):
        """All goto targets must reference existing nodes."""
        nodes = example_campaign["nodes"]
        missing = []
        
        for node_id, node in nodes.items():
            for option in node.get("options", []):
                action = option.get("action", {})
                goto = action.get("goto", {})
                
                for target_type in ["next", "success", "fail"]:
                    target = goto.get(target_type)
                    if target and target not in nodes:
                        missing.append(f"{node_id} -> {target} ({target_type})")
        
        assert not missing, f"Missing goto targets: {missing}"
    
    def test_all_tables_exist(self, example_campaign):
        """All referenced tables must exist."""
        tables = example_campaign.get("tables", {})
        nodes = example_campaign["nodes"]
        missing = []
        
        def check_effects(effects, context):
            for effect in effects:
                if effect.get("type") == "roll_table":
                    table = effect.get("table")
                    if table and table not in tables:
                        missing.append(f"{context}: table '{table}'")
        
        for node_id, node in nodes.items():
            check_effects(node.get("on_enter", []), node_id)
            
            for option in node.get("options", []):
                action = option.get("action", {})
                check_effects(action.get("effects", []), f"{node_id}/{option.get('label')}")
                
                for check in action.get("checks", []):
                    check_effects(check.get("on_success", []), f"{node_id}/check")
                    check_effects(check.get("on_fail", []), f"{node_id}/check")
        
        assert not missing, f"Missing tables: {missing}"
    
    def test_no_dead_end_nodes_without_ending_tag(self, example_campaign):
        """Nodes without options should be tagged as endings."""
        nodes = example_campaign["nodes"]
        dead_ends = []
        
        for node_id, node in nodes.items():
            options = node.get("options", [])
            tags = node.get("tags", [])
            
            if not options and "ending" not in tags:
                dead_ends.append(node_id)
        
        assert not dead_ends, f"Dead-end nodes without 'ending' tag: {dead_ends}"
