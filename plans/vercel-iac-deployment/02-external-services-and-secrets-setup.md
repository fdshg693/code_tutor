---
type: Plan Step
status: implementing-done
---

# Step 2: 【ユーザー作業指示】外部サービス準備・Pulumi スタック初期化・シークレット投入

> [00-overview.md](00-overview.md) の Step 2。アカウント操作・トークン発行・シークレット投入を含むため、**ユーザー主導で実施する作業ステップ**。Step 1 のコミット完了後に実施し、完了したらエージェントへ「Step 2 完了」と報告して Step 3 へ進む。

## やること

Vercel へのデプロイに必要な外部サービス（Vercel / Turso / GitHub / Resend、および任意の OpenAI / PostHog / カスタムドメイン）を準備し、ユーザーのローカル端末（PowerShell）で Pulumi バックエンド選択・`dev` スタック初期化・暗号化シークレット設定（`pulumi config set --secret`）を完了させる。

## 読むべきファイル・実行推奨Grep

**設定手順・キー名を確認するため（優先度: 高）**

- 読む: `iac/README.md` — Pulumi ログイン・スタック初期化・`pulumi config set` のコマンド一覧
- 読む: `iac/__main__.py` — 各設定キー（`config_key`）と環境変数名（`key`）の対応表
- 読む: `iac/Pulumi.dev.yaml` — `dev` スタックの既存デフォルト設定（`project_name: code-tutor-dev`, `enable_billing: "false"` 等）

**外部サービスの仕様・運用方針を確認するため（優先度: 中）**

- 読む: `.env.example` — 各サービス（Turso / OpenAI / Resend / PostHog / Zenn / Waitlist）のキー形式と未設定時の挙動
- 読む: `.agents/rules/iac-vercel.md` — シークレット管理方針（平文コミット禁止・`--secret` 必須）

## 触るファイル

### 新規

- （なし。Pulumi のバックエンド状態は Pulumi Cloud またはローカルバックエンド側へ保存される）

### 変更

- `iac/Pulumi.dev.yaml` — ユーザーがローカルで `pulumi config set` / `pulumi config set --secret` を実行した結果（`encryptionsalt`、暗号化済み `secure:` 値、および非シークレット設定値）が自動反映される

## 決定事項・注意点／落とし穴

### ユーザー作業チェックリスト（上から順に実施）

#### A. 外部サービスの準備（必須）

