import hashlib
import json
import os
import re
import secrets
import unicodedata
import uuid
from datetime import date, datetime, time, timedelta, timezone
from typing import List, Optional
from zoneinfo import ZoneInfo

from fastapi import Body, Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from db import get_connection, init_db, is_integrity_error
from questions import CATEGORY_LABELS, generate_questions
from slack import send_daily_message


APP_TIMEZONE = os.getenv("APP_TIMEZONE", "Europe/Madrid")
GAME_URL = os.getenv(
    "PUBLIC_GAME_URL",
    "https://jo42sites.github.io/spanish-accounting-game/",
)
MODE_COUNTS = {"sprint": 10, "examen": 15, "experto": 20}
CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

init_db()

app = FastAPI(title="CUADRA API", version="1.0.0")

origins = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "https://jo42sites.github.io,http://localhost:5500,http://127.0.0.1:5500",
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


class PlayerCreate(BaseModel):
    nickname: str = Field(min_length=2, max_length=24)


class PlayerUpdate(BaseModel):
    nickname: str = Field(min_length=2, max_length=24)


class ScoreCreate(BaseModel):
    mode: str
    score: int = Field(ge=0, le=20000)
    correct: int = Field(ge=0, le=20)
    total: int = Field(ge=1, le=20)
    duration_ms: int = Field(default=0, ge=0, le=3600000)


class AnswerSubmit(BaseModel):
    session_id: str = Field(min_length=8, max_length=80)
    answers: List[Optional[int]]
    duration_ms: int = Field(default=0, ge=0, le=3600000)


class DailyStart(BaseModel):
    lang: str = "es"


class ChallengeCreate(BaseModel):
    mode: str = "sprint"
    lang: str = "es"


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def iso_now() -> str:
    return utc_now().isoformat()


def today_local() -> str:
    return datetime.now(ZoneInfo(APP_TIMEZONE)).date().isoformat()


def week_start_iso() -> str:
    local_now = datetime.now(ZoneInfo(APP_TIMEZONE))
    monday = local_now.date() - timedelta(days=local_now.weekday())
    start = datetime.combine(monday, time.min, tzinfo=ZoneInfo(APP_TIMEZONE))
    return start.astimezone(timezone.utc).isoformat()


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def normalize_nickname(nickname: str) -> str:
    normalized = unicodedata.normalize("NFC", nickname or "")
    normalized = re.sub(r"\s+", " ", normalized).strip()
    if len(normalized) < 2 or len(normalized) > 24:
        raise HTTPException(status_code=422, detail="El nombre debe tener entre 2 y 24 caracteres.")
    if any(ord(character) < 32 for character in normalized):
        raise HTTPException(status_code=422, detail="El nombre contiene caracteres no válidos.")
    if not re.fullmatch(r"[\wÁÉÍÓÚÜÑáéíóúüñ ._-]+", normalized, re.UNICODE):
        raise HTTPException(status_code=422, detail="Usa solo letras, números, espacios, puntos, guiones o guiones bajos.")
    return normalized


def current_player(authorization: Optional[str] = Header(default=None)):
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Falta el token de jugador.")
    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Token de jugador no válido.")
    with get_connection() as connection:
        row = connection.execute(
            "SELECT id, nickname, created_at FROM players WHERE token_hash = ?",
            (hash_token(token),),
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=401, detail="Token de jugador no válido.")
    return dict(row)


def optional_player(authorization: Optional[str] = Header(default=None)):
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    try:
        return current_player(authorization)
    except HTTPException:
        return None


def public_questions(questions):
    return [
        {
            "id": question["id"],
            "cat": question["cat"],
            "category": CATEGORY_LABELS.get(question["cat"], question["cat"]),
            "diff": question["diff"],
            "q": question["q"],
            "options": question["options"],
        }
        for question in questions
    ]


def score_answers(questions, answers):
    correct = 0
    streak = 0
    max_streak = 0
    review = []

    for question, selected in zip(questions, answers):
        is_correct = selected == question["answer"]
        if is_correct:
            correct += 1
            streak += 1
            max_streak = max(max_streak, streak)
        else:
            streak = 0
        review.append(
            {
                "correct": is_correct,
                "selected": selected,
                "answer": question["answer"],
                "explanation": question["explain"],
            }
        )

    score = correct * 100 + max_streak * 20
    return {
        "score": score,
        "correct": correct,
        "total": len(questions),
        "percentage": round((correct / len(questions)) * 100) if questions else 0,
        "max_streak": max_streak,
        "review": review,
    }


