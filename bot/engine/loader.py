"""Campaign loader with JSON Schema validation."""

import json
import logging
from pathlib import Path
from typing import Optional

import jsonschema

from bot.models.campaign import Campaign, Node
from bot.config import settings

logger = logging.getLogger(__name__)

# Cache for loaded campaigns
_campaign_cache: dict[str, Campaign] = {}


def load_schema(schema_path: Path) -> Optional[dict]:
    """Load JSON Schema from file."""
    if not schema_path.exists():
        logger.warning(f"Schema file not found: {schema_path}")
        return None
    
    with open(schema_path, "r", encoding="utf-8") as f:
        return json.load(f)


def validate_campaign(data: dict, schema: Optional[dict] = None) -> list[str]:
    """
    Validate campaign data against JSON Schema.
    Returns list of validation errors (empty if valid).
    """
    if schema is None:
        return []
    
    errors = []
    validator = jsonschema.Draft7Validator(schema)
    for error in validator.iter_errors(data):
        path = " -> ".join(str(p) for p in error.absolute_path)
        errors.append(f"{path}: {error.message}" if path else error.message)
    
    return errors


def load_campaign_from_dir(campaign_dir: Path) -> Optional[Campaign]:
    """
    Load campaign from directory with separate JSON files.
    Expected structure:
    - manifest.json (campaign meta + start_node)
    - nodes.json (all nodes)
    - tables.json (loot tables, optional)
    - items.json (item definitions, optional)
    """
    manifest_path = campaign_dir / "manifest.json"
    if not manifest_path.exists():
        logger.error(f"No manifest.json in {campaign_dir}")
        return None
    
    # Load manifest
    with open(manifest_path, "r", encoding="utf-8") as f:
        manifest = json.load(f)
    
    # Load nodes
    nodes_path = campaign_dir / "nodes.json"
    if nodes_path.exists():
        with open(nodes_path, "r", encoding="utf-8") as f:
            nodes = json.load(f)
        manifest["nodes"] = nodes
    
    # Load tables (optional)
    tables_path = campaign_dir / "tables.json"
    if tables_path.exists():
        with open(tables_path, "r", encoding="utf-8") as f:
            tables = json.load(f)
        manifest["tables"] = tables
    
    # Load items (optional)
    items_path = campaign_dir / "items.json"
    if items_path.exists():
        with open(items_path, "r", encoding="utf-8") as f:
            items = json.load(f)
        if "definitions" not in manifest:
            manifest["definitions"] = {}
        manifest["definitions"]["items"] = items
    
    # Validate against schema if available
    schema_path = Path("schemas/campaign.schema.json")
    schema = load_schema(schema_path)
    errors = validate_campaign(manifest, schema)
    if errors:
        for error in errors:
            logger.error(f"Validation error in {campaign_dir}: {error}")
        # Continue loading despite errors for development
    
    try:
        campaign = Campaign.model_validate(manifest)
        return campaign
    except Exception as e:
        logger.error(f"Failed to parse campaign from {campaign_dir}: {e}")
        return None


def load_campaign_from_file(file_path: Path) -> Optional[Campaign]:
    """Load campaign from a single JSON file."""
    if not file_path.exists():
        logger.error(f"Campaign file not found: {file_path}")
        return None
    
    with open(file_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    
    # Validate
    schema_path = Path("schemas/campaign.schema.json")
    schema = load_schema(schema_path)
    errors = validate_campaign(data, schema)
    if errors:
        for error in errors:
            logger.error(f"Validation error in {file_path}: {error}")
    
    try:
        campaign = Campaign.model_validate(data)
        return campaign
    except Exception as e:
        logger.error(f"Failed to parse campaign from {file_path}: {e}")
        return None


def get_campaign(campaign_id: str, force_reload: bool = False) -> Optional[Campaign]:
    """
    Get campaign by ID with caching.
    Looks for campaign in CAMPAIGN_PATH directory.
    """
    if not force_reload and campaign_id in _campaign_cache:
        return _campaign_cache[campaign_id]
    
    campaign_path = settings.campaign_path / campaign_id
    
    # Try directory structure first
    if campaign_path.is_dir():
        campaign = load_campaign_from_dir(campaign_path)
    # Fall back to single file
    elif campaign_path.with_suffix(".json").exists():
        campaign = load_campaign_from_file(campaign_path.with_suffix(".json"))
    else:
        logger.error(f"Campaign not found: {campaign_id}")
        return None
    
    if campaign:
        _campaign_cache[campaign_id] = campaign
    
    return campaign


def list_campaigns() -> list[str]:
    """List all available campaign IDs."""
    campaigns = []
    campaign_path = settings.campaign_path
    
    if not campaign_path.exists():
        return campaigns
    
    for item in campaign_path.iterdir():
        if item.is_dir() and (item / "manifest.json").exists():
            campaigns.append(item.name)
        elif item.suffix == ".json":
            campaigns.append(item.stem)
    
    return campaigns


def clear_cache() -> None:
    """Clear the campaign cache."""
    _campaign_cache.clear()
