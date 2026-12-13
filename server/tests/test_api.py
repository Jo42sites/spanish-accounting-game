import os
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient


TEST_DB = Path(tempfile.gettempdir()) / "cuadra-api-tests.db"
if TEST_DB.exists():
    TEST_DB.unlink()

os.environ["DATABASE_PATH"] = str(TEST_DB)
os.environ["SLACK_ADMIN_TOKEN"] = "test-admin"
os.environ["SLACK_WEBHOOK_URL"] = ""

from app import app  # noqa: E402
from questions import CATEGORY_ORDER, GENERATORS, generate_questions  # noqa: E402


@pytest.fixture(scope="module")
def client():
    return TestClient(app)


@pytest.fixture(scope="module")
def player(client):
    response = client.post("/api/players", json={"nickname": "Ana Contable"})
    assert response.status_code == 201
    body = response.json()
    return {
        "id": body["player"]["id"],
        "nickname": body["player"]["nickname"],
        "headers": {"Authorization": "Bearer " + body["token"]},
    }


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_nickname_is_unique(client, player):
    response = client.post("/api/players", json={"nickname": "Ana Contable"})
    assert response.status_code == 409


def test_score_and_leaderboard(client, player):
    response = client.post(
        "/api/scores",
        headers=player["headers"],
        json={
            "mode": "sprint",
            "score": 900,
            "correct": 8,
            "total": 10,
            "duration_ms": 60000,
        },
    )
    assert response.status_code == 201
    assert response.json()["weekly_rank"] == 1

    response = client.get("/api/leaderboard?period=week&mode=sprint")
    assert response.status_code == 200
    body = response.json()
    assert body["entries"][0]["nickname"] == "Ana Contable"
    assert body["entries"][0]["score"] == 900


def test_daily_challenge_allows_multiple_attempts(client, player):
    status = client.get("/api/daily/status", headers=player["headers"]).json()
    assert status["completed"] is False

    first = client.post("/api/daily/start", headers=player["headers"])
    assert first.status_code == 200
    first_body = first.json()
    assert first_body["total"] == 10
    assert all("options" in question and "answer" not in question for question in first_body["questions"])

    second = client.post("/api/daily/start", headers=player["headers"])
    assert second.status_code == 200
    assert second.json()["session_id"] != first_body["session_id"]

    answers = [None] * first_body["total"]
    for attempt in (first_body, second.json()):
        submitted = client.post(
            "/api/daily/submit",
            headers=player["headers"],
            json={"session_id": attempt["session_id"], "answers": answers},
        )
        assert submitted.status_code == 200
        assert submitted.json()["score"] == 0

    status = client.get("/api/daily/status", headers=player["headers"]).json()
    assert status["completed"] is True
    assert status["attempts"] == 2
    assert status["rank"] == 1


def test_player_can_edit_and_delete_name(client):
    registered = client.post("/api/players", json={"nickname": "Editable Player"})
    assert registered.status_code == 201
    headers = {"Authorization": "Bearer " + registered.json()["token"]}

    updated = client.patch("/api/players/me", headers=headers, json={"nickname": "Renamed Player"})
    assert updated.status_code == 200
    assert updated.json()["player"]["nickname"] == "Renamed Player"

    me = client.get("/api/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["player"]["nickname"] == "Renamed Player"

    deleted = client.delete("/api/players/me", headers=headers)
    assert deleted.status_code == 204
    assert client.get("/api/me", headers=headers).status_code == 401


def test_english_daily_and_challenge(client):
    registered = client.post("/api/players", json={"nickname": "English Player"})
    assert registered.status_code == 201
    headers = {"Authorization": "Bearer " + registered.json()["token"]}

    daily = client.post("/api/daily/start", headers=headers, json={"lang": "en"})
    assert daily.status_code == 200
    first_question = daily.json()["questions"][0]["q"]
    assert "¿" not in first_question

    submitted = client.post(
        "/api/daily/submit",
        headers=headers,
        json={"session_id": daily.json()["session_id"], "answers": [None] * daily.json()["total"]},
    )
    assert submitted.status_code == 200

    challenge = client.post(
        "/api/challenges",
        headers=headers,
        json={"mode": "sprint", "lang": "en"},
    )
    assert challenge.status_code == 201
    code = challenge.json()["code"]
    started = client.post("/api/challenges/" + code + "/start", headers=headers)
    assert started.status_code == 200
    assert "¿" not in started.json()["questions"][0]["q"]


def test_challenge_flow(client, player):
    created = client.post(
        "/api/challenges",
        headers=player["headers"],
        json={"mode": "sprint"},
    )
    assert created.status_code == 201
    code = created.json()["code"]

    info = client.get("/api/challenges/" + code)
    assert info.status_code == 200
    assert info.json()["attempts"] == 0
    assert info.json()["total"] == 10

    started = client.post("/api/challenges/" + code + "/start", headers=player["headers"])
    assert started.status_code == 200
    assert started.json()["total"] == 10

    submitted = client.post(
        "/api/challenges/" + code + "/submit",
        headers=player["headers"],
        json={
            "session_id": started.json()["session_id"],
            "answers": [0] * 10,
            "duration_ms": 50000,
        },
    )
    assert submitted.status_code == 200
    assert submitted.json()["rank"] == 1

    info = client.get("/api/challenges/" + code)
    assert info.json()["attempts"] == 1

    again = client.post("/api/challenges/" + code + "/start", headers=player["headers"])
    assert again.status_code == 409


def test_slack_without_webhook_returns_503(client):
    response = client.post("/api/slack/daily", headers={"X-Admin-Token": "test-admin"})
    assert response.status_code == 503


def test_generated_questions_have_four_unique_options():
    for functions in GENERATORS.values():
        for generator in functions:
            question = generator(__import__("random").Random(42))
            assert len(question["options"]) == 4
            assert len(set(question["options"])) == 4
            assert 0 <= question["answer"] < 4


@pytest.mark.parametrize("count", [10, 15, 20])
def test_balanced_generation(count):
    questions = generate_questions("test-" + str(count), count)
    assert len(questions) == count
    counts = [sum(1 for question in questions if question["cat"] == category) for category in CATEGORY_ORDER]
    assert max(counts) - min(counts) <= 1
