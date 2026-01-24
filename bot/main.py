"""Main entry point for the Warhammer 40K RPG Bot."""

import asyncio
import logging
import sys

from aiogram import Bot, Dispatcher
from aiogram.enums import ParseMode
from aiogram.client.default import DefaultBotProperties
from aiogram.types import BotCommand

from bot.config import settings
from bot.db import init_db
from bot.handlers import main_router
from bot.engine.loader import list_campaigns


async def main():
    """Initialize and start the bot."""
    # Configure logging
    logging.basicConfig(
        level=getattr(logging, settings.log_level.upper()),
        format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
        stream=sys.stdout
    )
    logger = logging.getLogger(__name__)
    
    # Check bot token
    if not settings.bot_token:
        logger.error("BOT_TOKEN is not set. Please set it in .env file or environment.")
        sys.exit(1)
    
    # Initialize database
    logger.info("Initializing database...")
    await init_db()
    
    # Check for campaigns
    campaigns = list_campaigns()
    if campaigns:
        logger.info(f"Found {len(campaigns)} campaign(s): {', '.join(campaigns)}")
    else:
        logger.warning("No campaigns found in campaigns/ directory")
    
    # Initialize bot (using HTML parse mode for better escaping of special chars)
    bot = Bot(
        token=settings.bot_token,
        default=DefaultBotProperties(parse_mode=ParseMode.HTML)
    )
    
    # Set bot commands menu
    commands = [
        BotCommand(command="start", description="Начать игру или продолжить"),
        BotCommand(command="status", description="Статус персонажа"),
        BotCommand(command="help", description="Справка по игре"),
    ]
    await bot.set_my_commands(commands)
    logger.info("Bot commands registered")
    
    # Initialize dispatcher
    dp = Dispatcher()
    dp.include_router(main_router)
    
    # Start polling
    logger.info("Starting bot...")
    try:
        await dp.start_polling(bot)
    finally:
        await bot.session.close()


if __name__ == "__main__":
    asyncio.run(main())
