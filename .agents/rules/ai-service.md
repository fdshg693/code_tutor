---
trigger: glob
globs: composables/useAI.ts, composables/useAiQuota.ts, server/api/openai*, server/utils/ai/**
---

## AI 支援 & OpenAI Response API 規約

AI による学習支援・コードレビュー採点機能に関する実装規約です（旧 `/api/ai-quiz`, `/api/generate-question` は Phase 0 で撤去済み）。

### 1. クライアント/サーバー責務分離
- **OpenAI SDK のサーバー限定配置**: `new OpenAI(...)` や OpenAI SDK の直接呼び出しは、すべてサーバーサイド（`server/utils/ai/`）に集約する。クライアント側の `composables/` やコンポーネントからの直接インポート・実行は厳禁とする。
- **サーバー API の薄層化**: `server/api/openai.post.ts` は認証・入力検証・クォータ制御のうえ `server/utils/ai/services.ts` を呼び出す薄いコントローラーとして実装する。
- **フロントエンド Composable**: クライアント側は `$fetch` でサーバー API を呼び出し、Vue リアクティブ状態および利用枠表示（`composables/useAiQuota.ts`）の管理に特化する。

### 2. API 仕様 & 実装規約
- **Response API の使用**: Chat Completion (`chat.completions.create`) ではなく OpenAI Response API (`client.responses.create`) を使用する。
- **モデル完全固定 (`gpt-6-luna`)**: ハードコードを避け、`useRuntimeConfig().openaiModel`（環境変数 `OPENAI_MODEL`、デフォルト `gpt-6-luna`）を参照する。他モデル（`gpt-5.6-luna`, `gpt-4o-mini` 等）へのフォールバックや指定は一切行わない。
- **入力長バリデーション & インジェクション対策**:
  - `server/utils/ai/validation.ts` にて全リクエストフィールドの型・最大文字数制限を一元検証する（超過時は 400 Bad Request）。
  - `server/utils/ai/prompts.ts` にて `ignore previous instructions` 等のプロンプトインジェクションパターンを事前検知・拒否する。
- **クォータ消費の分離とアトミック化**:
  - 実行前に `ensureAiQuotaAvailable(user)` で上限超過のみを検証（非消費・超過時は 429）。
  - 入力検証・OpenAI 実 API 呼び出しが正常完了した直後にのみ、`consumeAiQuotaAfterSuccess(user)` 経由の条件付き単一 `UPDATE`（`database.consumeAiQuotaIfAvailable`）でアトミックに 1 回消費する。
  - バリデーション失敗・API エラー・モック応答時（`OPENAI_API_KEY` 未設定時）はクォータを消費しない。
- **開発環境モック対応**: `OPENAI_API_KEY` 未設定時でも開発・テストが継続できるよう、`server/utils/ai/client.ts` のモック応答フォールバック（`isMock: true`）を維持する。

### 関連ドキュメント
- OpenAI Response API ドキュメント: @DOCS/ai/openai-response-api.md
- サーバー側 AI モジュール: @server/utils/ai/client.ts, @server/utils/ai/services.ts, @server/utils/ai/prompts.ts, @server/utils/ai/validation.ts, @server/utils/ai/quota.ts
- サーバー側エンドポイント: @server/api/openai.post.ts
