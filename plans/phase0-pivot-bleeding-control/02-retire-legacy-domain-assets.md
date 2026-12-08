---
type: Plan Step
status: implementing-done
---

# Step 2: SQL・脳トレ・生成系など不要ドメイン資産の撤去と残存画面の整合化

## やること

- SQL 学習ドメイン、脳トレ/クイズ、単体プレイグラウンド、アプリ内問題生成機能（`/sql/*`, `/quiz`, `/playground`, `/api/generate-question`, `/api/ai-quiz`, `/api/explanation`, `/api/question-explanation`, `alasql` 等）および紐づくデータ・スキーマ・コンポーネント・Composable・旧テストを一括撤去する。
- 残存する共通基盤画面（`pages/index.vue`, `pages/profile.vue`, `components/ui/AppHeader.vue`, `layouts/default.vue`）および `package.json`（`prebuild` / `test:data` / `alasql` 依存）を整合させ、`pnpm test`・`pnpm typecheck`・`pnpm build` がエラーなく通る状態にする。

## 読むべきファイル・実行推奨Grep

**残存ページ・共通UIからの依存を把握するため（優先度: 高）**

- 読む: `pages/index.vue`, `pages/profile.vue`, `components/ui/AppHeader.vue`, `layouts/default.vue`, `composables/useUserProgress.ts` — `/sql/*`, `/quiz`, `/playground`, `useSqlQuiz`, `sqlQuestions.json`, `CategorySection` 等への参照箇所を確認
- 読む: `package.json`, `nuxt.config.ts` — `alasql` 依存、`prebuild` / `pregenerate` / `test:data` / `generate:schemas` スクリプトを確認
- Grep: `/sql/|/quiz|/playground|useSql|useQuiz|alasql|randomQuestions|sqlQuestions|sqlDatabases|sqlExplanation` — 削除後に壊れる import やリンクを全ファイルから洗い出す

**AI サービス・型定義からの依存を把握するため（優先度: 高）**

- 読む: `server/utils/ai/services.ts`, `server/utils/ai/prompts.ts`, `server/utils/ai/types.ts` — `useSqlExplanationLinks`, `useDatabaseValidation`, `generateSqlQuestionService`, `generateAiQuizService` の参照を確認
- 読む: `types/data.ts`, `server/schemas/dataSchemas.ts` — 削除後に残すべき型・スキーマと不要になる型・スキーマを切り分ける

**テスト・フィクスチャの整理対象を把握するため（優先度: 中）**

- 読む: `test/unit/data/data-integrity.test.ts`, `test/unit/pages/index.test.ts`, `test/unit/pages/profile-review-tabs.test.ts`, `test/unit/components/AppHeader.test.ts`, `test/unit/composables/useUserProgress.test.ts` — 削除対象テストと、新トップ/プロフィール/ヘッダー/進捗集計に合わせて更新すべきテストを切り分ける
- 読む: `test/e2e/navigation.spec.ts`, `test/e2e/integration.spec.ts`, `test/e2e/authentication.spec.ts`, `test/e2e/helpers.ts` — 削除ルートや `SQL問題一覧`・`/quiz` を参照している E2E テスト・ヘルパーの整理方針を確認

## 触るファイル

### 削除

