---
trigger: glob
globs: pages/**, layouts/**
---

## ページルーティング & 画面規約

Nuxt 4 のファイルベースルーティングおよびページコンポーネント作成に関する規約です（旧 `/sql/*`, `/quiz`, `/playground` ルートは Phase 0 で撤去済み）。

### ルーティング規約
- **現在の主要ルート**:
  - `pages/index.vue` → `/`（トップページ・実践レビュー演習導線）
  - `pages/reviews/index.vue` → `/reviews`（コードレビュー演習ケース一覧・カテゴリ/難易度フィルタ）
  - `pages/reviews/[id].vue` → `/reviews/[id]`（PR レビュー演習詳細・差分チェック UI・AI 構造化採点。存在しない `id` は SSR で HTTP 404 を返す）
  - `pages/profile.vue` → `/profile`（マイプロフィール・進捗サマリー・復習履歴）
  - `pages/login.vue`, `pages/register.vue`, `pages/verify-email.vue` → 認証・メール検証画面
  - `pages/subscription.vue` → `/subscription`（課金一時停止案内・AI利用枠確認画面）
  - `pages/admin.vue` → `/admin`（管理者ダッシュボード）
- **ページ設定 (`definePageMeta`)**:
  - レイアウト指定: `definePageMeta({ layout: 'default' })`
  - ミドルウェア指定: `definePageMeta({ middleware: ['auth', 'admin'] })`
- **課金導線 & フッター規約**:
  - 初期検証フェーズ（`runtimeConfig.public.enableBilling === false`）中はヘッダーの `/subscription` リンクを非表示とし、未開放課金への誤導線を防ぐ。
  - Phase 3 でアプリ内課金を解放する前提として、フッターに法務 4ページ（特定商取引法に基づく表記・利用規約・プライバシーポリシー・お問い合わせ）を整備する（未作成段階ではリンク切れを設置しない）。
- **SEO / OGP・インデックス制御規約**:
  - 公開ページ（`/`, `/reviews`, `/reviews/[id]`）を作成する際は `useSeoMeta` / `useHead` を用いてページ固有の `title`・`description`・OGP（`ogTitle`, `ogDescription`, `ogUrl`, `ogImage`）・`canonical` URL を設定する。絶対 URL は `runtimeConfig.public.appUrl`（正本: `APP_URL`）から組み立てる。存在しない `/reviews/[id]` には SSR で HTTP 404 と `robots: 'noindex, nofollow'` を返し Soft 404 を防止する。
  - 認証専用・管理・課金停止ルート（`/admin`, `/admin/**`, `/profile`, `/profile/**`, `/login`, `/register`, `/verify-email`, `/subscription`）は、`server/routes/robots.txt.ts` の `Disallow` に加えて `nuxt.config.ts` の `routeRules` で `X-Robots-Tag: noindex, nofollow` を付与する。
- **注意点（`.md` ファイルの禁止）**:
  - `pages/` ディレクトリ直下に `README.md` やその他の `.md` ファイルを配置してはならない（ビルド時に予期せぬルーティングやプラグイン競合を引き起こす恐れがあるため）。
  - ページ関連の仕様・ドキュメントは `DOCS/routing/pages-routing-guide.md` に記載する。

### 関連ドキュメント
- ページ規約詳細: @DOCS/routing/pages-routing-guide.md
- ルートレイアウト: @layouts/default.vue
