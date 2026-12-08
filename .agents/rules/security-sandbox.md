---
trigger: glob
globs: public/sandbox.html, composables/useSecureJavaScriptExecution.ts, components/SecureJavaScriptEditor.vue, pages/playground.vue
---

## セキュア JavaScript サンドボックス規約

学習者が入力した任意の JavaScript コードを安全に実行するための多層防御隔離アーキテクチャ規約です。

### アーキテクチャ & セキュリティ原則
- **多層防御隔離**:
  1. `public/sandbox.html`: `allow-same-origin` を付与しない iframe サンドボックス（完全な opaque origin）。
  2. サンドボックス内の WebWorker: 親フレームや DOM から切り離された隔離スレッド。
  3. 通信: メインアプリ ↔ iframe ↔ WebWorker 間は `postMessage` のみ。
- **危険 API の完全遮断**:
  - `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `importScripts`, `WebAssembly` を上書き無効化。
  - `window`, `document` へのアクセス試行をブロック。
- **CSP & ネットワーク遮断**: サンドボックス内は `connect-src 'none'` により外部通信を完全遮断。
- **リソース制限**:
  - 実行タイムアウト: 5秒（超過時は Worker を即時強制終了）。
  - レート制限: 1分あたり最大10回。
  - 出力制限: 最大100行。
- **XSS 防止**: 実行ログ・戻り値の表示には `textContent` を使用し、絶対に `innerHTML` を使わない。

### 関連ドキュメント
- セキュリティ実装詳細: @DOCS/auth-security/sandbox-execution.md
- サンドボックス HTML: @public/sandbox.html
- コンポーザブル: @composables/useSecureJavaScriptExecution.ts
