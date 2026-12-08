# Code Tutor - Vercel IaC (Pulumi Python)

本ディレクトリは、Code Tutor（Nuxt 4 / Turso / OpenAI / Stripe）の Vercel インフラを **Pulumi (Python)** で構築・管理するための IaC プロジェクトです。

---

## 構成リソース

- **Vercel Project**: Nuxt 4 互換モード（`pnpm build` / `pnpm install` / `framework: "nuxtjs"`）
- **Git 連携 (オプション)**: GitHub リポジトリとの自動デプロイ連携
- **環境変数 (`ProjectEnvironmentVariable`)**:
  - `DATABASE_TYPE` (`turso`)
  - `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` (暗号化シークレット)
  - `OPENAI_API_KEY`, `OPENAI_MODEL` (暗号化シークレット / モデル指定、デフォルト: `gpt-4o-mini`)
  - `RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL` (メール認証・通知配信および確認リンク用アプリ URL)
  - `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NUXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_PRICE_BASIC_ID`, `ENABLE_BILLING`
  - `NUXT_PUBLIC_API_KEY`
- **カスタムドメイン (`ProjectDomain`)**: オプション

---

## 前提条件

1. **Python 3.9+** がインストールされていること
2. **Pulumi CLI** がインストールされていること
   - Windows (winget): `winget install Pulumi.Pulumi`
   - macOS / Linux: `brew install pulumi` または `curl -fsSL https://get.pulumi.com | sh`
3. **Vercel アカウント & API トークン**
   - [Vercel Account Settings > Tokens](https://vercel.com/account/tokens) から Personal Access Token を発行

---

## 初期セットアップ手順

### 1. 仮想環境の作成と依存関係のインストール

```bash
# iac ディレクトリに移動
cd iac

# Python 仮想環境の作成
python -m venv venv

# 仮想環境の有効化
# Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# macOS / Linux:
# source venv/bin/activate

# 依存パッケージのインストール
pip install -r requirements.txt
```

### 2. Pulumi へのログイン

```bash
# Pulumi Cloud にログイン（推奨）
pulumi login

# またはローカルバックエンドを使用する場合
# pulumi login --local
```

### 3. スタックの選択または新規作成

```bash
# 既存スタック（dev）を選択
pulumi stack select dev

# 新規スタックを作成する場合
# pulumi stack init dev
```

### 4. Vercel API トークンと環境変数の設定

```bash
# Vercel プロバイダー認証
pulumi config set --secret vercel:apiToken "<YOUR_VERCEL_API_TOKEN>"

# チーム配下で管理する場合（個人の場合は不要）
# pulumi config set vercel:team "<YOUR_TEAM_ID_OR_SLUG>"

# Turso (LibSQL) 接続設定（必須）
pulumi config set --secret code-tutor-infra:turso_database_url "libsql://your-database.turso.io"
pulumi config set --secret code-tutor-infra:turso_auth_token "<YOUR_TURSO_AUTH_TOKEN>"

# OpenAI API 設定（AI 機能用）
pulumi config set --secret code-tutor-infra:openai_api_key "<YOUR_OPENAI_API_KEY>"
pulumi config set code-tutor-infra:openai_model "gpt-4o-mini"

# メール配信（Resend）・アプリ URL 設定（メール認証用）
pulumi config set --secret code-tutor-infra:resend_api_key "re_..."
pulumi config set code-tutor-infra:email_from "Code Tutor <no-reply@code-tutor.example.com>"
pulumi config set code-tutor-infra:app_url "https://code-tutor.example.com"

# Stripe 決済設定（オプション / 初期検証フェーズ中は enable_billing=false で課金一時停止）
pulumi config set --secret code-tutor-infra:stripe_secret_key "sk_test_..."
pulumi config set --secret code-tutor-infra:stripe_webhook_secret "whsec_..."
pulumi config set code-tutor-infra:stripe_publishable_key "pk_test_..."
# Phase 0 の欠落補完用（Phase 3 の買い切りパック課金移行時に差し替え）
pulumi config set code-tutor-infra:stripe_price_basic_id "price_..."
pulumi config set code-tutor-infra:enable_billing "false"

# GitHub リポジトリ自動連携（オプション）
# pulumi config set code-tutor-infra:github_repo "your-org/code-tutor"

# カスタムドメイン（オプション）
# pulumi config set code-tutor-infra:custom_domain "code-tutor.example.com"
```

---

## インフラのプレビューと適用

```bash
# 変更内容のドライラン（プレビュー）
pulumi preview

# インフラの構築・反映
pulumi up

# 出力値の確認
pulumi stack output
```

---

## リソースの削除

```bash
# 作成した Vercel プロジェクトおよび環境変数の削除
pulumi destroy
```
