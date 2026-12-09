---
type: Plan Step
status: implementing-done
---

# Step 2: AI 構造化採点 API と学習データ（`progress`/`mistakes`）連携

> [00-overview.md](00-overview.md) の Step 2。Step 1 で構築したサーバー専用ローダー（Nitro `serverAssets`）を利用し、OpenAI Response API による厳密な構造化採点と既存学習データ基盤への連携を実装する。

## やること

OpenAI Response API（`gpt-6-luna` 固定）の JSON Schema 構造化出力＋サーバー側 `zod` 検証を用いたコードレビュー採点エンドポイント `POST /api/review/evaluate` を実装する。認証・入力文字数上限（2,000文字）・プロンプトインジェクション対策・事前上限チェック＋実 API 正常完了後のアトミッククォータ消費・`OPENAI_API_KEY` 未設定時のモック応答（クォータ非消費）を徹底し、採点結果（`score >= 70` で合格）に応じて既存の `user_progress` / `user_mistakes` DB テーブルへ直接反映する。

## 読むべきファイル・実行推奨Grep

**既存の AI クライアント・クォータ・バリデーション規約を確認するため（優先度: 高）**

- 読む: `.agents/rules/ai-service.md` — `gpt-6-luna` 固定、Response API 使用、入力長制限、成功後アトミッククォータ消費、モック非消費の必須規約
- 読む: `server/utils/ai/client.ts` — `callOpenAIWithMeta` と `callOpenAIJson` の現行実装（`usedMock` 返却と Response API `text.format` 対応の設計確認）
- 読む: `server/utils/ai/quota.ts` — `assertAiQuotaAvailable` と `consumeAiQuotaAfterSuccess` のシグネチャとエラー形式（429）
- 読む: `server/utils/ai/validation.ts` — `AI_INPUT_LIMITS`（`USER_PROMPT_MAX_LENGTH: 2000`）と `validateOptionalStringField`
- 読む: `server/utils/ai/prompts.ts` — 既存の `INJECTION_PATTERNS` の内容（レビュー文での誤検知リスク確認）
- 読む: `server/api/openai.post.ts` — 認証→バリデーション→事前上限チェック→AI 実行→成功時アトミック消費の標準フロー

**既存の DB 進捗・誤答連携と認証ガードを確認するため（優先度: 高）**

- 読む: `server/utils/auth/handler.ts` — `defineAuthEventHandler` の使い方
- 読む: `server/utils/db/interfaces.ts` — `saveProgress`, `recordMistake`, `resolveMistake` のメソッドシグネチャ
- 読む: `composables/useAiQuota.ts` — フロント側でのクォータ状態更新の仕組み

**既存 AI テストのモック構成を確認するため（優先度: 中）**

- 読む: `test/unit/server/ai-client.test.ts` / `test/unit/server/api/openai-api.test.ts` — OpenAI SDK・DB・認証ガードのモック規約
- Grep: `DEFAULT_OPENAI_MODEL|gpt-6-luna` — モデル ID の参照経路が一貫しているか確認

## 触るファイル

### 新規

- `server/utils/ai/review-evaluator.ts` — `server/utils/review-cases/server-loader.ts` から取得したケース情報（`meta`, `commits`, `diffs`）とサーバー専用 `rubric.md` を組み立てて OpenAI 構造化採点を実行し、`score` / `passed` / `summary` / `matchedIssues` / `missedIssues` / `weaknessTags` を `zod` 検証済みで返すサービス（API キー未設定時の決定論的モック採点ロジック含む）
- `server/api/review/evaluate.post.ts` — `POST /api/review/evaluate` ハンドラー（`defineAuthEventHandler` による認証、入力検証、ケース存在確認、事前クォータ確認、構造化採点実行、実 API 成功時のみアトミック消費、合否に応じた `progress` / `mistakes` DB 保存）
- `composables/useReviewEvaluation.ts` — フロントエンドから `POST /api/review/evaluate` を呼び出し、採点結果・ローディング・エラー・クォータ残数（`useAiQuota`）・進捗/誤答再同期（`useUserProgress` / `useUserMistakes`）を統合管理する Composable
- `test/unit/server/review-evaluate-api.test.ts` — 認証必須、入力長超過（>2,000文字）や空文字/短すぎる入力の 400 拒否、存在しない `caseId` の 404、インジェクション拒否（かつ正当なレビュー記述が誤検知されないこと）、429 クォータ上限、実 API 成功時のみクォータ 1 消費、モック応答時は非消費、合格（`>=70`）で `saveProgress`＋`resolveMistake`・不合格（`<70`）で `recordMistake` が呼ばれることの単体テスト

### 変更

