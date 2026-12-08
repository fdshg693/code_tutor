---
trigger: always_on
---

## プロジェクト全体共通ルール

本プロジェクト（実践型コードレビュー演習プラットフォーム）の開発において、常時遵守すべき基本方針およびセキュリティ・実装制約です。

### 1. コア技術スタック & パッケージ管理
- **フレームワーク**: Nuxt 4 互換モード (`future.compatibilityVersion: 4`), Vue 3, TypeScript, TailwindCSS
- **パッケージマネージャー**: 必ず `pnpm` を使用（`npm` / `yarn` の使用禁止）。
- **主要基盤**: Turso / libSQL + SQLite フォールバック DB、OpenAI Response API (`gpt-6-luna` 固定)、Stripe 課金基盤（初期検証フェーズ中は `ENABLE_BILLING=false` で一時停止）、iframe + WebWorker セキュア JS 実行サンドボックス（保留資産）

### 2. 厳格な実装制約 & セキュリティ方針
- **静的データの読み込み**: サーバーレス環境（Vercel）での動作を前提とするため、静的データ・演習ケースの読み込みに `fs.readFileSync` や `path.join(process.cwd(), ...)` は使用禁止。必ず `import.meta.glob` (`eager: true`) または静的 import を使用する。
- **認証・機密情報**: パスワードの平文保存・ログ出力、およびテスト用ログインバックドアの埋め込みは禁止（bcrypt ハッシュ化必須）。サーバー API では `defineAuthEventHandler` / `defineAdminEventHandler` 等の認証ガードを適切に適用する。
- **サンドボックス隔離 & XSS 防止**: ユーザー入力 JS コードは直接実行せず、多層防御サンドボックス (`public/sandbox.html`) 経由で実行する。出力の描画には `textContent` を用い、`innerHTML` による XSS を防止する。
- **AI 連携 (OpenAI)**: `chat.completions.create` ではなく Response API (`client.responses.create`) を使用し、モデルは `gpt-6-luna` に固定（他モデルへのフォールバック禁止）。サーバー側入力長制限・プロンプトインジェクション対策・事前上限チェック＋実 API 成功後のアトミックなクォータ消費・`OPENAI_API_KEY` 未設定時のモックフォールバック（クォータ非消費）を維持する。
- **課金機能フラグ**: 初期検証フェーズ中は `ENABLE_BILLING=false`（デフォルト）によりアプリ内課金を遮断する。課金解放前に法務 4ページ（特商法・利用規約・プライバシーポリシー・お問い合わせ）の整備を必須前提とする。
- **ルーティング規約**: `pages/` 直下に `.md` ファイルを配置しない（Nuxt ルーティング競合防止）。

### 3. 主要コマンド
- 開発サーバー起動: `pnpm dev`
- 単体・統合テスト実行: `pnpm test`
- 型チェック: `pnpm typecheck`
- ビルド: `pnpm build`
- E2E テスト実行: `pnpm test:e2e`
- リント修正: `pnpm lint:fix`

### 4. ドキュメント & ルール参照
- システム詳細設計・シーケンス図: @DOCS/README.md
- ピボット方針・ロードマップ: @DOCS/pivot/README.md
- 機能別ルール:
  - アーキテクチャ: .agents/rules/architecture.md
  - 認証・認可: .agents/rules/auth.md
  - データベース: .agents/rules/database.md
  - サンドボックス: .agents/rules/security-sandbox.md
  - AI サービス: .agents/rules/ai-service.md
  - 静的データ: .agents/rules/json-data.md
  - ページ・ルーティング: .agents/rules/pages-routing.md
  - IaC / Vercel: .agents/rules/iac-vercel.md
  - テスト方針: .agents/rules/testing.md

## ロール

**コード調査などは必ずリポジトリ特化スキル `codegraph-code-tutor`（.agents/skills/codegraph-code-tutor/SKILL.md）を最優先で参照・活用し、公式仕様やCLIオプション詳細は `codegraph-docs` を参照する。調査や改修を進める中で本リポジトリに合った使い方・合わない使い方の新知見が得られたら、都度 `codegraph-code-tutor` スキルを改善・更新すること。**

**絶対に.agents\plansにプランを書くときに、Implemetation Planを作らない。ただの2重管理になる**
