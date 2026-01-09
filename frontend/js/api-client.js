/**
 * APIクライアントモジュール
 *
 * セキュリティ要件:
 * - トークンはメモリのみ保持（LocalStorage/IndexedDB禁止）
 * - X-Local-Authヘッダでトークンを送信
 */

const ApiClient = {
    /**
     * 認証トークン（メモリのみ保持、永続化しない）
     */
    token: null,

    /**
     * トークンを設定
     * @param {string} token - 認証トークン
     */
    setToken(token) {
        // メモリのみに保持（LocalStorage/IndexedDBには保存しない）
        this.token = token;
    },

    /**
     * トークンをクリア
     */
    clearToken() {
        this.token = null;
    },

    /**
     * チャットメッセージを送信
     * @param {string} message - ユーザーのメッセージ
     * @param {string} renderMode - 表示モード ('A' または 'B')
     * @returns {Promise<{response: string, request_id: string, latency_ms: number}>}
     */
    async sendMessage(message, renderMode = 'A') {
        if (!this.token) {
            throw new Error('認証トークンが設定されていません');
        }

        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Local-Auth': this.token
            },
            body: JSON.stringify({
                message: message,
                render_mode: renderMode
            })
        });

        if (response.status === 401 || response.status === 403) {
            throw new Error('認証エラー: トークンを確認してください');
        }

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'リクエストが失敗しました');
        }

        return response.json();
    },

    /**
     * セキュリティイベントをログ
     * @param {string} eventType - イベントタイプ
     * @param {string|null} reasonCode - 理由コード
     * @param {object|null} metrics - メトリクス
     */
    async logSecurityEvent(eventType, reasonCode = null, metrics = null) {
        if (!this.token) {
            return; // トークンがない場合はログしない
        }

        try {
            await fetch('/api/log-event', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Local-Auth': this.token
                },
                body: JSON.stringify({
                    event_type: eventType,
                    reason_code: reasonCode,
                    metrics: metrics,
                    render_mode: window.Renderer ? window.Renderer.currentMode : null
                })
            });
        } catch (e) {
            console.warn('Failed to log security event:', e);
        }
    },

    /**
     * ヘルスチェック
     * @returns {Promise<{status: string, ollama_available: boolean}>}
     */
    async healthCheck() {
        if (!this.token) {
            throw new Error('認証トークンが設定されていません');
        }

        const response = await fetch('/api/health', {
            method: 'GET',
            headers: {
                'X-Local-Auth': this.token
            }
        });

        if (!response.ok) {
            throw new Error('ヘルスチェックが失敗しました');
        }

        return response.json();
    }
};

// グローバルに公開
window.ApiClient = ApiClient;
