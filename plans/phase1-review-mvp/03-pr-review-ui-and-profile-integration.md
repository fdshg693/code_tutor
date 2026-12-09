---
type: Plan Step
status: implementing-done
---

# Step 3: PR レビュー風 UI・演習ページ群・プロフィール／サイトマップ連携

> [00-overview.md](00-overview.md) の Step 3。Step 1（静的ローダー・diff パーサー）および Step 2（構造化採点 API）の完成後に着手する。

## やること

GitHub PR の「Files changed」に着想を得た「ファイル切替・ファイル単位差分チェック UI」とレビュー指摘記述フォーム・構造化採点結果パネルを実装し、演習一覧ページ（`/reviews`）と演習詳細ページ（`/reviews/[id]`）を構築する。あわせて、トップページ（`pages/index.vue`）・グローバルヘッダー（`AppHeader.vue`）・プロフィール画面（`pages/profile.vue` の履歴/ブックマーク/要復習からケース詳細へのリンク解決）・サイトマップ（`server/routes/sitemap.xml.ts`）をレビュー演習へ接続する。

## 読むべきファイル・実行推奨Grep

**既存ページ・ヘッダー・デザインシステムを確認するため（優先度: 高）**

- 読む: `pages/index.vue` — 現行の `home-phase1-notice` セクションと Hero CTA、および `useSeoMeta` / `useHead` の書き方
- 読む: `components/ui/AppHeader.vue` — デスクトップ・モバイル両方のナビゲーション構成とアクティブ状態クラス
- 読む: `pages/profile.vue` — `resolveItemMeta()` の現行実装（`問題 #${numId}` プレースホルダー）とクリア履歴・ブックマーク・要復習タブの表示構造
- 読む: `layouts/default.vue` — ページ全体のレイアウト枠・背景・ダークモード設定

**既存の学習状態 Composable と XSS 対策方針を確認するため（優先度: 高）**

- 読む: `composables/useUserProgress.ts` / `composables/useUserMistakes.ts` / `composables/useUserBookmarks.ts` — クリア済み判定、要復習判定、ブックマークトグル API
- 読む: `composables/useAiQuota.ts` — 残り AI 採点回数の表示方法
- 読む: `components/SafeAiResponse.vue` — AI テキスト表示時の安全な描画規約

**サイトマップと既存テストへの影響を確認するため（優先度: 高）**

- 読む: `server/routes/sitemap.xml.ts` — `STATIC_PUBLIC_ROUTES` と `buildSitemapXml` の構造
- 読む: `test/unit/pages/index.test.ts` / `test/unit/pages/profile-review-tabs.test.ts` / `test/unit/components/AppHeader.test.ts` / `test/unit/server/seo-routes.test.ts` / `test/e2e/navigation.spec.ts` / `test/e2e/integration.spec.ts` — 今回の導線追加・文言更新に伴う既存テスト影響箇所の確認
- Grep: `home-phase1-notice` — トップページの Phase 1 準備中要素を参照しているテスト・実装を洗い出し

## 触るファイル

### 新規

- `components/review/DiffFileList.vue` — 変更ファイル一覧サイドバー（ファイルパス、追加 `+N` / 削除 `-M` バッジ、選択中ハイライト、ユーザーが確認済みにできるチェックトグル）
- `components/review/DiffViewer.vue` — 選択ファイルの unified diff 表示コンポーネント（旧/新行番号、追加行・削除行・ハンクヘッダの視覚区分、横スクロール対応。XSS 防止のため Vue テキスト補間のみで描画し `v-html` は使用しない）
- `components/review/ReviewResultPanel.vue` — AI 構造化採点結果の表示パネル（スコア・合否バッジ、総評、`matchedIssues` 一覧、`missedIssues` 解説と参照ファイル、`weaknessTags` バッジ、残りクォータ表示、再挑戦ボタン）
- `pages/reviews/index.vue` — コードレビュー演習ケース一覧ページ（カテゴリ・難易度フィルタ、各ケースのクリア済み／要復習／ブックマーク状態表示、`useSeoMeta` / `useHead` 設定）
- `pages/reviews/[id].vue` — PR レビュー演習詳細ページ（PR 概要・前提仕様・`commits.md` 折りたたみ表示、2ペイン差分チェック UI、ブックマーク切替、レビュー記述フォーム＋文字数カウンター（2,000文字上限）、採点実行＆結果表示。未ログイン時は採点ボタン付近にログイン/登録案内を表示、`useSeoMeta` / `useHead` 設定）
- `test/unit/components/DiffViewer.test.ts` — 追加/削除/コンテキスト行の描画、および `<script>alert(1)</script>` 等の XSS ペイロードがテキストとして安全にエスケープ表示されることの単体テスト

### 変更

