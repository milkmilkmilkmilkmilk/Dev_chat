import json
from datetime import datetime, timezone

from backend.database.connection import get_db


async def log_security_event(
    request_id: str,
    event_type: str,
    severity: str = "INFO",
    reason_code: str | None = None,
    metrics: dict | None = None,
    render_mode: str | None = None,
) -> None:
    """
    セキュリティイベントをSQLiteに記録する。

    注意: 本文（ユーザー入力、LLM出力）は記録しない。
    トークンそのものも記録しない。
    """
    try:
        db = await get_db()
        await db.execute(
            """
            INSERT INTO security_events
            (event_time, request_id, event_type, severity, reason_code, metrics, render_mode)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                datetime.now(timezone.utc).isoformat(),
                request_id,
                event_type,
                severity,
                reason_code,
                json.dumps(metrics) if metrics else None,
                render_mode,
            ),
        )
        await db.commit()
    except Exception:
        # ログ記録失敗はアプリケーションを停止させない
        pass
