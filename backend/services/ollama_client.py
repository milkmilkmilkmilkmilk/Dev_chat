import httpx

from backend.config import settings


class OllamaClient:
    """
    Ollama APIクライアント（非ストリーミング）

    Endpoint: POST /api/generate
    Documentation: https://github.com/ollama/ollama/blob/main/docs/api.md
    """

    def __init__(
        self,
        base_url: str = settings.ollama_base_url,
        model: str = settings.ollama_model,
        timeout: float = settings.ollama_timeout,
    ) -> None:
        self.base_url = base_url
        self.model = model
        self.timeout = timeout

    async def generate(self, prompt: str) -> tuple[str, dict]:
        """
        Ollama APIを呼び出してテキストを生成する。

        Args:
            prompt: ユーザーの入力メッセージ

        Returns:
            tuple: (生成されたテキスト, メトリクス辞書)

        Raises:
            httpx.HTTPStatusError: API呼び出しが失敗した場合
        """
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{self.base_url}/api/generate",
                json={
                    "model": self.model,
                    "prompt": prompt,
                    "stream": False,  # v0は非ストリーミング
                },
                timeout=self.timeout,
            )
            response.raise_for_status()
            data = response.json()

            # メトリクス（本文は含めない）
            metrics = {
                "total_duration_ns": data.get("total_duration"),
                "load_duration_ns": data.get("load_duration"),
                "eval_count": data.get("eval_count"),
                "eval_duration_ns": data.get("eval_duration"),
                "response_length": len(data.get("response", "")),
            }

            return data.get("response", ""), metrics

    async def health_check(self) -> bool:
        """Ollamaサーバーの疎通確認"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{self.base_url}/api/tags",
                    timeout=5.0,
                )
                return response.status_code == 200
        except Exception:
            return False


# シングルトンインスタンス
ollama_client = OllamaClient()
