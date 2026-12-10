---
trigger: glob
globs: nuxt.config.ts, package.json, app.vue, tsconfig.json
---

## プロジェクト概要 & アーキテクチャ

本リポジトリは、Nuxt 4 互換モードで構築された実践型コードレビュー演習プラットフォームです（Phase 0 で旧 SQL / クイズ / プレイグラウンド資産を撤去し、Phase 1 のコードレビュー演習 MVP 向け土台へ整理済み）。

### 技術スタック
- **Frontend & Framework**: Nuxt 4 (`future.compatibilityVersion: 4`), Vue 3, TailwindCSS
- **Backend / Database**: Nitro Server Engine, Turso / libSQL (`@libsql/client`) + SQLite (`better-sqlite3`) フォールバック
- **AI Integration**: OpenAI Response API (`client.responses.create`), `gpt-6-luna` 固定
- **Billing**: Stripe Checkout / Portal / Webhook 基盤（初期検証フェーズ中は `ENABLE_BILLING=false` で一時停止）
- **Security Sandbox (保留資産)**: iframe sandbox (opaque origin) + WebWorker + postMessage によるセキュア JS 実行基盤
- **Analytics**: PostHog (`posthog-js`) — `composables/useAnalytics.ts` / `plugins/analytics.client.ts` 経由に集約。PII・レビュー本文送信禁止（自動サニタイズ）・Cookie 非使用（`persistence: 'memory'`, `autocapture: false`, セッションリプレイ無効）・`NUXT_PUBLIC_POSTHOG_KEY` 未設定時および SSR 時は完全 no-op を維持する。ファネルイベントはスネークケースの型定義済み名（`trackFunnelEvent`: `home_cta_clicked`, `case_viewed`, `diff_file_switched`, `review_submitted`, `review_completed`, `signup_cta_clicked`, `register_submitted`, `email_verified`, `paid_pack_cta_clicked`）のみを使用し、ランディング時の UTM パラメータは `sessionStorage` に保持して後続イベントへ自動付与する
- **Testing**: Vitest (`@vue/test-utils`, `@nuxt/test-utils`), Playwright (E2E)

### 主要ディレクトリの責務
- `pages/`: Nuxt 4 ファイルベースルーティング（`/`, `/reviews`, `/reviews/[id]`, `/profile`, `/login`, `/register`, `/verify-email`, `/subscription`, `/admin`）
- `components/`: UI コンポーネント（`components/ui/AppHeader.vue`, `components/review/{DiffFileList,DiffViewer,ReviewResultPanel}.vue`, `components/SecureJavaScriptEditor.vue` 等）
- `composables/`: 状態管理・ビジネスロジック（`useAuth.ts`, `useReviewCases.ts`, `useReviewEvaluation.ts`, `useUserProgress.ts`, `useAI.ts`, `useAiQuota.ts`, `useSecureJavaScriptExecution.ts` 等）
- `content/review-cases/`: PR 形式コードレビュー演習ケース（`meta.yaml`, `commits.md`, `diffs/*.diff`, サーバー専用 `rubric.md`）
- `utils/review-cases/`: クライアント公開用レビューケースローダー（`import.meta.glob`）と unified diff パーサー
- `server/api/`: Nitro API エンドポイント（認証、メール検証、進捗、管理者、AI 構造化採点、Stripe）
- `server/utils/`: サーバーサイド共通処理（`server/utils/db/`, `server/utils/auth/`, `server/utils/services/`, `server/utils/ai/`, `server/utils/review-cases/`）
- `iac/`: Pulumi Python による Vercel インフラ・環境変数管理
- `test/`: ユニット・統合・E2E テストおよびフィクスチャ

### 頻出コマンド
- `pnpm dev`: 開発サーバー起動
- `pnpm test`: Vitest による単体・統合テスト実行
- `pnpm typecheck`: TypeScript 型チェック
- `pnpm build`: 本番ビルド
- `pnpm test:e2e`: Playwright E2E テスト実行
- `pnpm lint:fix`: ESLint によるコード整形・修正

### 関連ドキュメント
- システム概要・設計: @DOCS/architecture/overview.md
- ピボット方針・ロードマップ: @DOCS/pivot/README.md
- 全体目次: @DOCS/README.md
- 設定: @nuxt.config.ts, @package.json
