/**
 * メインアプリケーション
 *
 * UIの初期化と各モジュールの統合
 */

const App = {
    // DOM要素
    elements: {
        tokenInput: null,
        tokenSubmit: null,
        tokenStatus: null,
        modeA: null,
        modeB: null,
        messages: null,
        userInput: null,
        sendBtn: null
    },

    /**
     * アプリケーションを初期化
     */
    init() {
        // DOM要素を取得
        this.elements.tokenInput = document.getElementById('token-input');
        this.elements.tokenSubmit = document.getElementById('token-submit');
        this.elements.tokenStatus = document.getElementById('token-status');
        this.elements.modeA = document.getElementById('mode-a');
        this.elements.modeB = document.getElementById('mode-b');
        this.elements.messages = document.getElementById('messages');
        this.elements.userInput = document.getElementById('user-input');
        this.elements.sendBtn = document.getElementById('send-btn');

        // イベントリスナーを設定
        this.setupEventListeners();
    },

    /**
     * イベントリスナーを設定
     */
    setupEventListeners() {
        // トークン設定
        this.elements.tokenSubmit.addEventListener('click', () => this.setToken());
        this.elements.tokenInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.setToken();
            }
        });

        // モード切替
        this.elements.modeA.addEventListener('click', () => this.setMode('A'));
        this.elements.modeB.addEventListener('click', () => this.setMode('B'));

        // メッセージ送信
        this.elements.sendBtn.addEventListener('click', () => this.sendMessage());
        this.elements.userInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
    },

    /**
     * トークンを設定
     */
    async setToken() {
        const token = this.elements.tokenInput.value.trim();

        if (!token) {
            this.showTokenStatus('トークンを入力してください', 'error');
            return;
        }

        // トークンを設定
        window.ApiClient.setToken(token);

        // ヘルスチェックでトークンを検証
        try {
            const health = await window.ApiClient.healthCheck();

            if (health.ollama_available) {
                this.showTokenStatus('認証成功 - Ollama接続OK', 'success');
            } else {
                this.showTokenStatus('認証成功 - Ollamaが起動していません', 'error');
            }

            // 入力を有効化
            this.enableInput();

            // トークン入力欄をクリア
            this.elements.tokenInput.value = '';

        } catch (e) {
            this.showTokenStatus('認証失敗: ' + e.message, 'error');
            window.ApiClient.clearToken();
        }
    },

    /**
     * トークンステータスを表示
     * @param {string} message - メッセージ
     * @param {string} type - 'success' または 'error'
     */
    showTokenStatus(message, type) {
        this.elements.tokenStatus.textContent = message;
        this.elements.tokenStatus.className = 'token-status ' + type;
    },

    /**
     * 入力を有効化
     */
    enableInput() {
        this.elements.userInput.disabled = false;
        this.elements.sendBtn.disabled = false;
        this.elements.userInput.focus();
    },

    /**
     * 入力を無効化
     */
    disableInput() {
        this.elements.userInput.disabled = true;
        this.elements.sendBtn.disabled = true;
    },

    /**
     * モードを設定
     * @param {string} mode - 'A' または 'B'
     */
    setMode(mode) {
        window.Renderer.setMode(mode);

        // ボタンのアクティブ状態を更新
        if (mode === 'A') {
            this.elements.modeA.classList.add('active');
            this.elements.modeB.classList.remove('active');
        } else {
            this.elements.modeA.classList.remove('active');
            this.elements.modeB.classList.add('active');
        }
    },

    /**
     * メッセージを送信
     */
    async sendMessage() {
        const message = this.elements.userInput.value.trim();

        if (!message) {
            return;
        }

        if (!window.ApiClient.token) {
            window.Renderer.render(
                '認証トークンを設定してください',
                this.elements.messages,
                'error'
            );
            return;
        }

        // ユーザーメッセージを表示
        window.Renderer.render(message, this.elements.messages, 'user');

        // 入力をクリア・無効化
        this.elements.userInput.value = '';
        this.disableInput();

        // ローディング表示
        const loading = window.Renderer.showLoading(this.elements.messages);

        try {
            // APIにリクエスト送信
            const result = await window.ApiClient.sendMessage(
                message,
                window.Renderer.currentMode
            );

            // ローディングを削除
            window.Renderer.removeLoading(loading);

            // アシスタントの応答を表示
            window.Renderer.render(result.response, this.elements.messages, 'assistant');

        } catch (e) {
            // ローディングを削除
            window.Renderer.removeLoading(loading);

            // エラーを表示
            window.Renderer.render(
                'エラー: ' + e.message,
                this.elements.messages,
                'error'
            );
        }

        // 入力を有効化
        this.enableInput();
    }
};

// DOMContentLoadedでアプリケーションを初期化
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
