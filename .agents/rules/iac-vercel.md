---
paths:
  - "iac/**"
  - ".github/workflows/infra-*.yml"
---

## IaC (Pulumi Python) & Vercel デプロイ運用規約

本プロジェクトにおける Vercel インフラストラクチャのコード管理（IaC: Pulumi Python）に関する共通規約です。

### 1. ディレクトリと依存管理の分離
- **配置先**: インフラコードはすべて `iac/` ディレクトリ配下に配置する。
- **依存の分離**: Nuxt アプリケーション本体の `package.json` (Node.js/pnpm) と Pulumi (Python/venv) の依存関係を混在させない。

### 2. 環境変数 & シークレット管理方針
- **平文保存の禁止**: API キー（OpenAI, Stripe）、認証トークン（Vercel, Turso）、Webhook シークレットを Git に平文でコミットしない。
- **Pulumi 暗号化**: シークレット設定時は必ず `pulumi config set --secret <key> <value>` を使用する。
- **Vercel Sensitive 属性**: `pulumiverse-vercel` でシークレット変数を定義する際は、`sensitive=True` を明示的に設定する。
- **個別リソース管理**: `vercel.Project` 内のインライン `environment` 属性は使用せず、必ず `vercel.ProjectEnvironmentVariable` リソースで個別に管理する。

### 3. Vercel サーバーレス実行環境とデータベース制約
- **ステートレス制約**: Vercel のサーバーレス環境ではローカルファイル（SQLite）が永続化されないため、デプロイ環境では必ず `DATABASE_TYPE=turso` および `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` を設定する。
- **フレームワーク設定**: Vercel プロジェクトのフレームワークには `nuxtjs` を指定し、ビルドコマンドに `pnpm build`、インストールコマンドに `pnpm install` を設定する。
