---
type: Plan
status: implementing-in-progress
---

## 実装ステータス

- [x] [01-iac-local-prep-and-build-check.md](01-iac-local-prep-and-build-check.md) — 【エージェント主導】ローカル IaC 環境構築（`iac/venv`）・設定テンプレート整備・`sqlite-adapter` 遅延ロード修正・Vercel プリセット事前ビルド検証
- [x] [02-external-services-and-secrets-setup.md](02-external-services-and-secrets-setup.md) — 【ユーザー作業指示】外部サービス準備（Vercel / Turso / GitHub / Resend 等）と Pulumi スタック初期化・シークレット投入
- [x] [02b-public-repo-sanitization.md](02b-public-repo-sanitization.md) — 【エージェント主導】センシティブ情報・Git 全履歴クリーン化と GitHub リポジトリの Public 公開
- [ ] [03-pulumi-provision-and-deploy.md](03-pulumi-provision-and-deploy.md) — 【共同作業】`pulumi preview` / `pulumi up` による Vercel リソース構築・初回デプロイ・`APP_URL` 確定反映
- [ ] [04-post-deploy-verification-and-admin.md](04-post-deploy-verification-and-admin.md) — 【共同作業】デプロイ後スモーク検証（DB 自動初期化・SEO/OGP・主要導線）と管理者ユーザー作成

# Vercel IaC (Pulumi Python) デプロイ実行プラン - 概要

> `iac/`（Pulumi Python + `pulumiverse-vercel`）を用いて、Code Tutor（Nuxt 4 / Turso / OpenAI / Resend / PostHog）を Vercel へ初回デプロイ・稼働確認するまでの実行プラン。ユーザー側の外部サービス準備・シークレット投入と、エージェント側の環境整備・事前修正・検証・実行支援を明示的に分担する。

## 要件

- `iac/` の Python 仮想環境（`iac/venv`）と依存パッケージを整備し、`Pulumi.dev.yaml` / `Pulumi.prod.yaml` のプレースホルダー不備および `iac/README.md` の環境変数ドキュメント差分を解消する。
- Vercel サーバーレス起動時のクラッシュを防ぐため、`DATABASE_TYPE=turso` 時に `sqlite-adapter` / `better-sqlite3` が即時ロードされないよう DB ファクトリを修正し、`NITRO_PRESET=vercel` でのビルド成功を事前確認する。
- ユーザー向けに、Vercel・Turso・GitHub（Private 推奨・push 前チェック含む）・Resend（および任意で OpenAI・PostHog・カスタムドメイン）の事前準備から、PowerShell 用の `pulumi config set --secret` コマンドまで完結した作業指示を提供する。
- `pulumi preview` → `pulumi up` により Vercel プロジェクトと環境変数を構築し、GitHub 連携または手動デプロイで初回公開 URL を立ち上げ、`APP_URL` を確定反映して再デプロイする。
- デプロイ後に Turso スキーマ自動初期化・主要ページ/API・SEO ルート（`/robots.txt`, `/sitemap.xml`, `/ogp.png`）を検証し、必要に応じて Turso 向けに管理者ユーザーを作成する。

## 実装ステップ

