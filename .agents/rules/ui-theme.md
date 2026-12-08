---
paths:
  - "assets/**/*.css"
  - "components/**/*.vue"
  - "layouts/**/*.vue"
  - "pages/**/*.vue"
---

# UI テーマ & ダークモード規約

本プロジェクト（CodeTutor SQL Studio）におけるスタイリングおよびダークモード実装の設計・運用規約です。

## 1. 基本方針 & クラス切り替え方式
- スタイリングは Tailwind CSS の `dark:` バリアントを使用し、`darkMode: 'class'` を前提とする。
- テーマ管理は `useTheme` Composable（`light` / `dark` / `system`）で行い、`document.documentElement.classList.add('dark')` を同期する。
- リロード時の白フラッシュ（FOUC）防止のため、`nuxt.config.ts` の `app.head.script` 内でインライン判定・クラス付与を維持する。

## 2. カラーパレット & コントラスト基準
- **ベース背景**: 純黒 (`#000000`) ではなく、コントラストが高く目に優しい `dark:bg-slate-950` を標準とする。
- **カード・パネル・モーダル背景**: `dark:bg-slate-900` を使用する。
- **境界線**: `dark:border-slate-800` または `dark:border-slate-700` を使用し、ギラつきを抑える。
- **タイポグラフィ**: 主テキストは `dark:text-slate-100` / `dark:text-white`、補助テキストは `dark:text-slate-400`、非活性は `dark:text-slate-500` とする。
- **入力要素**: `<input>`, `<textarea>`, `<select>` は一貫して `dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100 dark:focus:border-indigo-500` を適用する。

## 3. デザイントークンの活用
- 直接インラインで多重定義せず、`assets/main.css` のコンポーネントトークン（`.card-base`, `.card-interactive`, `.nav-header`, `.nav-link`, `.btn-*`, `.badge-*`, `.input-base` 等）を優先活用する。
- `components/ui/` 配下のコンポーネントは、ライト/ダーク双方のバリアントを網羅して提供し、個別画面側で重複してダーク用オーバーライドを書かせない。
