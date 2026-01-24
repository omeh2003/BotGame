from aiogram import Router

from .start import router as start_router
from .game import router as game_router

main_router = Router()
main_router.include_router(start_router)
main_router.include_router(game_router)
