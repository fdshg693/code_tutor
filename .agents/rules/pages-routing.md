---
trigger: glob
globs: pages/**, layouts/**
---

## ページルーティング & 画面規約

Nuxt 4 のファイルベースルーティングおよびページコンポーネント作成に関する規約です。

### ルーティング規約
- **ファイルベースマッピング**:
  - `pages/index.vue` → `/`
  - `pages/sql/random.vue` → `/sql/random`
  - `pages/sql/review.vue` → `/sql/review`（弱点克服 & ブックマーク復習ダッシュボード・集中特訓ワークスペース）
  - `pages/profile.vue` → `/profile`（マイプロフィール・進捗サマリー・復習タブ一覧）
  - `pages/sql/[[id]].vue` → `/sql` または `/sql/:id`（オプショナル動的パラメータ）
  - `pages/users/[id].vue` → `/users/:id`（必須動的パラメータ）
- **ページ設定 (`definePageMeta`)**:
  - レイアウト指定: `definePageMeta({ layout: 'default' })`
  - ミドルウェア指定: `definePageMeta({ middleware: ['auth', 'admin'] })`
  - `/sql/review` への直接アクセス時は認証ミドルウェアを課さず、未ログイン（ゲスト）でもローカル Cookie ベースで復習一覧・集中特訓を利用可能とする（ログイン時はサーバー同期）。
- **`/profile` と `/sql/review` の責務分離 & 画面間遷移ガイドライン**:
  - `/profile` は進捗サマリーと復習リストのブラウジングに特化し、下部セクションで「✅ クリア履歴」「📌 ブックマーク問題」「⚠️ 苦手・要復習問題」の3タブを提供する（リアルタイム SQL 実行・採点環境は埋め込まない）。
  - `/profile` の各タブ行クリック時は `/sql/:id` へ直接遷移し、「まとめて特訓する」ボタンからはクエリパラメータ付きで `/sql/review?mode=bookmarks` または `/sql/review?mode=mistakes` へ遷移させて集中特訓モードを即時起動する。
- **注意点（`.md` ファイルの禁止 & 演習画面ラッパー規約）**:
  - `pages/` ディレクトリ直下に `README.md` やその他の `.md` ファイルを配置してはならない（ビルド時に予期せぬルーティングやプラグイン競合を引き起こす恐れがあるため）。
  - `pages/sql/` 配下の問題演習ページ（`[[id]].vue`, `random.vue`, `generator.vue`, `review.vue` の特訓モード）は `SqlWorkspace` を活用して構築し、SQL 実行・採点ロジックや子コンポーネントの多重定義を行わない。`/sql/review` の特訓モードでは `hide-navigation="true"` と `#header-extra` スロットを用いる。
  - ページ関連の仕様・ドキュメントは `DOCS/routing/pages-routing-guide.md` に記載する。

### 関連ドキュメント
- ページ規約詳細: @DOCS/routing/pages-routing-guide.md
- ルートレイアウト: @layouts/default.vue
