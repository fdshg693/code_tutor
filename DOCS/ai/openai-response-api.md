# 🤖 OpenAI Response API 設計・利用ガイド

本ドキュメントでは、本アプリケーションにおける OpenAI Response API を用いた AI 支援機能の設計、モデル固定方針、入力長バリデーション、プロンプトインジェクション対策、アトミックなクォータ消費、およびモック運用について説明します。

---

## 1. 概要と特徴

本プロジェクトでは、従来の対話形式（Chat Completion API）ではなく、構造化された単一タスクに最適化された **OpenAI Response API** (`client.responses.create`) を使用しています。使用モデルは **`gpt-6-luna` 固定** とし、他モデルへのフォールバックは一切行いません。

```mermaid
sequenceDiagram
    autonumber
    actor User as ユーザー
    participant UI as フロントエンド (Vue)
    participant Composable as useAI (composables/useAI.ts)
    participant ServerAPI as Nitro API (/api/openai)
    participant DB as Database (SQLite / Turso)
    participant OpenAI as OpenAI API (gpt-6-luna)

    User->>UI: AI へ質問・フィードバック依頼
    UI->>Composable: POST /api/openai
    Composable->>ServerAPI: リクエスト送信 (認証 Cookie 付き)
    ServerAPI->>ServerAPI: requireAuthUser & 入力長・型バリデーション (validation.ts)
    ServerAPI->>ServerAPI: 事前クォータ上限チェック (ensureAiQuotaAvailable / 非消費)
    ServerAPI->>ServerAPI: プロンプトインジェクション検知 (prompts.ts)
    alt APIキー未設定 (開発/テスト)
        ServerAPI-->>Composable: モック応答 (isMock: true / クォータ非消費)
    else APIキー設定済み
        ServerAPI->>OpenAI: client.responses.create({ model: 'gpt-6-luna', instructions, input, max_output_tokens })
        OpenAI-->>ServerAPI: 構造化レスポンス (output_text)
        ServerAPI->>DB: 条件付き単一 UPDATE でアトミックに 1 回消費 (consumeAiQuotaIfAvailable)
        ServerAPI-->>Composable: 200 OK { result: output_text }
    end
    Composable-->>UI: AI 応答を表示
```

### Response API と Chat Completion API の主な違い

| 項目 | Response API (`client.responses.create`) | Chat Completion API (`client.chat.completions.create`) |
| :--- | :--- | :--- |
| **役割定義** | `instructions`（独立パラメータ） | `messages: [{ role: 'system', ... }]` |
| **ユーザー入力** | `input`（構造化入力） | `messages: [{ role: 'user', ... }]` |
| **出力制限** | `max_output_tokens` | `max_tokens` |
| **用途適性** | コードレビュー採点・構造化解説・単一タスクの高速処理 | 複数ターンの会話履歴維持 |

---

## 2. 実装方針（Phase 0 改修済み）

### 2.1 モデル正規化 (`server/utils/ai/client.ts`)
- `runtimeConfig.openaiModel`（環境変数 `OPENAI_MODEL`）のデフォルトは **`gpt-6-luna`**。
- モデル解決・実行は `gpt-6-luna` に統一しており、`gpt-5.6-luna` や `gpt-4o-mini` など他モデルへのフォールバックや切替は行わない。
- `OPENAI_API_KEY` 未設定時はモック応答（`isMock: true`）を返却し、ローカル開発・CI テストを継続可能にする。

### 2.2 入力長バリデーション (`server/utils/ai/validation.ts`)
- サーバー側で全入力フィールドの型・最大文字数を検証し、上限超過・不正入力は OpenAI API 呼び出し前に `400 Bad Request` で拒否する。
- プロンプトインジェクション（`ignore previous instructions` 等）の事前検知は `server/utils/ai/prompts.ts` にて一元管理する。

### 2.3 事前上限チェック＋API 成功後のアトミックなクォータ消費 (`server/utils/ai/quota.ts`)
- **事前チェック（非消費）**: `ensureAiQuotaAvailable(user)` で上限到達のみ判定し、超過時は `429 Too Many Requests` を返却。
- **成功後アトミック消費**: OpenAI 実 API 呼び出しが正常完了した直後にのみ、`consumeAiQuotaAfterSuccess(user)` → `database.consumeAiQuotaIfAvailable(...)`（条件付き単一 `UPDATE`）で 1 回分をアトミック消費する。
- **誤消費の防止**: バリデーション失敗・プロンプト拒否・OpenAI API エラー・モック応答時（`isMock: true`）はクォータを消費しない。

---

## 3. 関連ドキュメント

- [システムアーキテクチャ概要](../architecture/overview.md)
- [ピボット方針・技術要件](../pivot/product-and-architecture.md)
- [ルール: AIサービス連携規約](../../.agents/rules/ai-service.md)