1. [01-iac-local-prep-and-build-check.md](01-iac-local-prep-and-build-check.md) — 【エージェント主導】`iac/venv` 作成・依存インストール、`Pulumi.*.yaml` / `iac/README.md` 整備、`sqlite-adapter` 遅延ロード修正、`pnpm typecheck` & `NITRO_PRESET=vercel` ビルド確認、Step 1 変更のコミット準備
2. [02-external-services-and-secrets-setup.md](02-external-services-and-secrets-setup.md) — 【ユーザー作業指示】Vercel API Token・Turso DB・GitHub リポジトリ作成 & push 前チェック・Resend（および任意で OpenAI / PostHog / カスタムドメイン）の準備、Pulumi バックエンド選択・スタック初期化・PowerShell でのシークレット投入
2b. [02b-public-repo-sanitization.md](02b-public-repo-sanitization.md) — 【エージェント主導】現行ツリーおよび Git 全履歴から Cookie ファイル群・管理者パスワードリセットスクリプト・不要ファイル・暗号化シークレット入り `iac/Pulumi.dev.yaml` を完全除去し、`.gitignore` / テンプレート整備後に GitHub リポジトリを Public 公開
3. [03-pulumi-provision-and-deploy.md](03-pulumi-provision-and-deploy.md) — 【共同作業】`pulumi preview` 検証、`pulumi up` 実行、Vercel GitHub App 連携承認または初回デプロイ、確定した公開 URL を `app_url` として反映・再デプロイ
4. [04-post-deploy-verification-and-admin.md](04-post-deploy-verification-and-admin.md) — 【共同作業】Turso 初回スキーマ作成・公開サイトのスモーク検証（トップ・ゲスト体験・認証・AI 採点・SEO/OGP・セキュリティヘッダー）および PowerShell での管理者ユーザー作成

## 主要な決定事項

| 決定 | 理由 |
| --- | --- |
| 最初は `dev` スタック（検証用環境）から構築し、疎通確認後に必要なら `prod` スタックを展開する | 初回の Vercel GitHub App 連携・`APP_URL` 確定・Turso 接続確認を低リスクで切り分けるため |
| Step 1 で `database-factory.ts` / `sqlite-adapter.ts` を `DATABASE_TYPE=turso` 時に `better-sqlite3` をロードしない構成へ修正し、`NITRO_PRESET=vercel` でローカル事前ビルド検証を行う | 現行コードはトップレベルで `new SQLiteAdapter()` が即時実行されるため、Vercel Lambda でネイティブ依存エラーによる起動クラッシュを起こすリスクが高いため |
| `iac/venv` の作成・管理は `uv`（`ALWAYS.md` 規約）を使用し、`Pulumi.yaml` の `virtualenv: venv` と整合させる | 本環境の Python 管理規約（`uv` 必須）と Pulumi の仮想環境自動検出を両立させるため |
| `Pulumi.dev.yaml` / `Pulumi.prod.yaml` の空の `vercel:apiToken: secure: ""` を除去し、Step 1 変更をコミットした後に Step 2 の GitHub push へ進む | 空文字の `secure: ""` は Pulumi の復号エラー原因になり、Step 1 の修正（特に `sqlite-adapter` 修正）が push されないと Vercel ビルドに反映されないため |
| GitHub リポジトリはセンシティブ情報（Cookie 群・`reset-admin-password.cjs`・`iac/Pulumi.dev.yaml`）を全履歴から完全除去したうえで **Public** 公開する | 当初は Private リポジトリ想定だったが、Step 3 の `pulumi up` で Private リポジトリに対する Vercel GitHub App 連携が `repo_not_found` で解消できなかったため、履歴クリーン化後に Public 公開する方針へ変更（Step 2b 追加） |
| 初期検証フェーズのデプロイでは `ENABLE_BILLING=false` を維持し、Stripe 系キーは未設定（省略）のまま進める | `always.md` 規約により法務 4ページ整備前の課金解放は禁止されており、`iac/__main__.py` は未設定変数を自動スキップする設計のため |
| シークレット値はチャットや Git に平文で出さず、ユーザーがローカル端末（PowerShell）で `pulumi config set --secret` を実行する | 機密情報の漏洩防止および `.agents/rules/iac-vercel.md` の平文コミット禁止規約を遵守するため |
| `APP_URL` ほか環境変数の確定・変更時は `pulumi up` の後に必ず再デプロイ（再ビルド）を行う | `nuxt.config.ts` の `runtimeConfig`（`appUrl`, `public.appUrl`, `og:url`, `og:image` 等）はビルド時評価されるため、環境変数変更だけでは `/robots.txt`・`/sitemap.xml`・OGP に反映されないため |