1. **Vercel API Token の発行**
   - [Vercel Account Settings > Tokens](https://vercel.com/account/tokens) から Personal Access Token を作成して控える。
   - チームアカウント配下に作る場合は、Vercel の Team ID または Team Slug も控える（個人アカウントなら不要）。
2. **Turso データベースの作成（Vercel では SQLite 不可のため必須）**
   - Turso ダッシュボードまたは `turso` CLI で検証用 DB（例: `code-tutor-dev`）を作成し、以下 2点を取得する。
     - `TURSO_DATABASE_URL`（`libsql://...turso.io` 形式）
     - `TURSO_AUTH_TOKEN`（読み書き権限付きトークン）
   - ※テーブルスキーマは初回接続時にアプリ側（`TursoAdapter`）が自動作成するため、手動 SQL 実行は不要。
3. **GitHub リポジトリの作成と push（自動デプロイを使う場合は必須）**
   - **公開範囲は Private リポジトリを強く推奨**する（現 `main` には `admin_cookies.txt`, `cookies.txt`, `test_*_cookies.txt`, `reset-admin-password.cjs` 等の検証用ファイルが Git 追跡されているため、Public 公開する場合は事前にこれらを Git 管理から除外・確認すること）。
   - Step 1 の修正がコミットされていることを確認したうえで、GitHub リポジトリを `origin` に登録し `main` ブランチを push する：
     - `git remote add origin https://github.com/<owner>/<repo>.git`
     - `git push -u origin main`
   - リポジトリ識別子（`<owner>/<repo>` 形式）を控える。
   - Vercel ダッシュボード側で、対象 GitHub リポジトリへアクセスできるよう **Vercel GitHub App をインストール・許可**しておく。

#### B. 外部サービスの準備（推奨・任意）

4. **Resend（メール認証送信用・推奨）**
   - Resend で API キー（`re_...`）を発行する。
   - 独自ドメイン未設定の初期検証中は `email_from` をデフォルト（`Code Tutor <onboarding@resend.dev>`）のままにしてテスト送信可能（Resend 登録メアド宛のみ）。独自ドメインがある場合は DNS（DKIM/SPF）設定後に `no-reply@<domain>` を設定する。
5. **OpenAI API キー（AI 採点の本番動作用・任意）**
   - 実 AI 採点（`gpt-6-luna`）を動かす場合は `OPENAI_API_KEY` を準備する。未設定でもモック応答（クォータ非消費）で動作確認可能。
6. **PostHog / 外部購入意向リンク / カスタムドメイン（任意）**
   - アクセス解析を有効にする場合は PostHog の Project API Key（`phc_...`）。EU リージョン等を使う場合は `posthog_host` も控える。
   - WTP 計測 CTA を表示する場合は Zenn 本 URL（`zenn_book_url`）や事前登録フォーム URL（`waitlist_url`）。
   - カスタムドメインを使う場合はドメイン名（`custom_domain`）。

#### C. Pulumi バックエンド選択・スタック初期化・設定値投入（PowerShell で実行）

7. **Pulumi バックエンドの選択（推奨: Pulumi Cloud）**
   - `cd c:\C\code_tutor\iac` へ移動して実行する。
   - **推奨（Pulumi Cloud 無料枠）**: `pulumi login`（ブラウザ認証でログイン。暗号化鍵管理が不要で、`Pulumi.dev.yaml` を安全に Git 管理できる）。
   - **ローカルのまま使う場合**: `pulumi login --local` のまま続行する（後述のパスフレーズ管理と Git コミット方針に注意）。
8. **`dev` スタックの初期化**
   - `pulumi stack init dev`（既に作成済みなら `pulumi stack select dev`）を実行する。
9. **設定値の投入（PowerShell 実行用コマンド例・シークレットは必ず `--secret`）**
   - **必須設定**:
     - `pulumi config set --secret vercel:apiToken "<YOUR_VERCEL_API_TOKEN>"`
     - （チーム配下のみ）`pulumi config set vercel:team "<YOUR_TEAM_ID_OR_SLUG>"`
     - `pulumi config set --secret code-tutor-infra:turso_database_url "libsql://<your-db>.turso.io"`
     - `pulumi config set --secret code-tutor-infra:turso_auth_token "<YOUR_TURSO_AUTH_TOKEN>"`
     - `pulumi config set code-tutor-infra:github_repo "<owner>/<repo>"`（GitHub 連携を使う場合）
   - **推奨・任意設定（必要なものだけ実行）**:
     - `pulumi config set --secret code-tutor-infra:openai_api_key "<YOUR_OPENAI_API_KEY>"`
     - `pulumi config set --secret code-tutor-infra:resend_api_key "re_..."`
     - `pulumi config set code-tutor-infra:email_from 'Code Tutor <no-reply@example.com>'`（※PowerShell では `<...>` がリダイレクト演算子扱いになるため**必ずシングルクォートまたはダブルクォートで囲む**）
     - `pulumi config set code-tutor-infra:posthog_key "phc_..."`
     - `pulumi config set code-tutor-infra:posthog_host "https://eu.i.posthog.com"`（既定の `https://us.i.posthog.com` 以外を使う場合）
     - `pulumi config set code-tutor-infra:zenn_book_url "https://zenn.dev/..."`
     - `pulumi config set code-tutor-infra:waitlist_url "https://tally.so/r/..."`
     - `pulumi config set code-tutor-infra:custom_domain "dev.example.com"`
   - ※`code-tutor-infra:app_url` はカスタムドメインが決まっている場合のみここで設定。Vercel 既定ドメイン（`*.vercel.app`）を使う場合は Step 3 で初回 URL が確定してから設定する。
   - ※`enable_billing` は初期検証フェーズ中のため `"false"` のまま変更しない。

| 決定・注意点 | 理由 |
| --- | --- |
| トークンや API キーはチャット欄に貼らず、ユーザー自身の端末で直接 `pulumi config set --secret` を実行する | 会話ログや履歴への機密情報流出を防ぐため |
| Pulumi Cloud（`pulumi login`）で暗号化した `iac/Pulumi.dev.yaml` は Git コミットしてよいが、ローカルバックエンド（`--local`）で作成した `encryptionsalt` + `secure:` 値は後から Pulumi Cloud へ切り替えると復号不能になる | バックエンドごとに暗号化鍵が異なるため、最初にバックエンドを決めてからスタック初期化する。`--local` を使う場合はパスフレーズを安全なパスワードマネージャへ保管し、`Pulumi.dev.yaml` を他端末と共有しない |
| `github_repo` を設定する場合、事前に Vercel 側へ GitHub App が連携されていないと `pulumi up` 時にリポジトリ参照エラーになる | Vercel API の仕様上、Git 連携プロジェクト作成時に GitHub App のアクセス権限チェックが走るため |

## ルール更新ポイント

- なし（既存の `.agents/rules/iac-vercel.md` の規約に従って運用する）。

## 進め方

- **実行主体**: ユーザーが上記のチェックリスト A → B → C の順に実施する。詰まった箇所やエラーがあればエージェントへ相談し、設定完了後に「Step 2 完了（設定した任意項目の有無のみ共有、実キー値は共有不要）」と報告する。
- **TODO化**: (1) 外部サービス準備と Private GitHub リポジトリへの push（A〜B）、(2) Pulumi バックエンド選択・`dev` スタック初期化（C-7〜8）、(3) PowerShell での `pulumi config set` による必須・任意設定の投入（C-9）、の 3項目で進める。

## 実行中に判明した変更

- **Pulumi バックエンド**: ローカルバックエンド（`--local` / `encryptionsalt` パスフレーズ暗号化）で `dev` スタックを初期化し、シークレットはすべて `secure:` 暗号化済みで `iac/Pulumi.dev.yaml` へ保存した。
- **設定済み・省略項目**: `vercel:apiToken`, `turso_database_url`, `turso_auth_token`, `github_repo`（`fdshg693/code_tutor`）, `openai_api_key`, `resend_api_key`, `email_from`（`Code Tutor <onboarding@resend.dev>`）を設定。任意項目（`posthog_key`, `posthog_host`, `zenn_book_url`, `waitlist_url`, `custom_domain`）は初期検証では省略した。
