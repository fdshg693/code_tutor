---
trigger: glob
globs: composables/useAI.ts, composables/useAiQuota.ts, composables/useReviewEvaluation.ts, server/api/openai*, server/api/review/**, server/utils/ai/**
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
- **開発環境モック対応**: `OPENAI_API_KEY` 未設定時でも開発・テストが継続できるよう、`server/utils/ai/client.ts` のモック応答フォールバック（`usedMock: true`）を維持する。

### 3. コードレビュー構造化採点 API (`POST /api/review/evaluate`)
- **認証必須**: `defineAuthEventHandler` を使用し、認証済みユーザーのみ採点を実行可能とする。
- **ケース・非公開ルーブリックのサーバー専用参照**: `server/utils/review-cases/server-loader.ts`（Nitro `serverAssets` + `useStorage('assets:review-cases')`）経由で読み込み、`rubric.md` の原文をレスポンスへ直接露出しない。
- **構造化出力 & 二重検証**: `callOpenAIStructuredWithMeta` で Response API の `text.format`（`json_schema`, `strict: true`）を強制し、さらにサーバー側 `zod` スキーマ（`reviewEvaluationResultSchema`）でパース＋`score` の `0..100` クランプ・`passed = score >= 70` の再計算を行う。パース失敗時はエラーとしクォータを消費しない。
- **レビュー用インジェクション対策**: `detectReviewPromptInjection` で明白な指示上書き・プロンプト開示要求のみを 400 拒否しつつ、正当なセキュリティレビュー表現（例: `act as admin`）を誤検知しない。また `<user_review_comment>` デリミタでユーザー入力を隔離する。
- **サーバー側 DB 自動連携**: 合格（`score >= 70`）時は `database.saveProgress(user.id, numericId, category, subgenre, difficultyLevel)` と `database.resolveMistake(user.id, numericId)` を実行し、不合格（`score < 70`）時は `database.recordMistake(user.id, numericId, category, primaryWeaknessTag, difficultyLevel)` をサーバー側で直接実行する。フロント側 `composables/useReviewEvaluation.ts` は採点後に `useAiQuota`・`useUserProgress`・`useUserMistakes` を再同期する。

### 関連ドキュメント
- OpenAI Response API ドキュメント: @DOCS/ai/openai-response-api.md
- サーバー側 AI モジュール: @server/utils/ai/client.ts, @server/utils/ai/services.ts, @server/utils/ai/review-evaluator.ts, @server/utils/ai/prompts.ts, @server/utils/ai/validation.ts, @server/utils/ai/quota.ts
- サーバー側エンドポイント: @server/api/openai.post.ts, @server/api/review/evaluate.post.ts
