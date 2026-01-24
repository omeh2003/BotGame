from pydantic import BaseModel, Field
from typing import Optional, Union
from enum import Enum


class ConditionType(str, Enum):
    """Types of conditions that can be checked."""
    STAT_GTE = "stat_gte"
    STAT_LTE = "stat_lte"
    RESOURCE_GTE = "resource_gte"
    RESOURCE_LTE = "resource_lte"
    REPUTATION_GTE = "reputation_gte"
    HAS_ITEM = "has_item"
    HAS_STATUS = "has_status"
    FLAG_IS = "flag_is"
    NOT_HAS_ITEM = "not_has_item"
    NOT_HAS_STATUS = "not_has_status"


class EffectType(str, Enum):
    """Types of effects that can be applied."""
    MODIFY_STAT = "modify_stat"
    MODIFY_RESOURCE = "modify_resource"
    MODIFY_REPUTATION = "modify_reputation"
    ADD_ITEM = "add_item"
    REMOVE_ITEM = "remove_item"
    ADD_STATUS = "add_status"
    REMOVE_STATUS = "remove_status"
    SET_FLAG = "set_flag"
    ROLL_TABLE = "roll_table"
    MESSAGE = "message"


class Condition(BaseModel):
    """A condition that must be met for an option to be available."""
    type: Optional[ConditionType] = None
    
    # For stat/resource checks
    key: Optional[str] = None
    stat: Optional[str] = None  # Alias for key
    value: Optional[Union[int, bool, str]] = None
    
    # For reputation checks
    faction: Optional[str] = None
    
    # For item/status checks
    id: Optional[str] = None
    item: Optional[str] = None  # Alias for id
    status: Optional[str] = None  # Alias for id
    
    # For flag checks
    flag: Optional[str] = None
    
    # Logical operators
    all: Optional[list["Condition"]] = None
    any: Optional[list["Condition"]] = None
    not_: Optional["Condition"] = Field(None, alias="not")
    
    class Config:
        populate_by_name = True


class Effect(BaseModel):
    """An effect that modifies player state."""
    type: EffectType
    
    # For modify operations
    key: Optional[str] = None
    stat: Optional[str] = None  # Alias for key
    delta: Optional[int] = None
    
    # For reputation
    faction: Optional[str] = None
    
    # For item/status operations
    id: Optional[str] = None
    item: Optional[str] = None
    status: Optional[str] = None
    
    # For flag operations
    flag: Optional[str] = None
    value: Optional[Union[bool, int, str]] = None
    
    # For roll_table
    table: Optional[str] = None
    
    # For message
    text: Optional[str] = None


class SkillCheck(BaseModel):
    """A skill check with difficulty class."""
    type: str = "skill_check"
    stat: str
    dc: int
    on_fail: list[Effect] = Field(default_factory=list)
    on_success: list[Effect] = Field(default_factory=list)


class Goto(BaseModel):
    """Transition to next node."""
    next: Optional[str] = None
    success: Optional[str] = None
    fail: Optional[str] = None


class Action(BaseModel):
    """Action performed when option is selected."""
    checks: list[SkillCheck] = Field(default_factory=list)
    effects: list[Effect] = Field(default_factory=list)
    goto: Optional[Goto] = None


class Option(BaseModel):
    """A button/choice in a scene."""
    id: Optional[str] = None  # Auto-generated if not provided
    label: str
    conditions: list[Condition] = Field(default_factory=list)
    action: Action = Field(default_factory=Action)


class Node(BaseModel):
    """A scene/node in the campaign."""
    id: Optional[str] = None  # Set from dict key
    text: Union[str, list[str]]
    image: Optional[str] = None
    on_enter: list[Effect] = Field(default_factory=list)
    options: list[Option] = Field(default_factory=list)
    tags: list[str] = Field(default_factory=list)
    
    def get_text(self) -> str:
        """Get text as a single string."""
        if isinstance(self.text, list):
            return "\n\n".join(self.text)
        return self.text


class LootEntry(BaseModel):
    """Entry in a loot table."""
    weight: int = 1
    effects: list[Effect] = Field(default_factory=list)


class CampaignMeta(BaseModel):
    """Campaign metadata."""
    id: str
    title: str
    version: str = "1.0.0"
    author: Optional[str] = None
    description: Optional[str] = None
    setting: str = "Warhammer40K"


class ItemDefinition(BaseModel):
    """Definition of an item."""
    id: str
    name: str
    description: Optional[str] = None
    tags: list[str] = Field(default_factory=list)


class Definitions(BaseModel):
    """Shared definitions for the campaign."""
    stats: list[str] = Field(default_factory=lambda: ["might", "agility", "intellect", "willpower", "tech"])
    resources: list[str] = Field(default_factory=lambda: ["hp", "ammo", "medkits", "throne", "corruption", "suspicion"])
    factions: list[str] = Field(default_factory=list)
    items: dict[str, ItemDefinition] = Field(default_factory=dict)


class Campaign(BaseModel):
    """Full campaign data structure."""
    campaign: CampaignMeta
    start_node: str
    definitions: Definitions = Field(default_factory=Definitions)
    tables: dict[str, list[LootEntry]] = Field(default_factory=dict)
    nodes: dict[str, Node]
    
    def get_node(self, node_id: str) -> Optional[Node]:
        """Get a node by ID."""
        node = self.nodes.get(node_id)
        if node:
            node.id = node_id
        return node
    
    def get_table(self, table_id: str) -> Optional[list[LootEntry]]:
        """Get a loot table by ID."""
        return self.tables.get(table_id)
