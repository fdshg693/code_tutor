# Code Tutor - Vercel IaC (Pulumi Python)

本ディレクトリは、Code Tutor（Nuxt 4 / Turso / OpenAI / Resend / PostHog / Stripe）の Vercel インフラを **Pulumi (Python)** で構築・管理するための IaC プロジェクトです。

---

## 構成リソース

- **Vercel Project**: Nuxt 4 互換モード（`pnpm build` / `pnpm install` / `framework: "nuxtjs"`）
- **Git 連携 (オプション)**: GitHub リポジトリとの自動デプロイ連携
- **環境変数 (`ProjectEnvironmentVariable`)**:
  - `DATABASE_TYPE` (`turso`)
  - `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` (暗号化シークレット)
  - `OPENAI_API_KEY`, `OPENAI_MODEL` (暗号化シークレット / モデル指定、`gpt-6-luna` 固定)
  - `RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL` (メール認証・通知配信および確認リンク用アプリ URL)
  - `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NUXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_PRICE_BASIC_ID`, `ENABLE_BILLING`（初期検証フェーズ中はデフォルト `false`）
  - `NUXT_PUBLIC_POSTHOG_KEY`, `NUXT_PUBLIC_POSTHOG_HOST` (アクセス解析、公開変数・未設定時は no-op)
  - `NUXT_PUBLIC_ZENN_BOOK_URL`, `NUXT_PUBLIC_WAITLIST_URL` (有料パック購入意向リンク、公開変数・未設定時は UI 上で自動非表示)
  - `NUXT_PUBLIC_API_KEY`
- **カスタムドメイン (`ProjectDomain`)**: オプション

---

## 前提条件

1. **uv** および **Python 3.9+** がインストールされていること
2. **Pulumi CLI** がインストールされていること
   - Windows (winget): `winget install Pulumi.Pulumi`
   - macOS / Linux: `brew install pulumi` または `curl -fsSL https://get.pulumi.com | sh`
