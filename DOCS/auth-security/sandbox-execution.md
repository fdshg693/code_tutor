# 🔒 セキュア JavaScript 実行環境 (Sandbox) 実装ガイド

本ドキュメントでは、ユーザーが入力した任意の JavaScript コードをブラウザ上で安全に実行するための多層防御サンドボックス構造について説明します。

---

## 1. 隔離アーキテクチャ

任意の JavaScript コードを実行する際、親フレームの DOM、Cookie、LocalStorage、およびネットワークへの不正アクセスを防止するため、**iframe サンドボックス + WebWorker** の多段防御を採用しています。

```mermaid
graph TD
    Parent["メインアプリケーション (Nuxt / Vue)"]
    SandboxIframe["iframe サンドボックス (public/sandbox.html)<br/>• sandbox (no allow-same-origin)<br/>• CSP: connect-src 'none'"]
    Worker["WebWorker 実行環境<br/>• 危険API (fetch, XHR, document, window等) を無効化<br/>• 5秒自動タイムアウト"]
    UserCode["ユーザー入力コード (隔離実行)"]

    Parent -->|postMessage (コード送信)| SandboxIframe
    SandboxIframe -->|postMessage| Worker
    Worker -->|eval (無害化空間内)| UserCode
    UserCode -->|console.log等| Worker
    Worker -->|postMessage (実行結果)| SandboxIframe
    SandboxIframe -->|postMessage (結果転送)| Parent
```

---

## 2. 多層防御セキュリティ対策

### 2.1 実行環境の強隔離
- **iframe sandbox**: `allow-same-origin` を付与せず、オペークオリジン（`null` オリジン）として動作。親ウィンドウの DOM や Storage へのアクセスがブラウザネイティブにブロックされます。
- **WebWorker**: 実際のコード実行は WebWorker 内で行われ、UIスレッドと完全に分離されます。
- **postMessage 通信**: 親子間のデータ受け渡しは `postMessage` によるシリアライズ通信のみに限定されます。

### 2.2 CSP（Content Security Policy）の二重防御
- **メインアプリ**: 開発時は利便性を考慮、本番時は厳格な CSP ヘッダーを配信。
- **サンドボックス (`public/sandbox.html`)**:
  - `default-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:`
  - **ネットワーク完全遮断**: `connect-src 'none'` により、外部サーバーへの通信（情報漏洩・外部スクリプト取得）をブラウザレベルで禁止。

### 2.3 Permissions-Policy の最小権限化
サンドボックス環境では以下のブラウザ機能・APIをすべて無効化しています：
- `geolocation=(), microphone=(), camera=(), clipboard-read=(), clipboard-write=(), usb=(), serial=(), payment=()`

### 2.4 危険グローバル API の無効化・上書き
WebWorker 起動時に、以下のような外部通信・非推奨 API を事前に undefined または例外を投げる関数に上書きします：

| 対象 API | ブロック時の挙動 |
| :--- | :--- |
| `fetch` | `"fetch is not a function"` |
| `XMLHttpRequest` | `"XMLHttpRequest is not a constructor"` |
| `WebSocket`, `EventSource` | `undefined` |
| `importScripts` | `undefined` |
| `WebAssembly` | `undefined` |
| `document`, `window` | オブジェクトへのアクセス遮断 |

### 2.5 リソース消費・DoS 対策
- **実行タイムアウト**: 5秒以内に処理が完了しない場合、WebWorker を強制 `terminate()` します。
- **レート制限**: 1分間あたりの最大実行回数を制限（過度な連続実行を防止）。
- **出力行数制限**: `console.log` 等の出力行数を最大100行に制限し、メモリ枯渇を防止。
- **排他制御**: 1度に実行できるコードは1件のみとし、並行多重実行を防止。

### 2.6 XSS・XS-Leaks 防止
- **安全なテキスト描画**: 実行結果やログの表示には `textContent`（Vue の `v-text` / Mustache `{{ }}`）を使用し、`innerHTML` は使用しません。
- **安全なシリアライゼーション**: 戻り値やオブジェクトは安全に `JSON.stringify` で文字列化して通信します。

---

## 3. ファイル構成

| ファイル | 役割 |
| :--- | :--- |
| **`public/sandbox.html`** | オペークオリジンで動作する iframe 実行シェル |
| **`composables/useSecureJavaScriptExecution.ts`** | サンドボックス iframe の生成・通信・タイムアウト監視を行うコンポーザブル |
| **`components/SecureJavaScriptEditor.vue`** | セキュア実行エンジンを組み込んだコードエディタコンポーネント |
| **`pages/playground.vue`** | サンドボックス実行を利用したコード学習・実験ページ |

---

## 4. 関連ドキュメント

- [システムアーキテクチャ概要](../architecture/overview.md)
- [ユーザー認証・認可仕様](./authentication.md)
- [ルール: セキュリティ・サンドボックス規約](../../.agents/rules/security-sandbox.md)
