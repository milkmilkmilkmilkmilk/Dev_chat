import secrets


class TokenManager:
    """
    起動時にランダムトークンを生成し、APIリクエストの認可に使用する。
    - トークンは揮発性（メモリのみ、永続化しない）
    - タイミング攻撃耐性のある比較を使用
    """

    def __init__(self) -> None:
        self._token: str | None = None

    def generate(self) -> str:
        """32バイトのURL安全なランダムトークンを生成"""
        self._token = secrets.token_urlsafe(32)
        return self._token

    def validate(self, provided_token: str | None) -> bool:
        """
        トークンを検証する。
        - Noneまたは空文字列の場合はFalse
        - タイミング攻撃耐性のある比較を使用
        """
        if not provided_token or not self._token:
            return False
        return secrets.compare_digest(self._token, provided_token)


# シングルトンインスタンス
token_manager = TokenManager()
