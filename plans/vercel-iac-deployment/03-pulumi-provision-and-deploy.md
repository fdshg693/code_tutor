---
type: Plan Step
status: implementing-in-progress
---

# Step 3: 【共同作業】Pulumi プレビュー・プロビジョニング実行・初回デプロイ・`APP_URL` 確定

> [00-overview.md](00-overview.md) の Step 3。Step 1 および Step 2 の完了が前提。

## やること

`iac/` で `pulumi preview` を実行して作成されるリソース一覧と環境変数構成を確認し、ユーザー承認のうえで `pulumi up` を実行して Vercel プロジェクトおよび環境変数を構築する。その後、初回デプロイを実施して公開 URL を確定させ、必要に応じて `app_url` を Pulumi へ反映・再デプロイする。

## 読むべきファイル・実行推奨Grep

**プロビジョニング対象と設定状態を確認するため（優先度: 高）**

- 読む: `iac/__main__.py` — 作成されるリソース（`vercel.Project`, `vercel.ProjectEnvironmentVariable`, `vercel.ProjectDomain`）と `pulumi.export` 出力値の確認
- 読む: `iac/Pulumi.dev.yaml` — 設定済みキー一覧（シークレットは暗号化済みのためキー存在確認のみ）
- 読む: `nuxt.config.ts` — `APP_URL` や `runtimeConfig` の各環境変数がビルド時評価される構造と再デプロイ要否の確認

## 触るファイル

### 新規

- （なし）

### 変更

- `iac/Pulumi.dev.yaml` — 初回公開 URL 確定後に `code-tutor-infra:app_url` を反映（カスタムドメイン未指定の場合）
- `iac/__main__.py` — `pulumi preview` / `pulumi up` 実行時にプロバイダー仕様差分（`pulumiverse-vercel` の引数変更等）が見つかった場合のみ最小修正

## 決定事項・注意点／落とし穴

| 決定・注意点 | 理由 |
| --- | --- |
| `dev` スタックはローカルバックエンド（パスフレーズ暗号化）で初期化済みのため、`pulumi preview` / `pulumi up` 実行時はパスフレーズ入力（または `PULUMI_CONFIG_PASSPHRASE`）が必要 | Step 2 でローカルバックエンドを選択したため。カスタムドメイン未設定のため、初回デプロイ後に確定した `*.vercel.app` を `app_url` へ設定する |
| `pulumi up` の前に必ず `pulumi preview` を実行し、作成予定リソース（Project 1件・設定済み環境変数群・任意で Custom Domain）と `managed_env_vars` に意図しない漏れ・余計な削除がないか確認する | 外部クラウドへの破壊的変更や設定ミスを事前に防ぐため |
| GitHub 連携（`github_repo` 設定済み）の場合、`pulumi up` でプロジェクト作成後に GitHub への push または Vercel ダッシュボードからの初回デプロイ（ユーザー操作）でビルドを起動する | プロジェクト作成直後は自動で初回ビルドが走らない場合があるため |
| GitHub 連携を使わない場合は、Vercel CLI（`vercel link` → `vercel deploy --prod`）で初回デプロイする選択肢も許容する | まずは最小手順で疎通確認したい場合のフォールバックとして有効なため |
| 初回デプロイで確定した URL（例: `https://code-tutor-dev.vercel.app` またはカスタムドメイン）を `pulumi config set code-tutor-infra:app_url "https://..."` で設定し、再度 `pulumi up` → 再デプロイを行う | `nuxt.config.ts` の `runtimeConfig.appUrl` / `runtimeConfig.public.appUrl` / `og:url` / `og:image` はすべてビルド時評価のため、URL 確定後の再ビルドを挟まないと `/robots.txt`・`/sitemap.xml`・OGP に `http://localhost:3000` が残るため |
| カスタムドメインを設定した場合は、Vercel ダッシュボードに表示される DNS レコード（A / CNAME）をユーザー側でドメイン管理サービスへ登録し、SSL 証明書発行完了を待つ | DNS 反映は外部ドメインレジストラ側のユーザー操作が必要なため |
| Vercel ビルドログで `packageManager: "pnpm@11.15.0"` や `bcrypt` 等のネイティブ依存に起因するエラーが出た場合、ログを確認して Node バージョン設定やビルド設定を切り分ける | ローカル（Windows）と Vercel（Linux）でネイティブモジュールビルド環境が異なるため |

## ルール更新ポイント

- `.agents/rules/iac-vercel.md`（必要時のみ追記）: `pulumi up` や Vercel 初回ビルド時に判明したプロバイダー／ビルド固有の制約（Node バージョン指定等）があれば追記する。

## 進め方

- **実行主体**: `pulumi preview` / `pulumi up` の実行とログ確認はエージェントが主導し、`pulumi up` の適用承認・Vercel ダッシュボード上の GitHub 連携確認・初回デプロイ起動や DNS 設定はユーザーが担当する。
- **TODO化**: (1) `pulumi preview` 実行と差分確認、(2) ユーザー承認後の `pulumi up` 実行と `pulumi stack output` 確認、(3) 初回デプロイ実行・ビルド成功確認、(4) 確定 URL の `app_url` 反映→`pulumi up`→再デプロイ、の 4項目で進める。

## 実行中に判明した変更

- **`pulumi preview` 実行時**: `uv venv` で作成した仮想環境に `pip` が含まれず `No module named pip` で失敗したため、`iac/venv` へ `pip` を追加し、`.agents/rules/iac-vercel.md` / `iac/README.md` に `uv venv --seed` を追記した。
- **`pulumi up` 実行時**: Private リポジトリでの Vercel GitHub App 連携が `repo_not_found` となったため、[02b-public-repo-sanitization.md](02b-public-repo-sanitization.md) を実施して履歴クリーン化・Public 公開したうえで `pulumi up` を完了した（`project_id`: `prj_6Uv1bJTj3asLXyqKoppxIAVHUDoD`）。
- **初回デプロイ確定 URL**: `https://code-tutor-dev.vercel.app` で初回デプロイ成功を確認し、`code-tutor-infra:app_url` を設定して `env-app-url` を `pulumi up` 済み。
