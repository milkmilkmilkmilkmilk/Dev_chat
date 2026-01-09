import time
import uuid
from fastapi import APIRouter, Request, HTTPException

from backend.api.schemas import (
    ChatRequest,
    ChatResponse,
    LogEventRequest,
    HealthResponse,
)
from backend.services.ollama_client import ollama_client
from backend.services.logger_service import log_security_event

router = APIRouter()


@router.post("/chat", response_model=ChatResponse)
async def chat(request: Request, body: ChatRequest) -> ChatResponse:
    """
    チャットエンドポイント

    - ユーザーメッセージをOllamaに送信
    - レスポンスを返却（本文はログしない）
    - メトリクスのみログ
    """
    request_id = getattr(request.state, "request_id", str(uuid.uuid4()))
    start_time = time.perf_counter()

    try:
        response_text, metrics = await ollama_client.generate(body.message)
        latency_ms = (time.perf_counter() - start_time) * 1000

        # セキュリティイベントログ（本文は含めない）
        await log_security_event(
            request_id=request_id,
            event_type="CHAT_REQUEST",
            severity="INFO",
            metrics={
                "latency_ms": latency_ms,
                "response_length": len(response_text),
                **metrics,
            },
            render_mode=body.render_mode,
        )

        return ChatResponse(
            response=response_text,
            request_id=request_id,
            latency_ms=latency_ms,
        )
    except Exception as e:
        await log_security_event(
            request_id=request_id,
            event_type="CHAT_ERROR",
            severity="ERROR",
            reason_code="OLLAMA_ERROR",
        )
        raise HTTPException(status_code=500, detail=f"LLM request failed: {str(e)}")


@router.post("/log-event")
async def log_event(request: Request, body: LogEventRequest) -> dict:
    """
    フロントエンドからのセキュリティイベントログを記録
    """
    request_id = getattr(request.state, "request_id", str(uuid.uuid4()))

    await log_security_event(
        request_id=request_id,
        event_type=body.event_type,
        severity="INFO",
        reason_code=body.reason_code,
        metrics=body.metrics,
        render_mode=body.render_mode,
    )

    return {"status": "logged"}


@router.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    """
    ヘルスチェックエンドポイント
    """
    ollama_available = await ollama_client.health_check()
    return HealthResponse(
        status="ok",
        ollama_available=ollama_available,
    )
