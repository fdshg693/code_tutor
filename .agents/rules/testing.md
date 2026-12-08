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
  - 認証フロー、主要ページ遷移、進捗管理をブラウザ実機で検証。

### 実装上の注意点
- **認証テストの前提**: テスト用ログインバックドアは撤去済みのため、認証が必要なテストでは正規のユーザー登録・メール検証済みユーザーまたはテスト用 DB セットアップを使用する。
- **モックデータの配置**: テスト専用のモックデータは `test/fixtures/` 配下に配置する。
- **Nuxt 特有 API のモック**: `useCookie`, `useRuntimeConfig`, `navigateTo` 等をテストする際は、`@nuxt/test-utils` または `test/utils/test-helpers.ts` のモック機構を活用する。
- **主要テストのカバー範囲**:
  - `openai-api-integration.test.ts` / `ai-quota.test.ts`: モデル `gpt-6-luna` 固定、入力長制限、プロンプトインジェクション遮断、API 成功後のアトミックなクォータ消費と失敗・モック時非消費。
  - `stripe-api.test.ts`: `enableBilling: false`（デフォルト）時の 503 遮断、`enableBilling: true` 時の正常系、Webhook 署名検証・冪等性。
  - `progress-recording.test.ts`: ユーザー進捗・ブックマーク・要復習記録の整合性。

### 関連ドキュメント
- テスト開発総合ガイド: @DOCS/testing/test-development-guide.md
- ユニットテスト README: @test/README.md
- 設定: @vitest.config.ts, @playwright.config.ts