- `server/utils/ai/types.ts` — 構造化採点レスポンス型（`ReviewEvaluationResult`, `ReviewIssueFeedback` 等）および `CallOpenAIStructuredOptions` / `CallOpenAIStructuredResult` を追加
- `server/utils/ai/client.ts` — OpenAI Response API の `text.format`（`json_schema`, `strict: true`）に対応し `{ data: T, usedMock: boolean }` を返す `callOpenAIStructuredWithMeta` を追加（モデルは `gpt-6-luna` 固定、他モデルへのフォールバックは一切行わない）
- `server/utils/ai/validation.ts` — `validateReviewEvaluateRequestBody`（`caseId` 形式チェック、`reviewComment` の必須・最小文字数・最大 2,000文字チェック）を追加
- `server/utils/ai/prompts.ts` — コードレビュー採点用のインジェクション検知ヘルパー・システムプロンプト・ユーザープロンプトビルダーを追加（ユーザー入力を明確なデリミタで隔離し、指示上書き無効化を明記）
- `test/unit/server/ai-client.test.ts` — `callOpenAIStructuredWithMeta` の Response API `text.format` 呼び出し・`zod` 検証失敗エラー・モック応答時の `usedMock: true` に関する単体テストを追加
- `.agents/rules/ai-service.md` — `globs` へ `server/api/review/**`, `composables/useReviewEvaluation.ts` を追記し、構造化採点 API（`POST /api/review/evaluate`）の仕様・JSON Schema + `zod` 検証・合格判定基準（`score >= 70`）と DB 連携規約を追記

## 決定事項・注意点／落とし穴

| 決定・注意点 | 理由 |
| --- | --- |
| `POST /api/review/evaluate` は `defineAuthEventHandler` で認証済みユーザー限定とする | 未ログイン開放によるボット連打・OpenAI 原価超過を防ぎ、既存のユーザー単位クォータ（`quota.ts`）と DB 進捗管理を安全に機能させるため |
| サーバー側からのケース・ルーブリック読み込みは必ず `server/utils/review-cases/server-loader.ts`（Nitro `useStorage`）経由で行う | `utils/review-cases/loader.ts`（Vite `import.meta.glob`）をサーバーから import すると Nitro 本番ビルドで実行時エラーになるため |
| ユーザーコメントの入力長は「トリム後 10文字以上・2,000文字以内」とし、インジェクション対策は「明白な指示上書きパターン検知＋デリミタ隔離＋システムプロンプト防御」で行う | 既存 `INJECTION_PATTERNS` の `/act\s+as/i` や `/system\s*:/i` をそのまま流用すると「攻撃者が管理者として振る舞える（act as admin）」等の正当なレビュー記述を誤検知して 400 拒否してしまうため、レビュー用の安全なパターンセットへ分離する |
| レスポンスには `rubric.md` の原文をそのまま返さず、構造化採点結果（`score`, `passed`, `summary`, `matchedIssues`, `missedIssues`, `weaknessTags`）と `quota` 情報のみ返す | 採点基準の原文露出を防ぎつつ、学習に必要な「指摘できた点」「見逃した点と解説」「弱点タグ」を構造化して提供するため |
| OpenAI Response API の `text.format`（`json_schema`）で出力構造を強制し、さらにサーバー側で `zod` パース＋`score` の 0〜100 クランプ・`passed = score >= 70` のサーバー側再計算を行う | LLM がまれにスキーマ外の値や `score` と `passed` の矛盾を返しても、サーバー側で厳密に整合を保証するため。パース失敗時はエラー扱いとしクォータを消費しない |
| 合格時（`score >= 70`）は `database.saveProgress(user.id, numericId, category, subgenre, difficultyLevel)` と `database.resolveMistake(user.id, numericId)` を実行し、不合格時（`score < 70`）は `database.recordMistake(user.id, numericId, category, primaryWeaknessTag, difficultyLevel)` を実行する | 採点結果の改ざん防止と、既存 `user_progress` / `user_mistakes` スキーマへの透過連携を両立するため。`subgenre` には代表的な `weaknessTags`（最大 2件のカンマ区切り等）を格納しプロフィール画面での弱点視認性を高める |
| `OPENAI_API_KEY` 未設定時のモック採点は、`rubric.md` やユーザーコメント内のキーワード一致度から簡易スコアを返す決定論的ロジックとし、`usedMock: true`（クォータ非消費）とする | ローカル開発・Playwright E2E テストで API キーなしでも「合格フロー（`>=70`）」と「不合格フロー（`<70`）」の両方を安定検証できるようにするため |
| クォータ消費は「実 API 正常完了・`zod` 検証成功後」に行い、DB 進捗保存エラーで採点結果自体を巻き戻さない（ログ記録のうえ採点結果は返すか適切にハンドリング） | 採点失敗や JSON パース失敗時にユーザーの利用枠が不当に減るのを防ぐため |

## ルール更新ポイント

- `.agents/rules/ai-service.md`（追記）: `globs` に `server/api/review/**`, `composables/useReviewEvaluation.ts` を追加し、`POST /api/review/evaluate` の Response API 構造化出力（JSON Schema + `zod` 検証）、合格基準（`score >= 70`）、およびサーバー側 `progress`/`mistakes` 自動連携規約を追記する。

## 進め方

- **実行主体**: メインエージェントがサーバー AI 基盤拡張から API・Composable・単体テストまで一貫して実装する。
- **TODO化**: (1) `server/utils/ai/{types,client,validation,prompts}.ts` の構造化出力・検証拡張と `test/unit/server/ai-client.test.ts` 追加、(2) `server/utils/ai/review-evaluator.ts` と `server/api/review/evaluate.post.ts`（DB 連携含む）実装、(3) `composables/useReviewEvaluation.ts`・`test/unit/server/review-evaluate-api.test.ts` 作成・`.agents/rules/ai-service.md` 更新と `pnpm typecheck` / `pnpm test` 確認、の 3項目で進める。
