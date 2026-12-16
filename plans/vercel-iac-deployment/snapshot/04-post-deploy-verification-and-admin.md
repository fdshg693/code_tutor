---
type: Plan Step
status: ready
---

# Step 4: 【共同作業】デプロイ後スモーク検証と管理者ユーザー作成

> [00-overview.md](00-overview.md) の Step 4。Step 3 の初回デプロイおよび `APP_URL` 反映完了が前提。

## やること

Vercel に公開されたアプリに対して主要導線・Turso スキーマ自動初期化・SEO/OGP・セキュリティヘッダーのスモーク検証を実施し、必要に応じて Turso DB 向けに初回管理者ユーザーを作成する。最後に `dev` から `prod` スタックを展開する際の引き継ぎ条件を整理して完了記録を残す。

## 読むべきファイル・実行推奨Grep

**検証対象と管理者作成スクリプトを確認するため（優先度: 高）**

- 読む: `server/utils/db/turso-adapter.ts` — 初回接続時の `initSchema()` 自動実行とリトライ挙動の確認
- 読む: `scripts/create-admin.ts` — `pnpm create:admin` の引数仕様と、`dotenv` 非読み込みのため環境変数を明示渡しする必要があることの確認
- 読む: `nuxt.config.ts` — 本番時の `Content-Security-Policy`、`X-Robots-Tag: noindex, nofollow`、`/ogp.png` の `Cross-Origin-Resource-Policy: cross-origin` 設定の確認

**主要ルートと未ログイン体験の仕様を確認するため（優先度: 中）**

- 読む: `server/routes/robots.txt.ts`, `server/routes/sitemap.xml.ts` — `APP_URL` 反映後の期待出力確認

## 触るファイル

### 新規

- `plans/vercel-iac-deployment/progress/99-completion.md` — 全ステップ完了時の完了記録（検証結果・確定した公開 URL 構成・判明事項の記録）

### 変更

- （原則なし。スモーク検証でバグや CSP ブロック等が見つかった場合のみ、該当ファイルへ最小修正を行う）

## 決定事項・注意点／落とし穴

### デプロイ後スモーク検証チェックリスト

1. **基本表示・SEO / OGP 確認（エージェントまたはユーザー）**
   - トップページ（`/`）が HTTP 200 で表示され、コンソールエラー・CSP 違反がないこと。
   - `/robots.txt` と `/sitemap.xml` に `http://localhost:3000` ではなく確定した `APP_URL` が出力されていること。
   - `/ogp.png` および `/favicon.ico` が取得でき、`Cross-Origin-Resource-Policy: cross-origin` が付与されていること。
   - `/login`, `/admin` 等に `X-Robots-Tag: noindex, nofollow` が付与されていること。
2. **ゲスト体験導線の確認**
   - 未ログイン状態でレビュー演習一覧・開放ケース（1〜2件）の差分閲覧・レビュー入力ができること。
3. **DB（Turso）・認証・メール確認（ユーザー中心）**
   - 新規ユーザー登録を実行し、Turso への書き込み（初回スキーマ自動作成含む）が成功すること。
   - Resend 設定済みの場合は確認メールが届き、リンク先が正しい `APP_URL` かつメール認証が完了すること。
   - ログイン後にセッション Cookie（`Secure` 属性付き）が維持されること。
4. **AI 採点・課金フラグ・解析確認**
   - ログイン後にレビュー採点が動作すること（`OPENAI_API_KEY` 設定時は `gpt-6-luna` 応答、未設定時はモック応答）。
   - `ENABLE_BILLING=false` のためアプリ内課金 UI / API が遮断されていること。
   - PostHog キー設定時はネットワーク送信が CSP にブロックされず通ること。
5. **管理者ユーザー作成（ユーザー端末・PowerShell で実行・必要時）**
   - `scripts/create-admin.ts` は `.env` を自動読込しないため、リポジトリルート（`c:\C\code_tutor`）の PowerShell で一時環境変数をセットして実行し、終了後に必ず環境変数を削除する：
     - `$env:DATABASE_TYPE="turso"; $env:TURSO_DATABASE_URL="libsql://<your-db>.turso.io"; $env:TURSO_AUTH_TOKEN="<YOUR_TURSO_AUTH_TOKEN>"`
     - 新規作成: `pnpm create:admin <email> "<password>" "Admin User"`
     - 既存ユーザー昇格: `pnpm create:admin <email>`
     - 実行後の後片付け: `Remove-Item Env:DATABASE_TYPE, Env:TURSO_DATABASE_URL, Env:TURSO_AUTH_TOKEN`

| 決定・注意点 | 理由 |
| --- | --- |
| Turso 向けの `pnpm create:admin` は必ずユーザー端末で一時環境変数を指定して実行し、実行後に `Remove-Item Env:...` でクリアする | `scripts/create-admin.ts` が `process.env` を直接参照するため。ローカル SQLite（`data/users.db`）への誤作成を防ぎ、同一シェルに認証トークンを残さないため |
| `dev` 環境のスモーク検証がすべて通ってから、必要に応じ `prod` スタック（別 Turso DB・本番ドメイン・本番 Resend ドメイン）を同じ手順（Step 2〜4）で展開する | 検証用データと本番データの混在を防ぎ、安全に本番移行するため |

## ルール更新ポイント

- なし（Step 3 までに必要なルール追記が完了している前提。スモーク検証で新たな Vercel 本番制約が見つかった場合のみ `.agents/rules/iac-vercel.md` へ追記する）。

## 進め方

- **実行主体**: 公開 URL に対する HTTP/SEO/ヘッダー確認はエージェント（またはユーザー）が実施し、実メールアドレスを使った登録・認証メール受信・管理者ユーザー作成はユーザーが実施する。
- **TODO化**: (1) SEO/OGP/ヘッダーとゲスト導線のスモーク確認、(2) ユーザー登録・Turso 疎通・認証・AI 採点の確認、(3) 必要に応じた Turso 向け管理者ユーザー作成、(4) 完了記録（`progress/99-completion.md`）作成と概要ステータス更新、の 4項目で進める。