- ページ: `pages/sql/**`（全7ファイル）, `pages/quiz.vue`, `pages/playground.vue`
- サーバー API: `server/api/generate-question.post.ts`, `server/api/ai-quiz.post.ts`, `server/api/explanation.get.ts`, `server/api/question-explanation.get.ts`
- プラグイン: `plugins/alasql.client.ts`
- データ・スキーマ・生成スクリプト: `data/sqlDatabases.json`, `data/sqlQuestions.json`, `data/randomQuestions.json`, `data/sqlExplanation/**`, `data/index.ts`, `schemas/*.schema.json`, `scripts/generate-json-schemas.ts`, `server/schemas/dataSchemas.ts`
- コンポーネント: `components/sql/**`, `components/random/**`, `components/ai/**`, `components/AiPromptModal.vue`, `components/SqlEditor.vue`, `components/DatabaseTable.vue`, `components/ResultTable.vue`, `components/AnswerCheck.vue`, `components/QuestionNavigation.vue`, `components/JavaScriptEditor.vue`, `components/ui/CategorySection.vue`, `components/ui/QuestionCard.vue`
- Composable: `composables/useSqlDb.ts`, `composables/useSqlExecution.ts`, `composables/useSqlExplanationLinks.ts`, `composables/useSqlQuestionController.ts`, `composables/useSqlQuestionState.ts`, `composables/useSqlQuiz.ts`, `composables/useSqlRandomQuestion.ts`, `composables/useSqlTableUtils.ts`, `composables/useQuiz.ts`, `composables/useDatabaseValidation.ts`, `composables/data/sqlExplanationData.ts`, `composables/utils/sqlKeywordMatcher.ts`, `composables/ai/use-sql-question-generator.ts`, `composables/ai/use-sql-quiz-assistant.ts`, `composables/ai/use-sql-analysis-assistant.ts`
- 旧テスト・フィクスチャ: `test/unit/data/data-integrity.test.ts`, `test/integration/alasql-integration.test.ts`, `test/integration/sql-data-integration.test.ts`, `test/e2e/sql-learning.spec.ts`, `test/e2e/quiz.spec.ts`, `test/unit/pages/sql-review.test.ts`, `test/unit/components/ai/AiPromptSelector.test.ts`, `test/utils/test-helpers.ts`, `test/utils/test-helpers.test.ts`, `test/fixtures/mock-questions.json`, `test/fixtures/mock-databases.json`, および削除対象コンポーネント/Composable 専用のユニットテスト群（`Sql*.test.ts`, `DatabaseTable.test.ts`, `ResultTable.test.ts`, `QuestionCard.test.ts`, `CategorySection.test.ts`, `JavaScriptEditor.test.ts`, `useSql*.test.ts`）

### 変更

- `package.json` — `alasql` 依存を削除（`pnpm remove alasql`）。未使用化する `zod-to-json-schema` の要否を確認し不要なら併せて削除。`prebuild` / `pregenerate` から廃止された `pnpm test:data` 実行を外し、`test:data` / `generate:schemas` を整理（Phase 1 の `review-cases` 検証導入まで無効化またはプレースホルダ化）
- `composables/useUserProgress.ts` — `SqlQuestion` と `@/data/sqlQuestions.json` の直接 import を削除し、`getProgressByGenre()` / `getProgressByLevel()` が `progress.correctAnswers` 自身のメタデータ（`genre` / `level`）ベースで集計するよう改修
- `pages/index.vue` — SQL 問題一覧・SQL 依存 Composable を外し、コードレビュー演習ピボット土台となるシンプルなランディング画面（認証状態表示・プロフィール導線・Phase 1 演習公開準備中メッセージ）へ置き換え（誇大コピーも同時除去）
- `pages/profile.vue` — `useSqlQuiz` 依存と `/sql/1`・`/sql/review` リンクを除去し、`progress` / `bookmarks` / `mistakes` 自身のメタデータ（`questionId`, `genre`, `subgenre`, `level`）のみで表示するよう整理
- `components/ui/AppHeader.vue` — ブランド副題の `SQL Studio` 表記と削除ルート（`/sql/*`, `/quiz`, `/playground`）へのナビリンクを整理し、ホーム・プロフィール・管理者・認証・テーマ切替のみに簡素化
- `layouts/default.vue` — フッターの `CodeTutor SQL Studio - 実践型SQL学習プラットフォーム` 表記をピボット後の名称へ更新
- `server/utils/ai/services.ts`, `server/utils/ai/prompts.ts`, `server/utils/ai/types.ts` — 削除した `useSqlExplanationLinks` / `useDatabaseValidation` / `generateSqlQuestionService` / `generateAiQuizService` への依存を除去し、ビルド・型チェックが通る最小構成へ整理（`askSqlQuizAssistantService` / `analyzeSqlAssistantService` 等は Step 3 での改修または Phase 1 の採点 API 置換までの暫定整理を行う）
- `composables/ai/index.ts`, `composables/ai/configs.ts`, `composables/useAI.ts`, `types/data.ts` — 削除ファイルへの re-export・型参照を整理
- `test/unit/composables/useUserProgress.test.ts`, `test/unit/pages/index.test.ts`, `test/unit/pages/profile-review-tabs.test.ts`, `test/unit/components/AppHeader.test.ts`, `test/unit/server/ai/services.test.ts`, `test/e2e/authentication.spec.ts`, `test/e2e/navigation.spec.ts`, `test/e2e/integration.spec.ts`, `test/e2e/helpers.ts`, `test/setup.ts` — 残存画面・進捗集計・認証・サービスの新仕様に合わせて更新（`services.test.ts` の `aiPromptOptions` 依存除去、`helpers.ts` の SQL 専用ヘルパー・文言整理、`setup.ts` の AlaSQL コメント整理を含む）

