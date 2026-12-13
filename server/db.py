import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent
DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
DB_PATH = Path(os.getenv("DATABASE_PATH", str(BASE_DIR / "data" / "cuadra.db")))
USE_POSTGRES = bool(DATABASE_URL)

if USE_POSTGRES:
    import psycopg
    from psycopg.rows import dict_row


SQLITE_SCHEMA = """
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  nickname TEXT NOT NULL,
  nickname_key TEXT NOT NULL UNIQUE,
  token_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  mode TEXT NOT NULL,
  score INTEGER NOT NULL,
  correct INTEGER NOT NULL,
  total INTEGER NOT NULL,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_scores_mode_created
  ON scores(mode, created_at);
CREATE INDEX IF NOT EXISTS idx_scores_player
  ON scores(player_id);

CREATE TABLE IF NOT EXISTS daily_sets (
  challenge_date TEXT PRIMARY KEY,
  questions_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS daily_sessions (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  challenge_date TEXT NOT NULL,
  questions_json TEXT NOT NULL,
  submitted INTEGER NOT NULL DEFAULT 0,
  score INTEGER,
  correct INTEGER,
  total INTEGER,
  max_streak INTEGER,
  duration_ms INTEGER,
  created_at TEXT NOT NULL,
  submitted_at TEXT,
  UNIQUE(player_id, challenge_date)
);

CREATE TABLE IF NOT EXISTS daily_attempts (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  challenge_date TEXT NOT NULL,
  lang TEXT NOT NULL DEFAULT 'es',
  questions_json TEXT NOT NULL,
  submitted INTEGER NOT NULL DEFAULT 0,
  score INTEGER,
  correct INTEGER,
  total INTEGER,
  max_streak INTEGER,
  duration_ms INTEGER,
  created_at TEXT NOT NULL,
  submitted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_daily_attempts_date
  ON daily_attempts(challenge_date);
CREATE INDEX IF NOT EXISTS idx_daily_attempts_player
  ON daily_attempts(player_id);

CREATE TABLE IF NOT EXISTS challenges (
  code TEXT PRIMARY KEY,
  creator_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  mode TEXT NOT NULL,
  total INTEGER NOT NULL,
  questions_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS challenge_sessions (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL REFERENCES challenges(code) ON DELETE CASCADE,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  questions_json TEXT NOT NULL,
  submitted INTEGER NOT NULL DEFAULT 0,
  score INTEGER,
  correct INTEGER,
  total INTEGER,
  max_streak INTEGER,
  duration_ms INTEGER,
  created_at TEXT NOT NULL,
  submitted_at TEXT,
  UNIQUE(code, player_id)
);
CREATE INDEX IF NOT EXISTS idx_challenge_sessions_code
  ON challenge_sessions(code, score);
"""

POSTGRES_SCHEMA = """
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  nickname TEXT NOT NULL,
  nickname_key TEXT NOT NULL UNIQUE,
  token_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS scores (
  id BIGSERIAL PRIMARY KEY,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  mode TEXT NOT NULL,
  score INTEGER NOT NULL,
  correct INTEGER NOT NULL,
  total INTEGER NOT NULL,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_scores_mode_created
  ON scores(mode, created_at);
CREATE INDEX IF NOT EXISTS idx_scores_player
  ON scores(player_id);

CREATE TABLE IF NOT EXISTS daily_sets (
  challenge_date TEXT PRIMARY KEY,
  questions_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS daily_sessions (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  challenge_date TEXT NOT NULL,
  questions_json TEXT NOT NULL,
  submitted INTEGER NOT NULL DEFAULT 0,
  score INTEGER,
  correct INTEGER,
  total INTEGER,
  max_streak INTEGER,
  duration_ms INTEGER,
  created_at TEXT NOT NULL,
  submitted_at TEXT,
  UNIQUE(player_id, challenge_date)
);

CREATE TABLE IF NOT EXISTS daily_attempts (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  challenge_date TEXT NOT NULL,
  lang TEXT NOT NULL DEFAULT 'es',
  questions_json TEXT NOT NULL,
  submitted INTEGER NOT NULL DEFAULT 0,
  score INTEGER,
  correct INTEGER,
  total INTEGER,
  max_streak INTEGER,
  duration_ms INTEGER,
  created_at TEXT NOT NULL,
  submitted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_daily_attempts_date
  ON daily_attempts(challenge_date);
CREATE INDEX IF NOT EXISTS idx_daily_attempts_player
  ON daily_attempts(player_id);

CREATE TABLE IF NOT EXISTS challenges (
  code TEXT PRIMARY KEY,
  creator_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  mode TEXT NOT NULL,
  total INTEGER NOT NULL,
  questions_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS challenge_sessions (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL REFERENCES challenges(code) ON DELETE CASCADE,
  player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  questions_json TEXT NOT NULL,
  submitted INTEGER NOT NULL DEFAULT 0,
  score INTEGER,
  correct INTEGER,
  total INTEGER,
  max_streak INTEGER,
  duration_ms INTEGER,
  created_at TEXT NOT NULL,
  submitted_at TEXT,
  UNIQUE(code, player_id)
);
CREATE INDEX IF NOT EXISTS idx_challenge_sessions_code
  ON challenge_sessions(code, score);
"""


class PostgresConnection:
    """Small adapter so the API can keep using SQLite-style '?' placeholders."""

    def __init__(self, connection):
        self._connection = connection

    def execute(self, sql, params=()):
        return self._connection.execute(sql.replace("?", "%s"), params)

    def commit(self):
        self._connection.commit()

    def rollback(self):
        self._connection.rollback()

    def close(self):
        self._connection.close()


def connect():
    if USE_POSTGRES:
        return PostgresConnection(psycopg.connect(DATABASE_URL, row_factory=dict_row))

    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(str(DB_PATH), timeout=30)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


@contextmanager
def get_connection():
    connection = connect()
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def init_db() -> None:
    with get_connection() as connection:
        if USE_POSTGRES:
            for statement in POSTGRES_SCHEMA.split(";"):
                if statement.strip():
                    connection.execute(statement)
        else:
            connection.executescript(SQLITE_SCHEMA)


def row_to_dict(row):
    return dict(row) if row is not None else None


def is_integrity_error(error) -> bool:
    if isinstance(error, sqlite3.IntegrityError):
        return True
    name = error.__class__.__name__.lower()
    return "integrity" in name or "uniqueviolation" in name
