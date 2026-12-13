import os
import sqlite3
import uuid
from datetime import datetime, timezone
from typing import Dict, List, Optional

from .safety import redact_pii


def _db_path() -> str:
    return os.getenv("CONMED_DB_PATH", "conmed_history.db")


def init_db() -> None:
    with sqlite3.connect(_db_path()) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS messages (
                id TEXT PRIMARY KEY,
                conversation_id TEXT NOT NULL,
                mode TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                urgent INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def save_exchange(
    conversation_id: Optional[str],
    mode: str,
    user_text: str,
    assistant_text: str,
    urgent: bool,
) -> str:
    init_db()
    conv_id = conversation_id or str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    safe_user = redact_pii(user_text)
    safe_assistant = redact_pii(assistant_text)

    with sqlite3.connect(_db_path()) as conn:
        conn.execute(
            "INSERT INTO messages (id, conversation_id, mode, role, content, urgent, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), conv_id, mode, "user", safe_user, int(urgent), now),
        )
        conn.execute(
            "INSERT INTO messages (id, conversation_id, mode, role, content, urgent, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), conv_id, mode, "assistant", safe_assistant, int(urgent), now),
        )
        conn.commit()
    return conv_id


def list_history(conversation_id: Optional[str] = None, limit: int = 50) -> List[Dict]:
    init_db()
    bounded = max(1, min(limit, 200))
    with sqlite3.connect(_db_path()) as conn:
        conn.row_factory = sqlite3.Row
        if conversation_id:
            rows = conn.execute(
                "SELECT id, conversation_id, mode, role, content, urgent, created_at "
                "FROM messages WHERE conversation_id = ? ORDER BY created_at ASC LIMIT ?",
                (conversation_id, bounded),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT id, conversation_id, mode, role, content, urgent, created_at "
                "FROM messages ORDER BY created_at DESC LIMIT ?",
                (bounded,),
            ).fetchall()
    return [
        {
            "id": row["id"],
            "conversation_id": row["conversation_id"],
            "mode": row["mode"],
            "role": row["role"],
            "content": row["content"],
            "urgent": bool(row["urgent"]),
            "created_at": row["created_at"],
        }
        for row in rows
    ]


def delete_conversation(conversation_id: str) -> int:
    init_db()
    with sqlite3.connect(_db_path()) as conn:
        cursor = conn.execute(
            "DELETE FROM messages WHERE conversation_id = ?",
            (conversation_id,),
        )
        conn.commit()
        return cursor.rowcount
