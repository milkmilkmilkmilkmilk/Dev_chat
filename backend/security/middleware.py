import uuid
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse

from backend.config import settings
from backend.security.token_manager import token_manager
from backend.security.host_validator import validate_host
from backend.services.logger_service import log_security_event


class SecurityMiddleware(BaseHTTPMiddleware):
    """
    セキュリティミドルウェア:
    1. Hostヘッダ検証（DNS Rebinding対策）
    2. トークン認可（静的ファイル以外）
    """

    # トークン検証をスキップするパス（静的ファイル）
    SKIP_AUTH_PREFIXES = (
        "/",  # index.html
        "/css/",
        "/js/",
        "/favicon.ico",
    )

    # APIパスのプレフィックス
    API_PREFIX = "/api/"

    async def dispatch(self, request: Request, call_next):
        request_id = str(uuid.uuid4())
        request.state.request_id = request_id
        path = request.url.path

        # 1. Hostヘッダ検証（全リクエスト）
        host = request.headers.get("host")
        if not validate_host(host, settings.allowed_hosts):
            await log_security_event(
                request_id=request_id,
                event_type="HOST_REJECTED",
                severity="WARN",
                reason_code="INVALID_HOST",
            )
            return JSONResponse(
                status_code=403,
                content={"detail": "Forbidden: Invalid Host header"},
            )

        # 2. トークン認可（APIパスのみ）
        if path.startswith(self.API_PREFIX):
            token = request.headers.get("X-Local-Auth")
            if not token_manager.validate(token):
                await log_security_event(
                    request_id=request_id,
                    event_type="AUTH_FAILED",
                    severity="WARN",
                    reason_code="MISSING_TOKEN" if not token else "INVALID_TOKEN",
                )
                return JSONResponse(
                    status_code=401,
                    content={"detail": "Unauthorized: Invalid or missing token"},
                )

        response = await call_next(request)
        return response
