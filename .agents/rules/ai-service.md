---
trigger: glob
globs: composables/useAI.ts, composables/ai/**, server/api/openai*, server/api/ai-quiz*, server/api/generate-question*, server/utils/ai/**
---

## AI 支援 & OpenAI Response API 規約

AI による SQL 学習支援・解説生成・クイズ生成機能に関する実装規約です。

### 1. クライアント/サーバー責務分離
- **OpenAI SDK のサーバー限定配置**: `new OpenAI(...)` や OpenAI SDK の直接呼び出しは、すべてサーバーサイド（`server/utils/ai/`）に集約する。クライアント側の `composables/` やコンポーネントからの直接インポート・実行は厳禁とする。
- **サーバー API の薄層化**: `/server/api/openai.post.ts`, `/server/api/ai-quiz.post.ts`, `/server/api/generate-question.post.ts` は `server/utils/ai/services.ts` を呼び出す薄いエンドポイントコントローラーとして実装する。
- **フロントエンド Composable の純化**: クライアント側の `useAI`, `useSqlQuizAssistant`, `useSqlAnalysisAssistant`, `useSqlQuestionGenerator` は `$fetch` でサーバー API を呼び出し、Vue リアクティブ状態（`isAiLoading`, `aiErrorDisplay`, `aiAnswer` 等）の管理に特化する。

### 2. API 仕様 & 実装規約
- **Response API の使用**: Chat Completion (`chat.completions.create`) ではなく、構造化応答に特化した OpenAI Response API (`client.responses.create`) を利用する（`server/utils/ai/client.ts` 内で Chat Completions への自動フォールバックを内蔵）。
  ```typescript
  const response = await client.responses.create({
    model: config.openaiModel || 'gpt-5.6-luna',
    instructions: systemPrompt, // システムの役割・制約定義
    input: userPrompt,          // ユーザー入力・対象クエリ
    max_output_tokens: 2000
  });
  const result = response.output_text;
  ```
- **モデル指定**: ハードコードを避け、`useRuntimeConfig().openaiModel`（環境変数 `OPENAI_MODEL`、デフォルト `gpt-5.6-luna`）を参照する。
- **入力検証 & インジェクション対策**:
  - `server/utils/ai/prompts.ts` にて一元管理。
  - ユーザー入力の文字数制限（原則200文字以内）。
  - `ignore previous instructions` 等のプロンプトインジェクションパターンを事前検証で拒否。
- **開発環境モック対応**: `OPENAI_API_KEY` 未設定時でも開発・テストが継続できるよう、`server/utils/ai/client.ts` のモック応答フォールバックを維持する。

### 関連ドキュメント
- OpenAI Response API ドキュメント: @DOCS/ai/openai-response-api.md
- サーバー側 AI モジュール: @server/utils/ai/client.ts, @server/utils/ai/services.ts, @server/utils/ai/prompts.ts
- サーバー側エンドポイント: @server/api/openai.post.ts, @server/api/ai-quiz.post.ts, @server/api/generate-question.post.ts
- フロントエンド AI コンポーザブル: @composables/useAI.ts, @composables/ai/use-sql-quiz-assistant.ts

