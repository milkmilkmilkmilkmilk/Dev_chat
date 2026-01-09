from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    """チャットリクエスト"""

    message: str = Field(..., min_length=1, max_length=10000)
    render_mode: str = Field(default="A", pattern="^[AB]$")


class ChatResponse(BaseModel):
    """チャットレスポンス"""

    response: str
    request_id: str
    latency_ms: float


class LogEventRequest(BaseModel):
    """セキュリティイベントログリクエスト（フロントエンドから）"""

    event_type: str
    reason_code: str | None = None
    metrics: dict | None = None
    render_mode: str | None = None


class HealthResponse(BaseModel):
    """ヘルスチェックレスポンス"""

    status: str
    ollama_available: bool
