# CodeTutor

Nuxt 4 互換モードで構築された、**実践型コードレビュー演習プラットフォーム**です（Phase 0 で旧 SQL / クイズ / プレイグラウンド資産を撤去し、Phase 1 のコードレビュー演習 MVP 構築に向けた基盤整理が完了しています）。

ピボット方針・ロードマップの詳細は [`DOCS/pivot/README.md`](./DOCS/pivot/README.md) を参照してください。

## 🚀 現在の基盤機能（Phase 0 完了時点）

### 🔐 認証・ユーザー管理
- **正規認証 & メール検証**: ユーザー登録、Resend によるメール検証（SHA-256 ハッシュ化トークン）、bcrypt パスワードハッシュ化、HttpOnly Cookie セッション管理
- **プロフィール & 進捗管理 (`/profile`)**: クリア履歴・ブックマーク・要復習データの保存・閲覧・リセット
- **管理者ダッシュボード (`/admin`)**: ユーザー一覧照会、作成、権限変更、削除

### 🤖 AI 連携基盤
- **OpenAI Response API (`client.responses.create`)**: モデルは `gpt-6-luna` に完全統一（他モデル不使用）
- **コスト・安全ガード**: サーバー側入力文字数バリデーション、プロンプトインジェクション検知、事前上限チェック＋実 API 成功後のアトミックなクォータ消費、`OPENAI_API_KEY` 未設定時のモック応答（クォータ非消費）

### 💳 課金基盤（初期検証フェーズ中は一時停止）
- **機能フラグ制御 (`ENABLE_BILLING=false`)**: 初期検証フェーズ中はアプリ内 Stripe 課金（Checkout / Portal）を 503 遮断し、`/subscription` は課金一時停止案内＋AI 利用枠メーターを表示
- **Phase 3 転用前提**: DB スキーマ・Webhook 署名検証・冪等性（`processed_stripe_events`）基盤を保持し、法務 4ページ（特商法・利用規約・プライバシーポリシー・お問い合わせ）整備後に単発買い切りパック課金へ開放予定

### 🛡️ 保留資産
- **セキュア JavaScript サンドボックス**: `public/sandbox.html`（iframe + WebWorker + CSP）による隔離実行基盤を将来の JS バグ再現用途向けに保持

## 🛠 技術スタック

- **フレームワーク**: Nuxt 4 互換モード (`future.compatibilityVersion: 4`), Vue 3, TypeScript, TailwindCSS
- **パッケージ管理**: `pnpm`（`npm` / `yarn` 不可）
- **データベース**: Turso / libSQL (`@libsql/client`) + ローカル開発用 SQLite (`better-sqlite3`) フォールバック
- **AI**: OpenAI Response API (`gpt-6-luna`)
- **メール配信**: Resend
- **決済基盤**: Stripe API（初期検証フェーズ中は `ENABLE_BILLING=false` で一時停止）
- **IaC**: Pulumi Python (`iac/`) + Vercel
- **テスト**: Vitest (`@vue/test-utils`, `@nuxt/test-utils`) + Playwright (E2E)

## 📋 セットアップ

### 1. 依存関係のインストール

```bash
pnpm install
```

### 2. 環境変数の設定

`.env.example` を `.env` にコピーして必要な値を設定してください。

```bash
cp .env.example .env
```

主な環境変数：
- **DB**: `DATABASE_TYPE` (`sqlite` | `turso`), `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`
- **AI**: `OPENAI_API_KEY`（未設定時はモック動作）, `OPENAI_MODEL=gpt-6-luna`
- **メール・URL**: `RESEND_API_KEY`（未設定時はコンソール出力モック）, `EMAIL_FROM`, `APP_URL`
- **課金**: `ENABLE_BILLING=false`（デフォルト）, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NUXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_PRICE_BASIC_ID`

### 3. 開発サーバーの起動

```bash
pnpm dev
```

サーバーは `http://localhost:3000` で起動します。

## 🧪 テスト・品質チェック

```bash
pnpm lint        # ESLint チェック
pnpm lint:fix    # ESLint 自動修正
pnpm typecheck   # TypeScript 型チェック
pnpm test        # Vitest 単体・統合テスト
pnpm test:e2e    # Playwright E2E テスト
pnpm build       # 本番ビルド
```

## 📖 ドキュメント & 開発規約

- **[DOCS/README.md](./DOCS/README.md)** — 技術ドキュメント一覧・マップ
- **[DOCS/pivot/README.md](./DOCS/pivot/README.md)** — ピボット方針・収益モデル・ロードマップ
- **[.agents/rules/](./.agents/rules/)** — 開発者・AI エージェント向け必須規約
- **[iac/README.md](./iac/README.md)** — Pulumi Python + Vercel インフラ運用手順
