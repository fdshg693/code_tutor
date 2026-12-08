---
type: Plan Step
status: implementing-done
---

# Step 1: SEO 基本設定・静的アセットとアクセス解析基盤の導入

> [00-overview.md](00-overview.md) の Step 1。Phase 1 未完了でも先行着手可能。

## やること

Nuxt アプリ全体および主要ページに SEO 基本設定（`lang="ja"`, `useSeoMeta`/`useHead`, OGP, Twitter Card, 動的 `robots.txt` / `sitemap.xml`, `favicon.ico`, シェア用 OGP 画像, 管理・認証系 `X-Robots-Tag: noindex, nofollow`）を整備し、本番・開発双方の CSP と整合する形で PostHog（`posthog-js`）ベースのアクセス解析基盤・単体テスト・IaC 環境変数を導入する。

## 読むべきファイル・実行推奨Grep

**既存設定・セキュリティ制約を確認するため（優先度: 高）**

- 読む: `nuxt.config.ts` — `app.head`、`runtimeConfig.public`、および本番・開発それぞれの `routeRules`（`Content-Security-Policy`、`Referrer-Policy`、`Cross-Origin-Resource-Policy`）の現状把握
- 読む: `package.json` — 既存依存関係と `pnpm` スクリプト構成
- 読む: `iac/__main__.py` — Pulumi での環境変数定義フォーマット（`env_definitions`、`sensitive` フラグ、`targets`）
- 読む: `.env.example` — 環境変数テンプレートのセクション構成と `APP_URL` 定義

**既存ページ・テスト規約を確認するため（優先度: 中）**

- 読む: `pages/index.vue` — トップページのコピー・構成（OGP タイトル／説明文との整合確認）
- 読む: `layouts/default.vue` — 共通レイアウト構成とフッター表記
- Grep: `useHead|useSeoMeta` — 既存ページで既にヘッド設定を入れている箇所が無いか確認
- Grep: `test/unit/composables/` — 既存の composable 単体テストの書き方とモック規約を確認

**規約を確認するため（優先度: 低）**

- 読む: `.agents/rules/pages-routing.md` — ページ規約と追記箇所の確認
- 読む: `.agents/rules/architecture.md` — アーキテクチャ規約と追記箇所の確認
- 読む: `.agents/rules/iac-vercel.md` — Vercel 環境変数管理の規約確認

## 触るファイル

### 新規

- `public/favicon.ico` — ブランドアイコン（`CodeTutor` ロゴに合わせた軽量ファビコン）
- `public/ogp.png` — X / Zenn シェア用の OGP カード画像（1200x630px、AI コードレビュー演習の訴求を明示）
- `server/routes/robots.txt.ts` — `runtimeConfig.public.appUrl` から `Sitemap:` URL を動的生成し、`/admin`, `/profile`, `/login`, `/register`, `/verify-email`, `/subscription` のクロールを抑止する Nitro サーバールート
- `server/routes/sitemap.xml.ts` — 公開ルート（`/` および Phase 1 追加後の公開ケース URL）を絶対 URL の XML で返す Nitro サーバールート
- `composables/useAnalytics.ts` — ページビュー・カスタムイベント送信を抽象化する composable（未設定時・SSR 時は完全 no-op）
- `plugins/analytics.client.ts` — クライアント起動時に `posthog-js` を初期化し（Cookie 非使用・autocapture 無効）、ルート遷移・UTM パラメータ取得をフックする Nuxt プラグイン
- `test/unit/composables/useAnalytics.test.ts` — `useAnalytics` の未設定時 no-op 挙動・イベントペイロード正規化の単体テスト
- `test/unit/server/seo-routes.test.ts` — `robots.txt.ts` / `sitemap.xml.ts` の出力内容と `APP_URL` 反映の単体テスト

### 変更

- `package.json` — `pnpm add posthog-js` でアクセス解析 SDK を追加（`pnpm-lock.yaml` も同期更新）
- `nuxt.config.ts` — `app.head`（`htmlAttrs: { lang: 'ja' }`、デフォルト title/description、OGP/Twitter Card、favicon）、`runtimeConfig.public`（`appUrl`（`APP_URL` フォールバック）、`posthogKey`, `posthogHost`）、本番・開発双方の `routeRules` CSP 調整、`/ogp.png`・`/favicon.ico` の `Cross-Origin-Resource-Policy: cross-origin` 例外、および管理・認証・課金ページ（`/admin/**`, `/profile/**`, `/login`, `/register`, `/verify-email`, `/subscription`）への `X-Robots-Tag: noindex, nofollow` 付与
- `pages/index.vue` — `useSeoMeta` / `useHead` によるトップページ固有のタイトル・説明文・canonical URL 設定
- `.env.example` — `NUXT_PUBLIC_POSTHOG_KEY`, `NUXT_PUBLIC_POSTHOG_HOST` の追記（`APP_URL` は既存定義を正本として流用）
- `iac/__main__.py` — 上記の公開環境変数を `env_definitions` へ追加（`is_secret=False`, `sensitive=False`）
- `.agents/rules/pages-routing.md` — SEO / `useSeoMeta` 設定規約と `X-Robots-Tag: noindex, nofollow` 対象ルートの追記
- `.agents/rules/architecture.md` — アクセス解析（`useAnalytics`）の非 PII 原則・Cookie 非使用・未設定時 no-op 規約の追記
- `.agents/rules/iac-vercel.md` — 管理対象環境変数リストへの PostHog 用公開変数の追記