3. **Vercel アカウント & API トークン**
   - [Vercel Account Settings > Tokens](https://vercel.com/account/tokens) から Personal Access Token を発行

---

## 初期セットアップ手順

### 1. 仮想環境の作成と依存関係のインストール（`uv` 使用）

リポジトリルート、または `iac/` ディレクトリで `uv` を使用して `iac/venv` を構築します（`Pulumi.yaml` の `virtualenv: venv` 指定と整合させます）。

```powershell
# Windows (PowerShell) - リポジトリルートから実行する場合
# ※ Pulumi が内部で `python -m pip list` を実行するため `--seed` が必須
uv venv --seed iac/venv
uv pip install --python iac/venv/Scripts/python.exe -r iac/requirements.txt

# インストール確認
.\iac\venv\Scripts\python.exe -c "import pulumi, pulumiverse_vercel; print('OK')"
```

```bash
# macOS / Linux - iac/ ディレクトリから実行する場合
cd iac
uv venv --seed venv
uv pip install --python venv/bin/python -r requirements.txt
./venv/bin/python -c "import pulumi, pulumiverse_vercel; print('OK')"
```

### 2. Pulumi へのログイン

```powershell
cd iac

# Pulumi Cloud にログイン（推奨）
pulumi login

# またはローカルバックエンドを使用する場合
# pulumi login --local
```

### 3. スタックの選択または新規作成

`Pulumi.*.yaml` は `.gitignore` 対象のため、初回はテンプレート（`Pulumi.dev.yaml.example` / `Pulumi.prod.yaml.example`）をコピーしてからスタック初期化・シークレット設定を行います。

```powershell
# テンプレートをローカルへコピー（初回のみ）
Copy-Item Pulumi.dev.yaml.example Pulumi.dev.yaml

# 新規スタック（dev）を作成する場合
pulumi stack init dev

# 既存スタックを選択する場合
# pulumi stack select dev
```

### 4. Vercel API トークンと環境変数の設定（Windows PowerShell 例）

初期検証フェーズでは `ENABLE_BILLING=false` を維持するため、Stripe 系キーは省略可能です（`__main__.py` が未設定変数を自動スキップします）。

```powershell
# Vercel プロバイダー認証（必須）
pulumi config set --secret vercel:apiToken "<YOUR_VERCEL_API_TOKEN>"

# チーム配下で管理する場合（個人の場合は不要）
# pulumi config set vercel:team "<YOUR_TEAM_ID_OR_SLUG>"

# Turso (LibSQL) 接続設定（必須）
pulumi config set --secret code-tutor-infra:turso_database_url "libsql://your-database.turso.io"
pulumi config set --secret code-tutor-infra:turso_auth_token "<YOUR_TURSO_AUTH_TOKEN>"

# OpenAI API 設定（AI 採点・解説用。未設定時はモックフォールバック）
pulumi config set --secret code-tutor-infra:openai_api_key "<YOUR_OPENAI_API_KEY>"
pulumi config set code-tutor-infra:openai_model "gpt-6-luna"

# メール配信（Resend）・アプリ URL 設定（メール認証用）
pulumi config set --secret code-tutor-infra:resend_api_key "re_..."
pulumi config set code-tutor-infra:email_from "Code Tutor <onboarding@resend.dev>"
# 初回デプロイで公開 URL が確定した後に設定・更新してください
# pulumi config set code-tutor-infra:app_url "https://code-tutor-dev.vercel.app"

# アクセス解析（PostHog・オプション / 未設定時は no-op）
# pulumi config set code-tutor-infra:posthog_key "phc_..."
# pulumi config set code-tutor-infra:posthog_host "https://us.i.posthog.com"

# 有料パック購入意向リンク（Phase 2 外部導線・オプション / 未設定時は UI 非表示）
# pulumi config set code-tutor-infra:zenn_book_url "https://zenn.dev/your-handle/books/your-book"
# pulumi config set code-tutor-infra:waitlist_url "https://forms.gle/..."

# Stripe 決済設定（オプション / 初期検証フェーズ中は enable_billing=false で課金一時停止）
# pulumi config set --secret code-tutor-infra:stripe_secret_key "sk_test_..."
# pulumi config set --secret code-tutor-infra:stripe_webhook_secret "whsec_..."
# pulumi config set code-tutor-infra:stripe_publishable_key "pk_test_..."
# Phase 0 の欠落補完用（Phase 3 の買い切りパック課金移行時に差し替え）
# pulumi config set code-tutor-infra:stripe_price_basic_id "price_..."
pulumi config set code-tutor-infra:enable_billing "false"

# GitHub リポジトリ自動連携（オプション）
# pulumi config set code-tutor-infra:github_repo "your-org/code-tutor"

# カスタムドメイン（オプション）
# pulumi config set code-tutor-infra:custom_domain "code-tutor.example.com"
```

---

## インフラのプレビューと適用

```powershell
# 変更内容のドライラン（プレビュー）
pulumi preview

# インフラの構築・反映
pulumi up

# 出力値の確認
pulumi stack output
```

---

## 初回デプロイ後の `APP_URL` 確定と再デプロイ

`nuxt.config.ts` の `runtimeConfig`（`appUrl`, `public.appUrl`, `og:url`, `og:image` 等）は**ビルド時に評価**されます。
そのため、初回デプロイで公開 URL（`https://<project>.vercel.app` またはカスタムドメイン）が確定した後、あるいは環境変数を追加・変更した後は、必ず以下の手順で再デプロイ（再ビルド）を行ってください。

```powershell
cd iac
pulumi config set code-tutor-infra:app_url "https://<YOUR_DEPLOYED_DOMAIN>"
pulumi up
```

その後、Vercel ダッシュボードの **Deployments > Redeploy**（または GitHub への再 push / Vercel CLI デプロイ）を実行し、`/robots.txt`・`/sitemap.xml`・OGP メタタグに確定 URL が反映されていることを確認します。

---

## デプロイ後の管理者ユーザー作成（Turso 向け）

Turso DB に対して管理者ユーザーを作成・昇格する場合は、リポジトリルートから一時的に Turso 接続用環境変数を設定して `pnpm create:admin` を実行します（PowerShell の例）。

```powershell
# リポジトリルートで実行
$env:DATABASE_TYPE = "turso"
$env:TURSO_DATABASE_URL = "libsql://your-database.turso.io"
$env:TURSO_AUTH_TOKEN = "<YOUR_TURSO_AUTH_TOKEN>"

# 新規管理者ユーザー作成
pnpm create:admin admin@example.com "<STRONG_PASSWORD>" "Admin User"

# 既存ユーザーを管理者へ昇格する場合
# pnpm create:admin existing@example.com

# 実行後に環境変数をクリア
Remove-Item Env:DATABASE_TYPE, Env:TURSO_DATABASE_URL, Env:TURSO_AUTH_TOKEN
```

---

## リソースの削除

```powershell
# 作成した Vercel プロジェクトおよび環境変数の削除
pulumi destroy
```