def validate_answers(questions, answers):
    if len(answers) != len(questions):
        raise HTTPException(status_code=422, detail="El número de respuestas no coincide con las preguntas.")
    for selected in answers:
        if selected is None:
            continue
        if not isinstance(selected, int) or selected < 0 or selected >= 4:
            raise HTTPException(status_code=422, detail="Respuesta fuera de rango.")


def best_score_rows(connection, mode, start_iso=None):
    where = "s.mode = ?"
    params = [mode]
    if start_iso:
        where += " AND s.created_at >= ?"
        params.append(start_iso)
    rows = connection.execute(
        """
        SELECT nickname, player_id, score, correct, total, created_at, best_rank
        FROM (
          SELECT p.nickname, s.player_id, s.score, s.correct, s.total, s.created_at,
                 ROW_NUMBER() OVER (
                   PARTITION BY s.player_id
                   ORDER BY s.score DESC, s.created_at ASC
                 ) AS best_rank
          FROM scores s
          JOIN players p ON p.id = s.player_id
          WHERE """ + where + """
        )
        WHERE best_rank = 1
        ORDER BY score DESC, created_at ASC
        """,
        params,
    ).fetchall()
    return [dict(row) for row in rows]


def ranked_entries(rows, limit, player_id=None):
    entries = []
    me = None
    for index, row in enumerate(rows):
        entry = {
            "rank": index + 1,
            "nickname": row["nickname"],
            "score": row["score"],
            "correct": row["correct"],
            "total": row["total"],
            "created_at": row["created_at"],
            "is_me": player_id is not None and row["player_id"] == player_id,
        }
        if index < limit:
            entries.append(entry)
        if player_id is not None and row["player_id"] == player_id:
            me = entry
    return entries, me


def daily_leaderboard_rows(connection, challenge_date):
    return connection.execute(
        """
        SELECT nickname, player_id, score, correct, total, created_at
        FROM (
          SELECT p.nickname, da.player_id, da.score, da.correct, da.total, da.submitted_at AS created_at,
                 ROW_NUMBER() OVER (
                   PARTITION BY da.player_id
                   ORDER BY da.score DESC, da.correct DESC, da.submitted_at ASC
                 ) AS best_rank
          FROM daily_attempts da
          JOIN players p ON p.id = da.player_id
          WHERE da.challenge_date = ? AND da.submitted = 1
        )
        WHERE best_rank = 1
        ORDER BY score DESC, correct DESC, created_at ASC
        """,
        (challenge_date,),
    ).fetchall()


def challenge_leaderboard_rows(connection, code):
    return connection.execute(
        """
        SELECT p.nickname, cs.player_id, cs.score, cs.correct, cs.total, cs.submitted_at AS created_at
        FROM challenge_sessions cs
        JOIN players p ON p.id = cs.player_id
        WHERE cs.code = ? AND cs.submitted = 1
        ORDER BY cs.score DESC, cs.correct DESC, cs.submitted_at ASC
        """,
        (code,),
    ).fetchall()


def get_or_create_daily_set(connection, challenge_date, lang="es"):
    set_key = challenge_date if lang != "en" else challenge_date + "|en"
    row = connection.execute(
        "SELECT questions_json FROM daily_sets WHERE challenge_date = ?",
        (set_key,),
    ).fetchone()
    if row is not None:
        return json.loads(row["questions_json"])
    questions = generate_questions("daily-" + set_key, 10, lang)
    connection.execute(
        "INSERT INTO daily_sets (challenge_date, questions_json, created_at) VALUES (?, ?, ?) "
        "ON CONFLICT (challenge_date) DO NOTHING",
        (set_key, json.dumps(questions, ensure_ascii=False), iso_now()),
    )
    row = connection.execute(
        "SELECT questions_json FROM daily_sets WHERE challenge_date = ?",
        (set_key,),
    ).fetchone()
    return json.loads(row["questions_json"])


def generate_challenge_code() -> str:
    return "".join(secrets.choice(CODE_ALPHABET) for _ in range(7))


@app.get("/api/health")
def health():
    return {"status": "ok", "date": today_local()}


