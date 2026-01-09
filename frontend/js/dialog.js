/**
 * 確認ダイアログモジュール
 *
 * OWASP LLM02対策: リンク遷移前に確認を表示、同一タブで遷移
 */

const Dialog = {
    /**
     * リンククリック時のハンドラ
     * @param {Event} event - クリックイベント
     */
    handleLinkClick(event) {
        event.preventDefault();
        const url = event.target.href;

        // セキュリティイベントをログ
        this.logNavigationEvent('NAV_CONFIRM_SHOWN', url);

        // ネイティブconfirmでブロッキング確認
        const message = [
            '外部サイトに遷移します。',
            '',
            'URL: ' + url,
            '',
            '続行しますか？'
        ].join('\n');

        const confirmed = confirm(message);

        if (confirmed) {
            // 同一タブで遷移（target="_blank"を使わない）
            this.logNavigationEvent('NAV_ALLOWED', url);
            window.location.href = url;
        } else {
            this.logNavigationEvent('NAV_CANCELLED', url);
        }
    },

    /**
     * 遷移イベントをバックエンドにログ
     * @param {string} eventType - イベントタイプ
     * @param {string} url - 対象URL（ホスト名のみ記録）
     */
    async logNavigationEvent(eventType, url) {
        try {
            // URLからホスト名のみ抽出（全文は記録しない）
            let hostname = '';
            try {
                hostname = new URL(url).hostname;
            } catch {
                hostname = 'parse_error';
            }

            // ApiClientが利用可能な場合のみログ送信
            if (window.ApiClient && window.ApiClient.token) {
                await window.ApiClient.logSecurityEvent(eventType, null, {
                    target_host: hostname
                });
            }
        } catch (e) {
            console.warn('Failed to log navigation event:', e);
        }
    },

    /**
     * アンカー要素にクリックハンドラを設定
     * @param {HTMLAnchorElement} anchor - 設定するアンカー要素
     */
    attachToAnchor(anchor) {
        anchor.addEventListener('click', (e) => this.handleLinkClick(e));
    }
};

// グローバルに公開
window.Dialog = Dialog;