## 決定事項・注意点／落とし穴

| 決定 | 理由 |
| --- | --- |
| `public/sandbox.html`, `composables/useSecureJavaScriptExecution.ts`, `components/SecureJavaScriptEditor.vue` およびそのテストは削除せず保留する | `product-and-architecture.md` の既存資産仕分けで「保留・任意活用（将来の JS バグ再現用）」と定義されているため |
| `data/users.db`（ローカル SQLite ファイル）は削除対象に含めない | 認証・進捗基盤のローカル開発 DB であり、SQL 学習問題データとは別物であるため |
| `server/utils/db/*` および `server/api/user/*`（`progress`, `mistakes`, `bookmarks`, `reset`）は削除せず維持する | Phase 1 のコードレビュー演習の進捗・弱点復習ループへそのまま流用するコア基盤であるため |
| `package.json` の `prebuild` / `pregenerate` が `pnpm test:data` を呼ぶ構造を忘れずに更新する | `data/sql*.json` 削除後に `prebuild` が残っていると `pnpm build` が必ず失敗するため |

- **落とし穴**: `server/utils/ai/services.ts` が `~/composables/useSqlExplanationLinks` と `~/composables/useDatabaseValidation` を import しているため、Composable を消すだけではサーバー側の型チェック・ビルドが壊れる。必ず同時に `services.ts` 側の参照も整理する。
- **落とし穴**: `components/ProgressChart.vue` や `components/SafeAiResponse.vue` など、プロフィールや将来の AI 採点 UI で流用できる汎用コンポーネントは誤って削除しないよう、削除前に Grep で利用元を確認する。
- **落とし穴**: `components/AiPromptModal.vue` および `components/ai/*` は SQL 専用プリセットと旧サブスク導線に強く結合しているため本ステップで撤去する（Phase 1 でレビュー採点用 UI を新規作成する）。`test/unit/server/ai/services.test.ts` の `aiPromptOptions` 参照を同時に外すこと。
- **落とし穴**: `pnpm remove alasql` 実行後、`pnpm-lock.yaml` の更新と `pnpm typecheck` / `pnpm test` / `pnpm build` の全通過を必ず確認する。

## ルール更新ポイント

- `.agents/rules/sql-quiz.md`: SQL ドメイン撤去に伴い削除または廃止マーク（Step 4 で他のルールと合わせて確定）
- `.agents/rules/always.md`, `json-data.md`, `pages-routing.md`, `testing.md`: 撤去したルート・データ・`alasql`・`test:data` に関する記述を更新対象として Step 4 へ引き継ぐ

## 進め方

- **実行主体**: メインエージェントが削除対象リストを Grep で裏取りしつつ実施。大量のテスト整理で独立したファイル群がある場合は、必要に応じてサブエージェントへ調査・確認を委任してよい。
- **TODO化**: 「①不要ルート・API・データ・Composable/コンポーネント削除＋`alasql` アンインストール」「②残存画面（`index`, `profile`, `AppHeader`, `default`）と `server/utils/ai` の依存整合化」「③残存テスト更新＋`pnpm typecheck` / `pnpm test` / `pnpm build` 検証」の 3項目。

## 計画との差分

- 未使用の `zod-to-json-schema` 依存および `components/UserMenu.vue` も併せて撤去し、`types/data.ts` は Phase 1 向けの空プレースホルダ（`export {}`）として残した。
- `pnpm test --run`（29 files / 201 tests）および `pnpm build` はエラーなく通過。`pnpm typecheck` については本ステップの変更ファイル由来のエラーは 0 件だが、既存の未修正ファイル（`components/ProgressChart.vue`, `composables/useUserMistakes.ts`, `nuxt.config.ts`, `server/utils/ai/client.ts`, `server/utils/db/sqlite-adapter.ts` 等）に既存の型エラーが残存している。
