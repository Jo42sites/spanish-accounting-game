"""Publica el reto diario en Slack.

Pensado para un cron de Render, GitHub Actions u otro programador:

    python slack_daily.py

Variables requeridas:
    SLACK_WEBHOOK_URL
    PUBLIC_GAME_URL (opcional, tiene un valor por defecto)
"""

import asyncio
import os
from datetime import datetime
from zoneinfo import ZoneInfo

from slack import send_daily_message


async def main():
    timezone_name = os.getenv("APP_TIMEZONE", "Europe/Madrid")
    game_url = os.getenv(
        "PUBLIC_GAME_URL",
        "https://jo42sites.github.io/spanish-accounting-game/",
    )
    challenge_date = datetime.now(ZoneInfo(timezone_name)).date().isoformat()
    await send_daily_message(challenge_date, game_url)
    print("Slack daily message sent for " + challenge_date)


if __name__ == "__main__":
    asyncio.run(main())
