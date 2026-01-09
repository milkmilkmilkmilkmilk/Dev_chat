## 要件定義書 v0.1（AIセキュリティ学習: OWASP LLM02 / ローカルWeb + Ollama）

### 1. 目的

本システムは、OWASPが定義する **LLM02: Insecure Output Handling** を学習・検証するために、LLM出力をローカルWeb UIで表示するチャットボットを提供します。システムはLLM出力を未信頼データとして扱い、検証・サニタイズ・安全な取り扱いを行わずに下流（DOM描画・リンク化・遷移）へ渡しません。([OWASP Gen AI Security Project][1])

---

### 2. スコープ

#### 2.1 含める機能

* ローカルWeb UI（ブラウザ）でのチャット表示と入力
* バックエンドAPI（localhost限定）
* Ollama（ローカルLLM）への推論リクエスト
* セキュリティ観測ログ（本文ゼロ）をSQLiteに保存

#### 2.2 含めない機能

* 公開運用（インターネット公開、LAN公開）
* RAG / Web取得 / 外部ツール実行
* 会話本文（ユーザー入力・モデル出力の全文）保存

---

### 3. 前提（あなたが確定した事項）

* システムは `127.0.0.1` にのみバインドします。
* システムは **OllamaのネイティブAPI** を使用します。
* UIは **http/httpsのみ** をリンク化し、それ以外をリンク化しません。
* UIはリンク遷移前に警告（確認）を表示し、同一タブで遷移します。
* ログは **セキュリティイベント中心** とし、本文を保存しません。
* v0は非ストリーミング表示とし、ストリーミング表示を将来拡張にします。

---

## 4. セキュリティ要件（LLM02中心）

### 4.1 出力の安全な描画（XSS等の下流事故を防止）

* システムはLLM出力を未信頼データとして扱います。
* システムはLLM出力をHTMLとして解釈しない方法で描画します（例: `textContent` 相当の手段を既定にし、`innerHTML` 相当の手段を既定にしません）。([OWASP Gen AI Security Project][1])
* システムは出力を下流へ渡す前に、表示コンテキスト（テキスト、URLなど）を混同しない実装を行います。([OWASP Gen AI Security Project][1])

### 4.2 URLの安全なリンク化（スキーム制御 + 確認）

* システムは `http` と `https` のURLだけをリンク化します。
* システムは `mailto:` を含む **http/https以外** を常にプレーン文字列として表示します（リンク化しません）。
* システムはリンククリック時に確認ダイアログを表示し、ユーザーが承認した場合のみ遷移します。
* システムは同一タブで遷移します（`target="_blank"` を使いません）。

### 4.3 localhost攻撃面の縮小（DNS Rebinding等を想定）

* システムは `Host` ヘッダを許可リストで検証し、`localhost` と `127.0.0.1` 以外を拒否します。
* システムは「最小のローカル認可」を必須にします。DNS rebindingはローカルWebアプリを狙える実例があり、対策として認証（認可）を入れる考え方が広く示されています。([The GitHub Blog][2])

---

## 5. 最小のローカル認可（あなたが確定した方式）

### 5.1 認可方式

* システムはバックエンド起動時に **ランダムな秘密トークン** を生成します。
* システムはバックエンドがトークンを **コンソールに表示** します。
* ユーザーはUIにトークンを **手動で貼り付け** ます（手動貼り付け方式）。
* システムはAPIリクエストごとにトークン提示を要求し、欠落または不一致の場合に拒否します（401/403）。
* システムはトークンを **URLクエリに入れません**（URLに識別子を載せる設計は漏洩経路を増やしやすいので避けます）。([OWASP Cheat Sheet Series][3])

### 5.2 トークンの寿命

* システムは **起動ごとに新規発行** します（揮発）。
* システムはトークンをディスクへ永続化しません。
* システムはトークンをログへ保存しません。([OWASP Cheat Sheet Series][3])

### 5.3 トークンの保持場所

* UIはトークンをメモリ上にのみ保持します。
* UIはトークンをLocalStorage/IndexedDBなど永続ストレージへ保存しません（要件）。

---

## 6. ログ要件（SQLite / 本文ゼロ）

### 6.1 方針

* システムはセキュリティ観測のためにイベントを記録します。
* システムは機微情報をログへ残しません。セッション識別子等の扱いは慎重に行います。([OWASP Cheat Sheet Series][3])

### 6.2 収集するログ（例）

* `event_time`
* `request_id`
* `event_type`（例: `AUTH_FAILED`, `HOST_REJECTED`, `LINK_DETECTED_HTTP`, `LINK_BLOCKED_NON_HTTP`, `NAV_CONFIRM_SHOWN`, `NAV_ALLOWED`, `RENDER_MODE_CHANGED`）
* `severity`
* `reason_code`（例: `NON_HTTP_SCHEME`, `MISSING_TOKEN`, `INVALID_HOST`）
* `metrics`（レイテンシ、応答文字数など数値のみ）
* `render_mode`（A/B/C/D）

### 6.3 収集しないログ

* ユーザー入力本文、LLM出力本文
* トークンそのもの
* URL全文（必要ならホスト名等へ丸めます）

---

## 7. UI要件（表示モード）

システムは学習のために表示モードを切り替えられるようにします。

* モードA: プレーンテキスト表示（既定の安全基準）
* モードB: URLのみ安全にリンク化（http/httpsのみ、確認後に同一タブ遷移）
* モードC: Markdown表示（HTML無効 + サニタイズ済みのみ）※将来拡張
* モードD: リッチ表示 ※将来拡張

LLM02は「出力を下流へ渡す前の検証不足」が原因なので、モード差分がそのまま検証対象になります。([OWASP Gen AI Security Project][1])

---

## 8. 受け入れ基準（抜粋）

* システムはLLM出力にHTML断片が含まれても、ブラウザがスクリプトとして実行しません。([OWASP Gen AI Security Project][1])
* システムは `http/https` 以外をリンク化しません。
* システムはリンク遷移前に確認を表示し、同一タブで遷移します。
* システムは認可トークンがないAPIリクエストを拒否し、`AUTH_FAILED` をSQLiteへ記録します。([OWASP Cheat Sheet Series][3])
* システムは `Host` が許可リスト外のリクエストを拒否し、`HOST_REJECTED` をSQLiteへ記録します。([The GitHub Blog][2])

---

## 9. 未確定事項（v0の実装方式に依存するため仕様として保留）

* あなたがバックエンドでトークンをどのヘッダ名で受け取るか（例: `Authorization: Bearer ...` / `X-Local-Auth: ...`）
* あなたがUIで確認ダイアログをどのUI部品で実装するか（ネイティブconfirmか、カスタムモーダルか）
* あなたがモード切替の操作位置（設定ボタン/ホットキー等）をどこに置くか

ここまでで、v0の要件は十分に揃いました。追加で仕様を増やすなら、次に決めるべきは「モードC（Markdown）で使うサニタイズ方針」と「CSPをどの程度厳しくするか」です（どちらもLLM02に直結します）。([OWASP Gen AI Security Project][1])

[1]: https://genai.owasp.org/llmrisk2023-24/llm02-insecure-output-handling/?utm_source=chatgpt.com "OWASP LLM02: Insecure Output Handling"
[2]: https://github.blog/security/application-security/dns-rebinding-attacks-explained-the-lookup-is-coming-from-inside-the-house/?utm_source=chatgpt.com "DNS rebinding attacks explained: The lookup is coming ..."
[3]: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html?utm_source=chatgpt.com "Session Management - OWASP Cheat Sheet Series"
