/**
 * URL解析・検証モジュール
 *
 * OWASP LLM02対策: http/https以外のスキームはリンク化しない
 */

const UrlParser = {
    /**
     * 許可されたスキームのリスト
     */
    ALLOWED_SCHEMES: ['http:', 'https:'],

    /**
     * URL検出用の正規表現
     * http/httpsで始まるURLを検出
     */
    URL_REGEX: /(https?:\/\/[^\s<>"']+)/gi,

    /**
     * スキームが許可されているか確認
     * @param {string} url - 検証するURL
     * @returns {boolean} http/httpsの場合true
     */
    isAllowedScheme(url) {
        try {
            const parsed = new URL(url);
            return this.ALLOWED_SCHEMES.includes(parsed.protocol);
        } catch {
            return false;
        }
    },

    /**
     * テキストからURLを抽出し、許可/非許可を判定
     * @param {string} text - 解析するテキスト
     * @returns {Array<{url: string, allowed: boolean, scheme: string}>}
     */
    extractUrls(text) {
        // すべてのURL様の文字列を検出（各種スキーム）
        const allUrlRegex = /(?:https?|ftp|mailto|javascript|data|file|tel):\/\/[^\s<>"']+|(?:mailto|javascript|data|tel):[^\s<>"']+/gi;
        const matches = text.match(allUrlRegex) || [];

        return matches.map(url => {
            let scheme = '';
            try {
                // javascript:やdata:などはURLコンストラクタでパースできない場合がある
                if (url.includes(':')) {
                    scheme = url.split(':')[0] + ':';
                }
                const parsed = new URL(url);
                scheme = parsed.protocol;
            } catch {
                // パース失敗時はスキーム部分だけ抽出
                if (url.includes(':')) {
                    scheme = url.split(':')[0] + ':';
                }
            }

            return {
                url,
                allowed: this.isAllowedScheme(url),
                scheme
            };
        });
    },

    /**
     * テキストをURL部分とそれ以外に分割
     * @param {string} text - 分割するテキスト
     * @returns {Array<{type: 'text'|'url', content: string, allowed?: boolean}>}
     */
    splitByUrls(text) {
        const result = [];
        let lastIndex = 0;
        let match;

        // 正規表現をリセット
        this.URL_REGEX.lastIndex = 0;

        while ((match = this.URL_REGEX.exec(text)) !== null) {
            // URLの前のテキスト部分
            if (match.index > lastIndex) {
                result.push({
                    type: 'text',
                    content: text.slice(lastIndex, match.index)
                });
            }

            // URL部分
            const url = match[0];
            result.push({
                type: 'url',
                content: url,
                allowed: this.isAllowedScheme(url)
            });

            lastIndex = match.index + match[0].length;
        }

        // 残りのテキスト部分
        if (lastIndex < text.length) {
            result.push({
                type: 'text',
                content: text.slice(lastIndex)
            });
        }

        return result;
    }
};

// グローバルに公開
window.UrlParser = UrlParser;
