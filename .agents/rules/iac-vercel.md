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
- **Python 仮想環境 (`uv` 必須)**: `iac/venv` の作成および依存インストールは必ず `uv` を使用する（例: `uv venv --seed iac/venv`、`uv pip install --python iac/venv/Scripts/python.exe -r iac/requirements.txt`）。Pulumi Python ランタイムが内部で `python -m pip list` を実行するため `--seed`（または `pip` の追加導入）が必須。`iac/Pulumi.yaml` の `virtualenv: venv` と整合させ、`iac/venv/` は Git 管理外とする。

### 2. 環境変数 & シークレット管理方針
- **平文保存の禁止**: API キー（OpenAI, Stripe, Resend）、認証トークン（Vercel, Turso）、Webhook シークレットを Git に平文でコミットしない。
- **Pulumi 暗号化と Public リポジトリ運用**: シークレット設定時は必ず `pulumi config set --secret <key> <value>` を使用する。ローカルバックエンドのパスフレーズ暗号化済み設定（`iac/Pulumi.*.yaml`）は Public リポジトリへの露出を避けるため `iac/.gitignore` で除外し、`iac/Pulumi.*.yaml.example` テンプレートのみを Git 管理する。
- **Vercel Sensitive 属性**: `pulumiverse-vercel` でシークレット変数を定義する際は、`sensitive=True` を明示的に設定する。
- **個別リソース管理**: `vercel.Project` 内のインライン `environment` 属性は使用せず、必ず `vercel.ProjectEnvironmentVariable` リソースで個別に管理する。
- **管理対象の主要環境変数**:
  - DB: `DATABASE_TYPE=turso`, `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`
  - AI: `OPENAI_API_KEY`, `OPENAI_MODEL`（`gpt-6-luna` 固定）
  - メール・URL: `RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL`
  - 課金: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NUXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_PRICE_BASIC_ID`, `ENABLE_BILLING`（初期検証フェーズ中はデフォルト `false`）
  - アクセス解析: `NUXT_PUBLIC_POSTHOG_KEY`, `NUXT_PUBLIC_POSTHOG_HOST`（公開変数・`sensitive=False`、未設定時は no-op）
  - 有料パック購入意向リンク（Phase 2 外部導線）: `NUXT_PUBLIC_ZENN_BOOK_URL`, `NUXT_PUBLIC_WAITLIST_URL`（公開変数・`sensitive=False`、未設定時は UI 上で該当 CTA を自動非表示）

### 3. Vercel サーバーレス実行環境とデータベース制約
- **ステートレス制約**: Vercel のサーバーレス環境ではローカルファイル（SQLite）が永続化されないため、デプロイ環境では必ず `DATABASE_TYPE=turso` および `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` を設定する。
- **SQLite ネイティブ依存の分離**: Vercel 実行時にネイティブ依存（`better-sqlite3`）がロードされて起動クラッシュすることを防ぐため、`DATABASE_TYPE=turso` の経路では `sqlite-adapter` をトップレベル import や即時初期化せず、SQLite フォールバックが必要な場合のみ動的 import / 遅延初期化する設計を維持する。
- **フレームワーク設定**: Vercel プロジェクトのフレームワークには `nuxtjs` を指定し、ビルドコマンドに `pnpm build`、インストールコマンドに `pnpm install` を設定する。
- **環境変数変更時の再デプロイ必須**: `nuxt.config.ts` の `runtimeConfig`（特に `APP_URL` や `NUXT_PUBLIC_*`、`og:url` / `og:image` 等）はビルド時評価されるため、環境変数を追加・変更した際は `pulumi up` の適用後に必ず Vercel 側で再デプロイ（再ビルド）を実行する。