## 変更/新規ファイル一覧

（各ファイルの役割・読むべき既存ファイルは各ステップを参照）

### 新規

- `plans/vercel-iac-deployment/progress/99-completion.md` — 全ステップ完了時の完了記録（Step 4 で作成）
- （※`iac/venv/` は `.gitignore` 対象のため Git 管理外）

### 変更

- `server/utils/db/database-factory.ts` — `DATABASE_TYPE=turso` 時に `sqlite-adapter`（`better-sqlite3`）をトップレベル読み込みしない遅延初期化・動的 import 化（Step 1）
- `server/utils/db/sqlite-adapter.ts` — モジュールロード時の `new SQLiteAdapter()` 即時実行を廃止し、必要時のみインスタンス化（Step 1）
- `iac/Pulumi.dev.yaml` — 空の `vercel:apiToken: secure: ""` 削除、Phase 2 環境変数コメント追記（Step 1）、暗号化設定値・確定 `app_url` 反映（Step 2〜3）
- `iac/Pulumi.prod.yaml` — 空の `vercel:apiToken: secure: ""` 削除、Phase 2 環境変数コメント追記（Step 1）
- `iac/README.md` — `uv` による仮想環境構築、PowerShell でのコマンド例、Phase 2 環境変数（`posthog_key`, `posthog_host`, `zenn_book_url`, `waitlist_url`）、再デプロイ・`create:admin` 手順の追記（Step 1）
- `iac/__main__.py` — `pulumi preview` / `pulumi up` でプロバイダー仕様差分が出た場合のみ最小修正（Step 3・条件付き）
- `.agents/rules/iac-vercel.md` — `uv` 仮想環境運用・環境変数変更時の再デプロイ必須・`DATABASE_TYPE=turso` 時のネイティブ依存回避に関する注記追記（Step 1・必要に応じ Step 3）

## ルール更新ポイント

- `.agents/rules/iac-vercel.md`（Step 1 追記・必要時 Step 3 追記）: `iac/venv` の `uv` 構築、`nuxt.config.ts` のビルド時評価により環境変数（特に `APP_URL` や `runtimeConfig` 参照値）変更時は原則再デプロイが必要である旨、およびサーバーレス実行時に `better-sqlite3` をロードしない DB アダプタ設計規約を追記する。

## 進め方

- **実行主体**: Step 1 はエージェント単独で実施し、完了後にコミット可能な状態まで整える。Step 2 はユーザーが外部サービス準備・GitHub push・Pulumi シークレット投入を行い、完了報告後にエージェントへ引き継ぐ。Step 3〜4 はコマンド実行・検証をエージェントが主導し、`pulumi up` 承認・Vercel ダッシュボード操作・実メール確認・管理者作成はユーザーが担当する。
- **TODO化**: 各ステップファイル単位で順に完了させ、1ステップ終了ごとに概要の「実装ステータス」と各ステップの `status` を更新する。Step 2 のユーザー作業中は中断・再開前提とし、設定済み項目を確認してから Step 3 へ進む。

## 実行中に判明した変更

- **Step 3 着手時**: `uv venv` で作成した仮想環境に `pip` が含まれず `pulumi preview` が失敗したため、`iac/venv` へ `pip` を追加し、`.agents/rules/iac-vercel.md` / `iac/README.md` へ `uv venv --seed` を追記する方針とした。
- **Step 3 `pulumi up` 実行時**: Private リポジトリでの Vercel GitHub App 連携が `repo_not_found` で解消できなかったため、[02b-public-repo-sanitization.md](02b-public-repo-sanitization.md) を追加し、センシティブ情報と Git 履歴を完全クリーン化したうえで Public リポジトリへ公開する方針へ変更した（本ファイルの「実装ステータス」「実装ステップ」「主要な決定事項」を更新）。
