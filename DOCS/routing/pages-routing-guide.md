# 🧭 Nuxt 3 ページ構成・ルーティング規約ガイド

本ドキュメントでは、本アプリケーションにおける `pages/` ディレクトリの構成ルール、動的ルーティング規約、画面一覧、および運用上の推奨事項について説明します。

---

## 1. 概要とルーティング規約

Nuxt 3 のファイルベースルーティングを採用しており、`pages/` 配下のファイル構造がそのまま Web アプリケーションの URL にマッピングされます。

### ルーティング対応表

| ファイルパス | マッピングURL | 画面の役割・アクセス権限 |
| :--- | :--- | :--- |
| `pages/index.vue` | `/` | トップページ / 機能ポータル |
| `pages/sql/index.vue` | `/sql` | SQL問題一覧・ジャンル選択 |
| `pages/sql/[genre]/[id].vue` | `/sql/:genre/:id` | SQLクイズ出題・実行・解説画面（動的ルート） |
| `pages/sql/random.vue` | `/sql/random` | SQL問題のランダム出題画面 |
| `pages/playground.vue` | `/playground` | セキュアJSサンドボックス実行画面 |
| `pages/login.vue` | `/login` | ログインフォーム（ゲスト専用/未認証向け） |
| `pages/register.vue` | `/register` | ユーザー新規登録画面 |
| `pages/profile.vue` | `/profile` | ユーザープロフィール・学習進捗画面（**認証必須**） |
| `pages/admin.vue` | `/admin` | ユーザー管理・統計画面（**管理者必須**） |

---

## 2. ページ作成・拡張ルール

1. **命名規則**:
   - ディレクトリ名・ファイル名はすべて英小文字・ケバブケースを使用します（拡張子は `.vue`）。
   - 動的パラメータは角括弧で囲みます（例: `[id].vue`）。
2. **ルート保護（ミドルウェア適用）**:
   - 認証が必要な画面には `definePageMeta({ middleware: 'auth' })` またはグローバル認証ミドルウェアとの連携を行います。
   - 管理者権限が必要な画面には `definePageMeta({ middleware: 'admin' })` を明示します。
3. **`pages/` 配下でのドキュメント配置の禁止**:
   - `pages/` ディレクトリ内に `README.md` などの Markdown ファイルを配置すると、ビルド設定によって予期せぬルーティングが生成される恐れがあるため禁止します。
   - ルーティングや画面に関する設計ドキュメントはすべて `DOCS/routing/` に集約します。

---

## 3. 関連ドキュメント

- [システムアーキテクチャ概要](../architecture/overview.md)
- [ユーザー認証・認可仕様](../auth-security/authentication.md)
- [ルール: ページルーティング規約](../../.agents/rules/pages-routing.md)
