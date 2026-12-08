# ⚡ セキュア JavaScript プレイグラウンド (`DOCS/features/js-playground.md`)

本ドキュメントでは、CodeTutor の **「セキュア JavaScript プレイグラウンド」** 機能について説明します。

---

## 📌 対象ページ・ルート

| 画面名 | URL パス | 概要 |
| :--- | :--- | :--- |
| **JavaScript プレイグラウンド** | `/playground` | 隔離サンドボックス環境での安全な JS コード編集・即時実行画面 |

---

## 🚀 主要機能詳細

### 1. 安全なブラウザ内 JavaScript 実行環境

Web 開発やアルゴリズム学習の基礎となる JavaScript を、ブラウザ上で自由に記述・実行できるエディタ環境です。

- **コードエディタ**:
  - シンタックスハイライト、行番号表示、自動インデント。
  - 初期サンプルコードとして、変数・配列操作・オブジェクト・ループ・数値集計（`reduce`）などが用意されており、すぐに試すことが可能。
- **リアルタイム コンソール出力 (`console.log`)**:
  - `console.log()`、`console.info()`、`console.warn()`、`console.error()` の出力内容をリアルタイムにキャプチャし、画面下部の実行結果パネルに分かりやすくフォーマット表示。
  - オブジェクトや配列の展開表示にも対応。

---

### 2. 多層防御セキュリティサンドボックス

任意のユーザー入力 JavaScript を安全に実行するため、強固な隔離アーキテクチャを採用しています。

#### ① 隔離アーキテクチャ
- **多層防御モデル**: 親フレームから独立した `sandbox.html`（`iframe` + `WebWorker`）経由でコードを実行。
- **CSP (Content-Security-Policy)**:
  - 外部リソース読み込み（`script-src 'self'`）、危険な `eval` や通信を遮断。
- **Permissions-Policy**:
  - カメラ、マイク、位置情報、支払請求 API 等のブラウザ権限を完全に無効化。

#### ② 実行制御とリソース制限
- **タイムアウト保護**: 無限ループによるブラウザフリーズを防ぐため、**最大実行時間 5秒** で自動強制終了。
- **レート制限**: スパム実行や負荷を防止するため、**1分間あたり最大10回** の実行制限。

#### ③ 許可操作 vs 遮断操作

| サポートされる安全な操作 (✓) | ブロックされる危険な操作 (✕) |
| :--- | :--- |
| ・変数宣言 (`let`, `const`)<br>・配列・オブジェクト操作 (`map`, `filter`, `reduce`)<br>・数値計算・Math 関数<br>・文字列操作・正規表現<br>・制御構文 (`if`, `for`, `while`, `switch`)<br>・`console.log()` 出力 | ・ネットワーク通信 (`fetch`, `XMLHttpRequest`, `WebSocket`)<br>・DOM 操作 (`document.body`, `window.document`)<br>・Cookie / Storage アクセス (`localStorage`, `document.cookie`)<br>・ブラウザ制御 (`window.location`, `window.open`) |

---

## 🔗 関連ドキュメント・技術仕様

- [セキュア JS サンドボックス詳細設計 (`../auth-security/sandbox-execution.md`)](../auth-security/sandbox-execution.md)
  - `sandbox.html`、WebWorker、CSP、XSS 防御の詳細