## 決定事項・注意点／落とし穴

| 決定・注意点 | 理由 |
| --- | --- |
| アクセス解析は PostHog（`posthog-js`）を第一選択として確定し、`persistence: 'memory'`・`autocapture: false`・セッションリプレイ無効で初期化する | 無料枠でファネル分析ができ、Phase 3 のプライバシーポリシー整備前でも Cookie 非使用・意図しないフォーム入力値収集ゼロで安全に運用できるため |
| `nuxt.config.ts` の**本番・開発両方**の `routeRules` CSP（`connect-src` および必要に応じて `script-src`）へ PostHog のホストドメインを最小権限で許可追加する | `nuxt.config.ts` は本番と開発で別々の `routeRules` を持っており、片方だけ更新するとローカル検証または本番でサイレントにブロックされるため |
| `Referrer-Policy` は `no-referrer` から `strict-origin-when-cross-origin` へ調整するか検討し、計測上の参照元欠損がないか確認する | `no-referrer` のままだと外部流入やクロスオリジン遷移でリファラが落ちるため |
| `/ogp.png` および `/favicon.ico` に対して `Cross-Origin-Resource-Policy: cross-origin` を `routeRules` で個別設定する | 現行の本番 `/**` に `Cross-Origin-Resource-Policy: same-origin` が設定されており、外部プレビューや SNS クローラーからの画像読み込みと衝突しうるため |
| 公開 URL の正本は既存の `APP_URL` とし、`runtimeConfig.public.appUrl` は `process.env.APP_URL \|\| 'http://localhost:3000'` を参照する | `NUXT_PUBLIC_APP_URL` を別名新設すると `APP_URL` と二重管理になり設定ミスを招くため。OGP の `og:image` / `og:url`・`robots.txt`・`sitemap.xml` はすべてこの絶対 URL を用いる |
| 管理・認証・課金停止中ルート（`/admin/**`, `/profile/**`, `/login`, `/register`, `/verify-email`, `/subscription`）は `robots.txt` の `Disallow` に加えて `routeRules` で `X-Robots-Tag: noindex, nofollow` を付与する | `robots.txt` の `Disallow` だけでは検索インデックス登録を防げないため。`routeRules` に集約すればページ側の設定漏れも防げる |
| `server/routes/sitemap.xml.ts` / `robots.txt.ts` では `fs.readFileSync` や `process.cwd()` を使用しない | Vercel サーバーレス制約（`always.md`）に準拠するため。Phase 1 でケースローダーができたら静的 import / `import.meta.glob` 経由で URL を合流させる |

## ルール更新ポイント

- `.agents/rules/pages-routing.md`（追記）: 公開ページ作成時は `useSeoMeta` / `useHead` で title・description・OGP を設定し、認証専用・管理・課金停止ルートは `X-Robots-Tag: noindex, nofollow` とする規約を追記する。
- `.agents/rules/architecture.md`（追記）: アクセス解析は `composables/useAnalytics.ts` 経由に集約し、PII 送信禁止・Cookie 非使用・環境変数未設定時 no-op を維持する規約を追記する。
- `.agents/rules/iac-vercel.md`（追記）: 「管理対象の主要環境変数」に `NUXT_PUBLIC_POSTHOG_KEY` / `NUXT_PUBLIC_POSTHOG_HOST` を追記する。

## 進め方

- **実行主体**: メインエージェントが設定・実装・テストを一貫して進める（OGP 画像の生成のみ `image-generator` サブエージェントまたは SVG→PNG スクリプトを活用してよい）。
- **TODO化**: (1) `nuxt.config.ts` の SEO/OGP/CSP/CORP/noindex 設定と静的アセット（`favicon.ico`, `ogp.png`）、(2) `server/routes/robots.txt.ts`・`sitemap.xml.ts` 実装と単体テスト、(3) `posthog-js` 導入・`useAnalytics`・`analytics.client.ts`・`.env.example`・`iac/__main__.py` と単体テスト・ルール更新、の 3項目で進める。

## 計画との差分

- `posthog-js` 追加に伴い pnpm 11 が `pnpm-workspace.yaml` に `core-js` のビルドスクリプト承認エントリを追加したため、`core-js: false` を設定。
- `pages/index.vue` への `useSeoMeta` / `useHead` / `useRuntimeConfig` 追加に合わせ、`test/unit/pages/index.test.ts` へ `mockNuxtImport` と SEO メタ検証テストを追加。
