from pydantic import BaseModel, Field
from typing import Optional
import time


class PlayerState(BaseModel):
    """Player state model stored in database."""
    
    user_id: int
    campaign_id: str
    current_node: str
    
    # Атрибуты (stats)
    might: int = 10
    agility: int = 10
    intellect: int = 10
    willpower: int = 10
    tech: int = 10
    
    # Ресурсы
    hp: int = 20
    max_hp: int = 20
    ammo: int = 5
    medkits: int = 2
    throne: int = 50
    corruption: int = 0
    suspicion: int = 0
    
    # Репутация по фракциям
    reputation: dict[str, int] = Field(default_factory=dict)
    
    # Инвентарь, статусы, флаги
    items: list[str] = Field(default_factory=list)
    statuses: list[str] = Field(default_factory=list)
    flags: dict[str, bool] = Field(default_factory=dict)
    
    # Архетип персонажа
    archetype: Optional[str] = None
    
    # Для детерминизма рандома
    rng_seed: int = Field(default_factory=lambda: int(time.time() * 1000) % (2**31))
    rng_counter: int = 0  # Счётчик для последовательных бросков
    
    # Метаданные
    created_at: int = Field(default_factory=lambda: int(time.time()))
    updated_at: int = Field(default_factory=lambda: int(time.time()))
    
    def get_stat(self, stat_name: str) -> int:
        """Get stat value by name."""
        return getattr(self, stat_name, 10)
    
    def get_resource(self, resource_name: str) -> int:
        """Get resource value by name."""
        return getattr(self, resource_name, 0)
    
    def modify_stat(self, stat_name: str, delta: int) -> None:
        """Modify a stat by delta."""
        current = getattr(self, stat_name, 10)
        setattr(self, stat_name, current + delta)
    
    def modify_resource(self, resource_name: str, delta: int) -> None:
        """Modify a resource by delta, with bounds checking for hp."""
        current = getattr(self, resource_name, 0)
        new_value = current + delta
        
        # HP cannot go below 0 or above max_hp
        if resource_name == "hp":
            new_value = max(0, min(new_value, self.max_hp))
        
        setattr(self, resource_name, new_value)


# Архетипы персонажей с начальными статами
ARCHETYPES = {
    "acolyte": {
        "name": "Аколит Инквизиции",
        "description": "Агент Святой Инквизиции, охотник на еретиков и демонов.",
        "stats": {"willpower": 12, "intellect": 11},
        "resources": {"throne": 100},
        "reputation": {"inquisition": 2},
        "items": ["seal_of_inquisition", "stub_revolver"],
    },
    "guardsman": {
        "name": "Ветеран Астра Милитарум",
        "description": "Закалённый солдат Имперской Гвардии, выживший в сотнях боёв.",
        "stats": {"might": 12, "agility": 11},
        "resources": {"ammo": 10, "medkits": 3},
        "reputation": {"guard": 2},
        "items": ["lasgun", "flak_armor"],
    },
    "tech_adept": {
        "name": "Тех-адепт Механикус",
        "description": "Служитель Омниссии, познавший тайны машинного духа.",
        "stats": {"tech": 14, "intellect": 11},
        "resources": {"throne": 30},
        "reputation": {"mechanicus": 2},
        "items": ["mechadendrite", "data_slate"],
    },
    "rogue_trader": {
        "name": "Вольный Торговец",
        "description": "Авантюрист с Варрантом Торговли, повидавший край галактики.",
        "stats": {"intellect": 11, "agility": 11},
        "resources": {"throne": 200},
        "reputation": {"rogue_trader": 2},
        "items": ["hellpistol", "trade_warrant"],
    },
}
