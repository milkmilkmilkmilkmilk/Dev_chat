"""
セキュリティイベントログのテーブル定義

収集するイベント:
- AUTH_FAILED: 認証トークン不正/欠落
- HOST_REJECTED: 不正なHostヘッダ
- LINK_DETECTED_HTTP: http/https URL検出
- LINK_BLOCKED_NON_HTTP: 非http/httpsスキーム検出（ブロック）
- NAV_CONFIRM_SHOWN: 遷移確認ダイアログ表示
- NAV_ALLOWED: ユーザーが遷移を許可
- RENDER_MODE_CHANGED: 表示モード変更

収集しないログ:
- ユーザー入力本文、LLM出力本文
- トークンそのもの
- URL全文（必要ならホスト名等へ丸める）
"""

EVENT_TYPES = {
    "AUTH_FAILED": "認証トークン不正/欠落",
    "HOST_REJECTED": "不正なHostヘッダ",
    "LINK_DETECTED_HTTP": "http/https URL検出",
    "LINK_BLOCKED_NON_HTTP": "非http/httpsスキーム検出（ブロック）",
    "NAV_CONFIRM_SHOWN": "遷移確認ダイアログ表示",
    "NAV_ALLOWED": "ユーザーが遷移を許可",
    "NAV_CANCELLED": "ユーザーが遷移をキャンセル",
    "RENDER_MODE_CHANGED": "表示モード変更",
    "CHAT_REQUEST": "チャットリクエスト",
}

SEVERITY_LEVELS = ["INFO", "WARN", "ERROR"]

REASON_CODES = {
    "MISSING_TOKEN": "トークン欠落",
    "INVALID_TOKEN": "トークン不正",
    "INVALID_HOST": "不正なHost",
    "NON_HTTP_SCHEME": "非http/httpsスキーム",
}
