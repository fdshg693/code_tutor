---
trigger: glob
globs: test/**, vitest.config.ts, playwright.config.ts
---

## テスト作成 & 実行規約

本プロジェクトのユニットテスト、統合テスト、E2E テストに関する規約とベストプラクティスです。

### テスト構成 & ツール
- **ユニット / 統合テスト**: Vitest (`test/unit/**`, `test/integration/**`)
  - Vue コンポーネント: `@vue/test-utils`
  - Nuxt コンポーザブル / API: `@nuxt/test-utils`
  - DOM 環境: `happy-dom` / `jsdom`
- **E2E テスト**: Playwright (`test/e2e/**`)
  - 認証フロー、ページ間遷移、クイズ解答フローをブラウザ実機で検証。
- **データ整合性テスト**: `pnpm test:data` (`test/unit/data/data-integrity.test.ts`)

### 実装上の注意点
- **モックデータの配置**: テスト専用のモックデータは `test/fixtures/` 配下に配置する（実データ `data/` を直接テストで破壊しない）。
- **Nuxt 特有 API のモック**: `useCookie`, `useRuntimeConfig`, `navigateTo` 等をテストする際は、`@nuxt/test-utils` または `test/utils/test-helpers.ts` のモック機構を活用する。
- **統合テストのカバー範囲**:
  - `alasql-integration.test.ts`: 全テーブル初期化、SQL 関数、型処理の網羅。
  - `openai-api-integration.test.ts`: プロンプト検証、インジェクション遮断、文字数制限。

### 関連ドキュメント
- テスト開発総合ガイド: @DOCS/testing/test-development-guide.md
- ユニットテスト README: @test/README.md
- 設定: @vitest.config.ts, @playwright.config.ts
