import aiosqlite
from pathlib import Path

from backend.config import settings

# グローバル接続（アプリケーション起動時に初期化）
_db: aiosqlite.Connection | None = None


async def init_db() -> None:
    """データベースを初期化し、テーブルを作成する"""
    global _db

    # dataディレクトリが存在しない場合は作成
    db_path = Path(settings.db_path)
    db_path.parent.mkdir(parents=True, exist_ok=True)

    _db = await aiosqlite.connect(settings.db_path)

    # テーブル作成
    await _db.execute("""
        CREATE TABLE IF NOT EXISTS security_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_time TEXT NOT NULL,
            request_id TEXT NOT NULL,
            event_type TEXT NOT NULL,
            severity TEXT NOT NULL,
            reason_code TEXT,
            metrics TEXT,
            render_mode TEXT
        )
    """)

    # インデックス作成
    await _db.execute(
        "CREATE INDEX IF NOT EXISTS idx_event_time ON security_events(event_time)"
    )
    await _db.execute(
        "CREATE INDEX IF NOT EXISTS idx_event_type ON security_events(event_type)"
    )

    await _db.commit()


async def get_db() -> aiosqlite.Connection:
    """データベース接続を取得する"""
    if _db is None:
        raise RuntimeError("Database not initialized. Call init_db() first.")
    return _db


async def close_db() -> None:
    """データベース接続を閉じる"""
    global _db
    if _db is not None:
        await _db.close()
        _db = None
