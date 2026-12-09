# Phase 1: MVP 構築＆実 AI エージェント問題 5〜10件投入 完了記録

## 完了記録

### 完了範囲
- **Step 1〜3（既完了）**: マルチファイル／Git 差分ケース規約・公開/サーバー分離ローダー、OpenAI Response API（`gpt-6-luna` 固定）構造化採点 API、PR レビュー UI・`/reviews`・`/reviews/[id]`・プロフィール／サイトマップ連携。
- **Step 4（今回完了）**:
  - `DOCS/pivot/review-case-authoring.md` を新規作成し、オフライン採取・機密匿名化・unified diff 整形・`rubric.md` 規約・投入後検証コマンドを明文化。
  - 既存の 4 ケース（`001`〜`004`）に加え、未網羅だった 3 領域（エッジケースバグ・DB N+1/競合・サーバーレス設計不整合）を補完する 3 ケース（`005-invoice-due-date-timezone-edgecase`、`006-invoice-reminder-n-plus-one-race`、`007-csv-export-serverless-arch-mismatch`）を投入し、**計 7 ケース**（5大テーマ全網羅・初級/中級/上級全網羅・`guestTrial: true` 2件）を整備。
  - `test/unit/review-cases/loader.test.ts` を拡充し、件数（5〜10件）・5カテゴリ網羅・`beginner` / `guestTrial` 存在・全 diff ハンク検証を追加。
  - `test/e2e/review-mvp.spec.ts` を新規作成し、一覧表示→詳細ファイル切替→ログイン後の構造化採点（合格/不合格）→ブックマーク→`/profile` 3タブ連携、および不存在ケースの HTTP 404 応答を検証。
  - `DOCS/pivot/roadmap-and-validation.md` の Phase 1 チェックボックスをすべて完了（`[x]`）へ同期。

### 検証結果
- `pnpm exec vitest run`: **35 ファイル / 260 テスト全件通過**
- `pnpm exec eslint test/unit/review-cases/loader.test.ts test/e2e/review-mvp.spec.ts`: **0 errors, 0 warnings**
- `pnpm build`: **成功**（Client + SSR + Nitro サーバーアセット生成完了）
- `.output/public/` ルーブリック非露出検査: **0 件（露出なし）**、`.output/server/` にのみルーブリックアセット格納を確認
- Nitro プレビューサーバー（`node .output/server/index.mjs`）検証: `/sitemap.xml` に全 7 ケースが列挙され、`/reviews/007-csv-export-serverless-arch-mismatch` が HTTP 200 を返すことを確認（注: ローカル Windows の `.output/server` では `@libsql/win32-x64-msvc` 欠落により DB 呼び出し API はローカルビルド実行時に 500 となる既知環境制約あり、開発サーバーおよび Vercel Linux 環境とは無関係）
- `pnpm exec playwright test test/e2e/review-mvp.spec.ts --project=chromium`: **2 / 2 通過**（実 OpenAI API 経由での構造化採点・DB 永続化・プロフィール 3 タブ表示まで一貫通過）
- `pnpm typecheck` / `pnpm lint`（リポジトリ全体）: 既存ファイル（`ProgressChart.vue`, `useUserMistakes.ts`, `sqlite-adapter.ts` 等）の既知エラーのみで、本ステップの変更・追加ファイルにエラーなし

### 計画との差分
- **差分あり（軽微）**:
  - 事前に `002-invoice-approval-flow`、`003-portal-member-invitations`、`004-admin-nav-dark-mode` の 3 ケースが先行納品されていたため、本ステップでは未網羅だった `bug`（初級・`guestTrial: true`）、`performance`（N+1 / TOCTOU 競合）、`architecture`（サーバーレス `fs` 違反・ガード迂回）の 3 ケース（`005`〜`007`）を追加して計 7 ケースとした。
  - `blocks` で参照している `plans/phase2-growth-and-validation/00-overview.md` が未完了のため、運用ルールに従い `plans/phase1-review-mvp/` フォルダは削除せず保留している。