@app.post("/api/players", status_code=201)
def create_player(payload: PlayerCreate):
    nickname = normalize_nickname(payload.nickname)
    nickname_key = nickname.casefold()
    player_id = str(uuid.uuid4())
    token = secrets.token_urlsafe(32)
    created_at = iso_now()

    with get_connection() as connection:
        try:
            connection.execute(
                """
                INSERT INTO players (id, nickname, nickname_key, token_hash, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (player_id, nickname, nickname_key, hash_token(token), created_at),
            )
        except Exception as error:
            if is_integrity_error(error):
                raise HTTPException(status_code=409, detail="Ese nombre ya está en uso. Elige otro.")
            raise

    return {
        "player": {"id": player_id, "nickname": nickname},
        "token": token,
    }


@app.patch("/api/players/me")
def update_player(payload: PlayerUpdate, player=Depends(current_player)):
    nickname = normalize_nickname(payload.nickname)
    with get_connection() as connection:
        try:
            connection.execute(
                "UPDATE players SET nickname = ?, nickname_key = ? WHERE id = ?",
                (nickname, nickname.casefold(), player["id"]),
            )
        except Exception as error:
            if is_integrity_error(error):
                raise HTTPException(status_code=409, detail="Ese nombre ya está en uso. Elige otro.")
            raise
    return {"player": {"id": player["id"], "nickname": nickname}}


@app.delete("/api/players/me", status_code=204)
def delete_player(player=Depends(current_player)):
    with get_connection() as connection:
        connection.execute("DELETE FROM players WHERE id = ?", (player["id"],))
    return None


@app.get("/api/me")
def me(player=Depends(current_player)):
    with get_connection() as connection:
        stats = connection.execute(
            """
            SELECT COUNT(*) AS games,
                   COALESCE(SUM(correct), 0) AS correct,
                   COALESCE(SUM(total), 0) AS total
            FROM scores
            WHERE player_id = ?
            """,
            (player["id"],),
        ).fetchone()
        pending = connection.execute(
            "SELECT id, challenge_date FROM daily_sessions WHERE player_id = ? AND submitted = 0 ORDER BY created_at DESC LIMIT 1",
            (player["id"],),
        ).fetchone()
    return {
        "player": player,
        "games": stats["games"],
        "correct": stats["correct"],
        "total": stats["total"],
        "pending_daily_session": dict(pending) if pending else None,
    }


@app.post("/api/scores", status_code=201)
def submit_score(payload: ScoreCreate, player=Depends(current_player)):
    if payload.mode not in MODE_COUNTS:
        raise HTTPException(status_code=422, detail="Modo de juego no válido.")
    if payload.total != MODE_COUNTS[payload.mode]:
        raise HTTPException(status_code=422, detail="El número de preguntas no coincide con el modo.")
    if payload.correct > payload.total:
        raise HTTPException(status_code=422, detail="Los aciertos no pueden superar el total.")

    created_at = iso_now()
    with get_connection() as connection:
        connection.execute(
            """
            INSERT INTO scores (player_id, mode, score, correct, total, duration_ms, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                player["id"],
                payload.mode,
                payload.score,
                payload.correct,
                payload.total,
                payload.duration_ms,
                created_at,
            ),
        )
        rows = best_score_rows(connection, payload.mode, week_start_iso())

    _, mine = ranked_entries(rows, 20, player["id"])
    return {"ok": True, "weekly_rank": mine["rank"] if mine else None}


@app.get("/api/leaderboard")
def leaderboard(
    period: str = Query(default="week"),
    mode: str = Query(default="sprint"),
    limit: int = Query(default=20, ge=1, le=50),
    player=Depends(optional_player),
):
    if period not in ("week", "all"):
        raise HTTPException(status_code=422, detail="Periodo no válido.")
    if mode not in MODE_COUNTS:
        raise HTTPException(status_code=422, detail="Modo no válido.")

    with get_connection() as connection:
        rows = best_score_rows(
            connection,
            mode,
            week_start_iso() if period == "week" else None,
        )
    entries, mine = ranked_entries(rows, limit, player["id"] if player else None)
    return {
        "period": period,
        "mode": mode,
        "entries": entries,
        "me": mine,
        "player": player["nickname"] if player else None,
    }


@app.get("/api/leaderboard/daily")
def daily_leaderboard(
    challenge_date: Optional[str] = Query(default=None),
    player=Depends(optional_player),
):
    if challenge_date is not None:
        try:
            date.fromisoformat(challenge_date)
        except ValueError:
            raise HTTPException(status_code=422, detail="Fecha no válida.")
    target_date = challenge_date or today_local()
    with get_connection() as connection:
        rows = daily_leaderboard_rows(connection, target_date)
    entries, mine = ranked_entries(rows, 20, player["id"] if player else None)
    return {"date": target_date, "entries": entries, "me": mine}