- `pages/index.vue` — 「Phase 1 公開準備中」アナウンスをレビュー演習一覧（`/reviews`）および主要ケースへの導線へ更新（Hero CTA にも演習一覧へのリンクを追加）
- `components/ui/AppHeader.vue` — デスクトップ・モバイル両ナビゲーションへ「演習ケース（`/reviews`）」リンクを追加
- `pages/profile.vue` — `resolveItemMeta()` で `useReviewCases` の `numericId` 逆引きを用いて実ケースのタイトル・カテゴリ・スラッグを解決し、クリア履歴・ブックマーク・要復習の各項目から `/reviews/<case-id>` へ遷移できる `<NuxtLink>` を追加
- `server/routes/sitemap.xml.ts` — `server/utils/review-cases/server-loader.ts`（Nitro `useStorage` 経由）から全公開ケースを取得し、`/reviews` および `/reviews/<case-id>` をサイトマップ出力へ追加
- `test/unit/pages/index.test.ts` / `test/unit/pages/profile-review-tabs.test.ts` / `test/unit/components/AppHeader.test.ts` / `test/unit/server/seo-routes.test.ts` / `test/e2e/navigation.spec.ts` / `test/e2e/integration.spec.ts` / `test/e2e/authentication.spec.ts` — 新規ナビリンク・トップ導線（`home-phase1-notice` 置き換え）・プロフィールリンク解決・サイトマップ URL 増加に合わせて既存テストを更新
- `nuxt.config.ts` — `content/review-cases/` 配下の `?raw` アセットに `process.env.NODE_ENV` 等が含まれていても Nitro の Rollup replace プラグインで文字列リテラルが破壊されないよう、Base64 エンコード埋め込み用 Vite プラグイン（`encode-review-case-raw-assets`）を追加
- `.agents/rules/pages-routing.md` — 主要ルート一覧へ `pages/reviews/index.vue`（`/reviews`）および `pages/reviews/[id].vue`（`/reviews/[id]`）を追記
- `.agents/rules/architecture.md` — 主要ディレクトリの責務へ `content/review-cases/`、`utils/review-cases/`、`/reviews`・`/reviews/[id]` ルートを追記

## 決定事項・注意点／落とし穴

| 決定・注意点 | 理由 |
| --- | --- |
| 差分表示（`DiffViewer.vue`）および `commits.md`・採点フィードバックの表示では、生 HTML を `v-html` で描画しない | 演習ケース自体にフロント XSS の脆弱なコード差分（`<script>`, `onerror=` 等）が含まれるため、ビューア自身が XSS 脆弱性を持たないようテキスト補間ベースで安全描画する |
| MVP の `DiffViewer.vue` は unified diff の行種別カラーリング（追加緑・削除赤・ハンク青・行番号）＋等幅フォント描画とし、言語別のトークン単位シンタックスハイライトは MVP 後の拡張対象とする | `product-and-architecture.md` のシンタックスハイライト要件に対し、XSS リスク（`v-html` 導入）とバンドルサイズ増大を避けて最速で MVP を届けるため。将来的に拡張する場合は `v-html` を使わないトークン配列レンダリングで対応する |
| `server/routes/sitemap.xml.ts` は `utils/review-cases/loader.ts`（Vite `import.meta.glob`）ではなく `server/utils/review-cases/server-loader.ts`（Nitro `useStorage`）を使用する | Nitro サーバールート内で `import.meta.glob` を使うと本番ビルド後に実行時エラーになるため |
| `/reviews` と `/reviews/[id]` は `middleware/auth.global.ts` の強制リダイレクト対象にしない（ページ閲覧は許可し、AI 採点送信・ブックマーク操作のみ認証要求とする） | SEO クローラがケース詳細ページをインデックスでき、かつ Phase 2 Step 2 の未ログイン体験導線（先頭 1〜2ケース開放＋3ケース目以降ゲート）へスムーズに拡張できるようにするため |
| 存在しない `caseId` で `/reviews/[id]` にアクセスされた場合は、SSR で HTTP 404 ステータスを返したうえで（`createError({ statusCode: 404 })` または `setResponseStatus(event, 404)`）「ケースが見つかりません」表示と `/reviews` への戻り導線を出す | HTTP 200 のままエラー表示すると SEO 上 Soft 404 になり、また例外未捕捉だと SSR 500 になるため |
| 採点成功後はフロント側で `useUserProgress().syncProgress(true)` と `useUserMistakes().syncMistakes(true)` を実行する | サーバー側で更新された DB 進捗・要復習状態を画面上のバッジや `/profile` 遷移時に即座に反映させるため |
| モバイル幅（`< lg`）ではファイル一覧を折りたたみ/ドロップダウンまたはタブ切替とし、差分ビューアの横幅を確保する | 2ペイン固定だとスマートフォン閲覧時に差分コードが極端に狭くなり実用に耐えないため |
| `pages/` 配下に `.md` ファイルを一切配置しない | `always.md` / `pages-routing.md` のルーティング競合防止規約を厳守するため |

## ルール更新ポイント

- `.agents/rules/pages-routing.md`（追記）: 現在の主要ルートに `pages/reviews/index.vue`（`/reviews`）と `pages/reviews/[id].vue`（`/reviews/[id]`・不存在時 404）を追記し、各公開演習ページの `useSeoMeta` / `useHead` 適用を明記する。
- `.agents/rules/architecture.md`（追記）: 主要ディレクトリの責務へ `content/review-cases/`、`utils/review-cases/`、`/reviews`・`/reviews/[id]` ルートを追記する。

## 進め方

- **実行主体**: メインエージェントがコンポーネント・ページ・既存画面接続・テスト更新を一貫して実施する。
- **TODO化**: (1) `components/review/{DiffFileList,DiffViewer,ReviewResultPanel}.vue` と `DiffViewer.test.ts` 実装、(2) `pages/reviews/index.vue` と `pages/reviews/[id].vue` 実装、(3) `pages/index.vue`・`AppHeader.vue`・`pages/profile.vue`・`server/routes/sitemap.xml.ts` の接続と既存ユニット/E2E テスト更新・ルール更新・`pnpm typecheck` / `pnpm test` / `pnpm build` 確認、の 3項目で進める。

## 計画との差分

- `pnpm build` 時に、演習ケース差分（`01-server-api-login.post.ts.diff`）内の `process.env.NODE_ENV` が Nitro の Rollup replace プラグインによって文字列リテラル内で生置換され構文エラーになる事象が判明したため、`nuxt.config.ts` に `content/review-cases/` 配下の `?raw` アセットを Base64 経由で埋め込む Vite プラグインを追加した。
- `home-phase1-notice` の Grep 調査で `test/e2e/authentication.spec.ts` にも参照が見つかったため、あわせて `home-review-cases` へ更新した。
