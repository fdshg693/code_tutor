# Phase 0 完了記録

## 完了記録

### 完了した範囲
- **Step 1**: `server/api/login.post.ts` のテスト用ログインバックドア（`1@gmail.com` / `1234`）および UI/テストの前提を撤去し、`iac/__main__.py`・`Pulumi.*.yaml`・`.env.example` の欠落環境変数を補完（コミット `58d544e`, `bdfa347`）。
- **Step 2**: SQL・脳トレ/クイズ・プレイグラウンド・アプリ内問題生成の不要ドメイン資産（`alasql`, `/sql/*`, `/quiz`, `/playground`, `/api/generate-question`, `/api/ai-quiz` 等）を一括撤去し、残存画面・テストを整合化（コミット `9918dce`）。
- **Step 3**: AI モデルを `gpt-6-luna` へ完全統一し、`server/utils/ai/validation.ts` による入力長制限および「事前上限チェック（非消費）＋実 API 成功後の条件付き単一 UPDATE によるアトミッククォータ消費」を実装（コミット `3fe0d3d`）。
- **Step 4**:
  - `nuxt.config.ts` に `runtimeConfig.enableBilling` / `runtimeConfig.public.enableBilling`（`process.env.ENABLE_BILLING === 'true'`、デフォルト `false`）を追加。
  - `server/api/stripe/create-checkout-session.post.ts` および `server/api/stripe/create-portal-session.post.ts` に `enableBilling` 無効時の `503 Service Unavailable` 遮断ガードを実装。
  - `pages/subscription.vue` からテスト決済表記・`'price_basic'` 呼び出し・月額 ¥300 購入ボタン・誇大コピー（「無制限」等）を除去し、「初期検証フェーズのため課金一時停止中（法務 4ページ整備・買い切りパック設計完了後に開放予定）」の案内とログインユーザーの AI 利用枠メーターへ整理。
  - `components/ui/AppHeader.vue` の `/subscription` リンクを `runtimeConfig.public.enableBilling` 連動にし、デフォルト非表示化。`layouts/default.vue` のフッターを法務 4ページ設置前提のレイアウトへ整理。
  - `test/unit/server/api/stripe/stripe-api.test.ts` および `test/unit/components/AppHeader.test.ts` を更新。
  - `.agents/rules/sql-quiz.md` を削除し、全 `.agents/rules/*.md` と `DOCS/`（`README.md`, `ai/openai-response-api.md`, `features/user-profile-progress.md`, `auth-security/subscription.md`, `features/subscription-billing.md`, `features/README.md`, `pivot/roadmap-and-validation.md`）およびルート `README.md` を実態に同期。

### 検証結果
- `pnpm test -- --run`: **29/29 test files passed, 214/214 tests passed**（`stripe-api.test.ts` 17 tests、`AppHeader.test.ts` 4 tests を含む）。
- `pnpm build`: **成功**（Client + Server + Nitro ビルド完了）。
- `pnpm eslint`（Step 4 で変更した新規/修正ファイル対象）: `pages/subscription.vue`, `components/ui/AppHeader.vue`, `layouts/default.vue`, `server/api/stripe/create-checkout-session.post.ts`, `server/api/stripe/create-portal-session.post.ts`, `test/unit/components/AppHeader.test.ts` すべて **0 errors / 0 warnings**（リポジトリ全体 `pnpm lint`・`pnpm typecheck` には未変更の既存ファイルに起因する既存エラーが残存）。
- `uv run plans/lint_plans.py`: 完了処理後に実行確認済み。

### 計画との差分
- AI モデルは Step 1 実行中のユーザー方針変更により初版の `gpt-4o-mini` から `gpt-6-luna` 固定へ変更済み（`00-overview.md` へ反映済み）。
- `components/UserMenu.vue` は Step 2 時点で既に削除済みだったため、Step 4 での削除操作は不要だった。
- `AppHeader.vue` で `useRuntimeConfig()` を参照するようになったため、`test/unit/components/AppHeader.test.ts` へ `useRuntimeConfig` モックと `enableBilling` ON/OFF テストを追加した。
