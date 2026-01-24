import aiosqlite
import json
from pathlib import Path
from typing import Optional
import time

from bot.models.player import PlayerState
from bot.config import settings


async def init_db() -> None:
    """Initialize database schema."""
    db_path = settings.db_path
    db_path.parent.mkdir(parents=True, exist_ok=True)
    
    async with aiosqlite.connect(db_path) as db:
        await db.execute("""
            CREATE TABLE IF NOT EXISTS players (
                user_id INTEGER PRIMARY KEY,
                campaign_id TEXT NOT NULL,
                current_node TEXT NOT NULL,
                state_json TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            )
        """)
        
        await db.execute("""
            CREATE TABLE IF NOT EXISTS game_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                timestamp INTEGER NOT NULL,
                action_type TEXT NOT NULL,
                node_from TEXT,
                node_to TEXT,
                details_json TEXT,
                FOREIGN KEY (user_id) REFERENCES players(user_id)
            )
        """)
        
        await db.commit()


class PlayerRepository:
    """Repository for player state persistence."""
    
    def __init__(self, db_path: Optional[Path] = None):
        self.db_path = db_path or settings.db_path
    
    async def get_player(self, user_id: int) -> Optional[PlayerState]:
        """Get player state by user ID."""
        async with aiosqlite.connect(self.db_path) as db:
            db.row_factory = aiosqlite.Row
            async with db.execute(
                "SELECT state_json FROM players WHERE user_id = ?",
                (user_id,)
            ) as cursor:
                row = await cursor.fetchone()
                if row:
                    return PlayerState.model_validate_json(row["state_json"])
                return None
    
    async def save_player(self, player: PlayerState) -> None:
        """Save or update player state."""
        player.updated_at = int(time.time())
        state_json = player.model_dump_json()
        
        async with aiosqlite.connect(self.db_path) as db:
            await db.execute("""
                INSERT INTO players (user_id, campaign_id, current_node, state_json, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(user_id) DO UPDATE SET
                    campaign_id = excluded.campaign_id,
                    current_node = excluded.current_node,
                    state_json = excluded.state_json,
                    updated_at = excluded.updated_at
            """, (
                player.user_id,
                player.campaign_id,
                player.current_node,
                state_json,
                player.created_at,
                player.updated_at
            ))
            await db.commit()
    
    async def create_player(
        self,
        user_id: int,
        campaign_id: str,
        start_node: str,
        archetype: Optional[str] = None,
        archetype_data: Optional[dict] = None
    ) -> PlayerState:
        """Create a new player with optional archetype bonuses."""
        player = PlayerState(
            user_id=user_id,
            campaign_id=campaign_id,
            current_node=start_node,
            archetype=archetype
        )
        
        # Apply archetype bonuses
        if archetype_data:
            for stat, value in archetype_data.get("stats", {}).items():
                setattr(player, stat, value)
            for resource, value in archetype_data.get("resources", {}).items():
                setattr(player, resource, value)
            player.reputation = archetype_data.get("reputation", {}).copy()
            player.items = archetype_data.get("items", []).copy()
        
        await self.save_player(player)
        return player
    
    async def delete_player(self, user_id: int) -> bool:
        """Delete player state."""
        async with aiosqlite.connect(self.db_path) as db:
            cursor = await db.execute(
                "DELETE FROM players WHERE user_id = ?",
                (user_id,)
            )
            await db.commit()
            return cursor.rowcount > 0
    
    async def log_action(
        self,
        user_id: int,
        action_type: str,
        node_from: Optional[str] = None,
        node_to: Optional[str] = None,
        details: Optional[dict] = None
    ) -> None:
        """Log a game action for debugging and analytics."""
        async with aiosqlite.connect(self.db_path) as db:
            await db.execute("""
                INSERT INTO game_logs (user_id, timestamp, action_type, node_from, node_to, details_json)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (
                user_id,
                int(time.time()),
                action_type,
                node_from,
                node_to,
                json.dumps(details) if details else None
            ))
            await db.commit()
