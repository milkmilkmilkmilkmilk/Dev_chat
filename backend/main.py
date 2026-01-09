import sys
from pathlib import Path

# プロジェクトルートをPythonパスに追加（絶対パスを使用）
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
import uvicorn

from backend.config import settings
from backend.security.token_manager import token_manager
from backend.security.middleware import SecurityMiddleware
from backend.api.routes import router
from backend.database.connection import init_db, close_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    """アプリケーションのライフサイクル管理"""
    # 起動時処理
    # 1. DB初期化
    await init_db()

    # 2. トークン生成・表示
    token = token_manager.generate()
    print("\n" + "=" * 60)
    print("AUTHENTICATION TOKEN (paste this into the UI):")
    print(f"\n  {token}\n")
    print("=" * 60 + "\n")

    yield

    # 終了時処理
    await close_db()


app = FastAPI(
    title="OWASP LLM02 Learning Chatbot",
    description="LLM出力の安全な取り扱いを学習するためのローカルチャットボット",
    version="0.1.0",
    lifespan=lifespan,
)

# セキュリティミドルウェア登録
app.add_middleware(SecurityMiddleware)

# APIルート登録
app.include_router(router, prefix="/api")

# 静的ファイル配信（フロントエンド）
frontend_path = PROJECT_ROOT / "frontend"
app.mount("/", StaticFiles(directory=str(frontend_path), html=True), name="frontend")


if __name__ == "__main__":
    print(f"\nStarting server at http://{settings.host}:{settings.port}")
    print("Press Ctrl+C to stop\n")

    uvicorn.run(
        app,
        host=settings.host,  # 127.0.0.1限定（localhost限定）
        port=settings.port,
    )