@app.get("/api/daily/status")
def daily_status(player=Depends(current_player)):
    target_date = today_local()
    with get_connection() as connection:
        best = connection.execute(
            """
            SELECT * FROM daily_attempts
            WHERE player_id = ? AND challenge_date = ? AND submitted = 1
            ORDER BY score DESC, correct DESC, submitted_at ASC
            LIMIT 1
            """,
            (player["id"], target_date),
        ).fetchone()
        attempts_count = connection.execute(
            "SELECT COUNT(*) AS count FROM daily_attempts WHERE player_id = ? AND challenge_date = ? AND submitted = 1",
            (player["id"], target_date),
        ).fetchone()["count"]
        rows = daily_leaderboard_rows(connection, target_date)
    entries, mine = ranked_entries(rows, 10, player["id"])
    return {
        "date": target_date,
        "completed": attempts_count > 0,
        "started": attempts_count > 0,
        "score": best["score"] if best else None,
        "correct": best["correct"] if best else None,
        "total": best["total"] if best else 10,
        "rank": mine["rank"] if mine else None,
        "attempts": attempts_count,
        "leaderboard": entries,
    }


@app.post("/api/daily/start")
def daily_start(payload: DailyStart = Body(default=DailyStart()), player=Depends(current_player)):
    if payload.lang not in ("es", "en"):
        raise HTTPException(status_code=422, detail="Idioma no válido.")
    target_date = today_local()
    session_id = secrets.token_urlsafe(24)
    questions = generate_questions(
        "daily-" + target_date + "-" + secrets.token_hex(8),
        10,
        payload.lang,
    )
    with get_connection() as connection:
        connection.execute(
            """
            INSERT INTO daily_attempts
              (id, player_id, challenge_date, lang, questions_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                session_id,
                player["id"],
                target_date,
                payload.lang,
                json.dumps(questions, ensure_ascii=False),
                iso_now(),
            ),
        )
    return {
        "session_id": session_id,
        "date": target_date,
        "total": len(questions),
        "questions": public_questions(questions),
    }


@app.post("/api/daily/submit")
def daily_submit(payload: AnswerSubmit, player=Depends(current_player)):
    target_date = today_local()
    with get_connection() as connection:
        session = connection.execute(
            "SELECT * FROM daily_attempts WHERE id = ? AND player_id = ?",
            (payload.session_id, player["id"]),
        ).fetchone()
        if session is None:
            raise HTTPException(status_code=404, detail="Intento de reto diario no encontrado.")
        if session["submitted"]:
            raise HTTPException(status_code=409, detail="Este intento ya está enviado.")
        if session["challenge_date"] != target_date:
            raise HTTPException(status_code=409, detail="Este reto ya no está activo.")

        questions = json.loads(session["questions_json"])
        validate_answers(questions, payload.answers)
        result = score_answers(questions, payload.answers)
        submitted_at = iso_now()
        connection.execute(
            """
            UPDATE daily_attempts
            SET submitted = 1, score = ?, correct = ?, total = ?, max_streak = ?,
                duration_ms = ?, submitted_at = ?
            WHERE id = ?
            """,
            (
                result["score"],
                result["correct"],
                result["total"],
                result["max_streak"],
                payload.duration_ms,
                submitted_at,
                session["id"],
            ),
        )
        rows = daily_leaderboard_rows(connection, target_date)
    entries, mine = ranked_entries(rows, 10, player["id"])
    return dict(
        result,
        date=target_date,
        rank=mine["rank"] if mine else None,
        attempts=len(rows),
        leaderboard=entries,
    )


@app.post("/api/challenges", status_code=201)
def create_challenge(payload: ChallengeCreate, player=Depends(current_player)):
    if payload.mode not in MODE_COUNTS:
        raise HTTPException(status_code=422, detail="Modo no válido.")
    if payload.lang not in ("es", "en"):
        raise HTTPException(status_code=422, detail="Idioma no válido.")
    total = MODE_COUNTS[payload.mode]
    with get_connection() as connection:
        for _ in range(20):
            code = generate_challenge_code()
            exists = connection.execute(
                "SELECT 1 FROM challenges WHERE code = ?",
                (code,),
            ).fetchone()
            if exists is None:
                break
        else:
            raise HTTPException(status_code=500, detail="No se pudo generar el código del reto.")

        questions = generate_questions("challenge-" + code, total, payload.lang)
        connection.execute(
            """
            INSERT INTO challenges (code, creator_id, mode, total, questions_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                code,
                player["id"],
                payload.mode,
                total,
                json.dumps(questions, ensure_ascii=False),
                iso_now(),
            ),
        )
    return {
        "code": code,
        "mode": payload.mode,
        "total": total,
        "url": GAME_URL.rstrip("/") + "/?reto=" + code + "&lang=" + payload.lang,
    }


