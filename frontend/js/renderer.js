/**
 * 安全な描画モジュール
 *
 * OWASP LLM02対策の核心:
 * - innerHTML禁止、textContent使用
 * - モードA: プレーンテキスト
 * - モードB: http/httpsのみ安全にリンク化
 */

const Renderer = {
    /**
     * 現在の表示モード
     */
    currentMode: 'A',

    /**
     * モードを設定
     * @param {string} mode - 'A' または 'B'
     */
    setMode(mode) {
        if (mode === 'A' || mode === 'B') {
            this.currentMode = mode;
            this.logModeChange(mode);
        }
    },

    /**
     * モード変更をログ
     * @param {string} mode - 新しいモード
     */
    async logModeChange(mode) {
        try {
            if (window.ApiClient && window.ApiClient.token) {
                await window.ApiClient.logSecurityEvent('RENDER_MODE_CHANGED', null, {
                    new_mode: mode
                });
            }
        } catch (e) {
            console.warn('Failed to log mode change:', e);
        }
    },

    /**
     * メッセージを描画
     * @param {string} text - 描画するテキスト
     * @param {HTMLElement} container - 描画先のコンテナ
     * @param {string} role - 'user', 'assistant', 'system', 'error'
     */
    render(text, container, role = 'assistant') {
        const div = document.createElement('div');
        div.className = `message ${role}`;

        if (this.currentMode === 'A') {
            this.renderModeA(text, div);
        } else if (this.currentMode === 'B') {
            this.renderModeB(text, div);
        }

        container.appendChild(div);
        this.scrollToBottom(container);
    },

    /**
     * モードA: プレーンテキスト描画
     * XSS防止の核心: textContentのみ使用、innerHTMLは使わない
     *
     * @param {string} text - 描画するテキスト
     * @param {HTMLElement} element - 描画先の要素
     */
    renderModeA(text, element) {
        // textContentを使用することで、HTMLタグは文字列として表示される
        element.textContent = text;
    },

    /**
     * モードB: http/httpsのみ安全にリンク化
     *
     * @param {string} text - 描画するテキスト
     * @param {HTMLElement} element - 描画先の要素
     */
    renderModeB(text, element) {
        // URLとテキストに分割
        const parts = window.UrlParser.splitByUrls(text);

        parts.forEach(part => {
            if (part.type === 'url' && part.allowed) {
                // 許可されたURL: アンカー要素を作成
                const anchor = document.createElement('a');
                anchor.href = part.content;
                // textContentで安全に表示（innerHTML禁止）
                anchor.textContent = part.content;
                // 確認ダイアログ付きのクリックハンドラを設定
                window.Dialog.attachToAnchor(anchor);
                element.appendChild(anchor);

                // http/https URLを検出したことをログ
                this.logUrlDetection(part.content, true);
            } else if (part.type === 'url' && !part.allowed) {
                // 許可されていないURL: テキストノードとして追加（リンク化しない）
                element.appendChild(document.createTextNode(part.content));

                // 非http/httpsスキームをブロックしたことをログ
                this.logUrlDetection(part.content, false);
            } else {
                // 通常のテキスト: テキストノードとして追加
                element.appendChild(document.createTextNode(part.content));
            }
        });
    },

    /**
     * URL検出をログ
     * @param {string} url - 検出されたURL
     * @param {boolean} allowed - 許可されたかどうか
     */
    async logUrlDetection(url, allowed) {
        try {
            // URLからホスト名のみ抽出（全文は記録しない）
            let hostname = '';
            let scheme = '';
            try {
                const parsed = new URL(url);
                hostname = parsed.hostname;
                scheme = parsed.protocol;
            } catch {
                scheme = url.includes(':') ? url.split(':')[0] : 'unknown';
            }

            if (window.ApiClient && window.ApiClient.token) {
                await window.ApiClient.logSecurityEvent(
                    allowed ? 'LINK_DETECTED_HTTP' : 'LINK_BLOCKED_NON_HTTP',
                    allowed ? null : 'NON_HTTP_SCHEME',
                    {
                        target_host: hostname,
                        scheme: scheme
                    }
                );
            }
        } catch (e) {
            console.warn('Failed to log URL detection:', e);
        }
    },

    /**
     * ローディング表示
     * @param {HTMLElement} container - 描画先のコンテナ
     * @returns {HTMLElement} ローディング要素
     */
    showLoading(container) {
        const div = document.createElement('div');
        div.className = 'message assistant loading';
        div.textContent = '応答を生成中';
        container.appendChild(div);
        this.scrollToBottom(container);
        return div;
    },

    /**
     * ローディング表示を削除
     * @param {HTMLElement} loadingElement - ローディング要素
     */
    removeLoading(loadingElement) {
        if (loadingElement && loadingElement.parentNode) {
            loadingElement.parentNode.removeChild(loadingElement);
        }
    },

    /**
     * コンテナを最下部にスクロール
     * @param {HTMLElement} container - スクロール対象のコンテナ
     */
    scrollToBottom(container) {
        const parent = container.parentElement;
        if (parent) {
            parent.scrollTop = parent.scrollHeight;
        }
    }
};

// グローバルに公開
window.Renderer = Renderer;
