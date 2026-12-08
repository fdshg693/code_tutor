---
trigger: glob
globs: nuxt.config.ts, package.json, app.vue, tsconfig.json
---

## プロジェクト概要 & アーキテクチャ

本リポジトリは、Nuxt 4 互換モードで構築されたプログラミング学習（SQL / JavaScript）Webアプリケーションです。

### 技術スタック
- **Frontend & Framework**: Nuxt 4 (`future.compatibilityVersion: 4`), Vue 3, TailwindCSS, `@lucide/vue`
- **SQL Execution**: ブラウザ内インメモリ SQL エンジン（AlaSQL）
- **Backend / Database**: Nitro Server Engine, Turso / libSQL (`@libsql/client`) + SQLite (`better-sqlite3`) フォールバック
- **AI Integration**: OpenAI Response API (`client.responses.create`), GPT-5.6 Luna
- **Security**: iframe sandbox (opaque origin) + WebWorker + postMessage によるセキュア JS 実行
- **Testing**: Vitest (`@vue/test-utils`, `@nuxt/test-utils`), Playwright (E2E)

### 主要ディレクトリの責務
- `pages/`: Nuxt 4 ファイルベースルーティング（`pages/sql/` に問題一覧・詳細・ランダム出題）
- `components/`: UI コンポーネント（`components/SqlEditor.vue`, `components/SecureJavaScriptEditor.vue` 等）
- `composables/`: 状態管理・ビジネスロジック（`useAuth.ts`, `useSqlExecution.ts`, `useSecureJavaScriptExecution.ts` 等）
- `server/api/`: Nitro API エンドポイント（認証、AI プロンプト、問題解説など）
- `server/utils/`: サーバーサイド共通処理（`server/utils/db/`, `server/utils/auth/`, `server/utils/services/`）
- `data/`: 問題定義・解説などの静的 JSON（ビルド時にバンドル）
- `schemas/`: Zod / JSON Schema によるデータ検証定義
- `test/`: ユニット・統合・E2E テストおよびフィクスチャ

### 頻出コマンド
- `pnpm dev`: 開発サーバー起動
- `pnpm test`: Vitest による単体・統合テスト実行
- `pnpm test:data`: 静的 JSON データの整合性検証テスト
- `pnpm test:e2e`: Playwright E2E テスト実行
- `pnpm lint:fix`: ESLint によるコード整形・修正

### 関連ドキュメント
- システム概要・設計: @DOCS/architecture/overview.md
- 全体目次: @DOCS/README.md
- 設定: @nuxt.config.ts, @package.json
