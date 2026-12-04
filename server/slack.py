import os

import httpx


def build_daily_message(challenge_date: str, game_url: str) -> str:
    base = game_url.rstrip("/") + "/?daily=1"
    return (
        ":bar_chart: *Reto diario CUADRA / CUADRA daily challenge* · " + challenge_date + "\n"
        "10 preguntas de contabilidad española. El mismo reto para todo el equipo.\n"
        "🇪🇸 Juega en español: " + base + "&lang=es\n"
        "🇬🇧 Play in English: " + base + "&lang=en\n"
        "Después comparte tu resultado o reta a alguien con un enlace."
    )


async def send_daily_message(challenge_date: str, game_url: str) -> None:
    webhook_url = os.getenv("SLACK_WEBHOOK_URL", "").strip()
    if not webhook_url:
        raise RuntimeError("SLACK_WEBHOOK_URL is not configured")

    message = build_daily_message(challenge_date, game_url)
    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.post(webhook_url, json={"text": message})
        response.raise_for_status()