@app.get("/api/challenges/{code}")
def challenge_info(code: str):
    with get_connection() as connection:
        challenge = connection.execute(
            """
            SELECT c.*, p.nickname AS creator
            FROM challenges c
            JOIN players p ON p.id = c.creator_id
            WHERE c.code = ?
            """,
            (code.upper(),),
        ).fetchone()
        if challenge is None:
            raise HTTPException(status_code=404, detail="Reto no encontrado.")
        rows = challenge_leaderboard_rows(connection, challenge["code"])
    entries, _ = ranked_entries(rows, 5)
    return {
        "code": challenge["code"],
        "creator": challenge["creator"],
        "mode": challenge["mode"],
        "total": challenge["total"],
        "created_at": challenge["created_at"],
        "attempts": len(rows),
        "leaderboard": entries,
    }


@app.post("/api/challenges/{code}/start")
def challenge_start(code: str, player=Depends(current_player)):
    code = code.upper()
    with get_connection() as connection:
        challenge = connection.execute(
            "SELECT * FROM challenges WHERE code = ?",
            (code,),
        ).fetchone()
        if challenge is None:
            raise HTTPException(status_code=404, detail="Reto no encontrado.")
        existing = connection.execute(
            "SELECT * FROM challenge_sessions WHERE code = ? AND player_id = ?",
            (code, player["id"]),
        ).fetchone()
        if existing and existing["submitted"]:
            raise HTTPException(
                status_code=409,
                detail={"code": "challenge_completed", "message": "Ya has completado este reto."},
            )
        if existing is None:
            session_id = secrets.token_urlsafe(24)
            connection.execute(
                """
                INSERT INTO challenge_sessions
                  (id, code, player_id, questions_json, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (session_id, code, player["id"], challenge["questions_json"], iso_now()),
            )
            existing = connection.execute(
                "SELECT * FROM challenge_sessions WHERE id = ?",
                (session_id,),
            ).fetchone()
        questions = json.loads(existing["questions_json"])
    return {
        "session_id": existing["id"],
        "code": code,
        "total": len(questions),
        "questions": public_questions(questions),
    }


@app.post("/api/challenges/{code}/submit")
def challenge_submit(code: str, payload: AnswerSubmit, player=Depends(current_player)):
    code = code.upper()
    with get_connection() as connection:
        session = connection.execute(
            "SELECT * FROM challenge_sessions WHERE id = ? AND code = ? AND player_id = ?",
            (payload.session_id, code, player["id"]),
        ).fetchone()
        if session is None:
            raise HTTPException(status_code=404, detail="Sesión de reto no encontrada.")
        if session["submitted"]:
            raise HTTPException(status_code=409, detail="Este reto ya está enviado.")

        questions = json.loads(session["questions_json"])
        validate_answers(questions, payload.answers)
        result = score_answers(questions, payload.answers)
        connection.execute(
            """
            UPDATE challenge_sessions
            SET submitted = 1, score = ?, correct = ?, total = ?, max_streak = ?,
                duration_ms = ?, submitted_at = ?
            WHERE id = ?
            """,
            (
                result["score"],
                result["correct"],
                result["total"],
                result["max_streak"],
                payload.duration_ms,
                iso_now(),
                session["id"],
            ),
        )
        rows = challenge_leaderboard_rows(connection, code)
    entries, mine = ranked_entries(rows, 20, player["id"])
    return dict(
        result,
        code=code,
        rank=mine["rank"] if mine else None,
        attempts=len(rows),
        leaderboard=entries,
    )


@app.get("/api/challenges/{code}/leaderboard")
def challenge_leaderboard(code: str, player=Depends(optional_player)):
    code = code.upper()
    with get_connection() as connection:
        challenge = connection.execute(
            "SELECT code FROM challenges WHERE code = ?",
            (code,),
        ).fetchone()
        if challenge is None:
            raise HTTPException(status_code=404, detail="Reto no encontrado.")
        rows = challenge_leaderboard_rows(connection, code)
    entries, mine = ranked_entries(rows, 20, player["id"] if player else None)
    return {"code": code, "entries": entries, "me": mine}


@app.post("/api/slack/daily")
async def slack_daily(x_admin_token: Optional[str] = Header(default=None)):
    expected = os.getenv("SLACK_ADMIN_TOKEN", "")
    if not expected or not x_admin_token or not secrets.compare_digest(x_admin_token, expected):
        raise HTTPException(status_code=401, detail="Token de administración no válido.")
    challenge_date = today_local()
    try:
        await send_daily_message(challenge_date, GAME_URL)
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error))
    return {"ok": True, "date": challenge_date}
