---
type: Plan Step
status: implementing-done
---

# Step 4: 実 AI コーディングエージェント問題 5〜10件の制作・投入と総合検証

> [00-overview.md](00-overview.md) の Step 4。Step 1〜3 のアプリ基盤が完成した状態で、リアルな AI エージェント生成 PR 失敗ケースを 5〜10件揃え、品質・セキュリティ・E2E 動作を総合検証して Phase 1 を完了する。

## やること

`DOCS/pivot/product-and-architecture.md` の原則 1（実 AI コーディングエージェントの出力を元ネタにする）に従い、ローカル環境で実際に AI コーディングエージェント（Claude Code / Cursor / Codex 等）へ実務タスクを指示して生成されたリアルな失敗 PR 差分を抽出し、不要な機密・ノイズを整形した演習ケースを **計 5〜10件（推奨 6〜8件）** `content/review-cases/` へ投入する。あわせて、全ケースの自動バリデーション、ビルド成果物からの `rubric.md` 非露出チェック、主要ユーザーフローの E2E テスト（`test/e2e/review-mvp.spec.ts`）を実行し、`DOCS/pivot/roadmap-and-validation.md` の Phase 1 チェックボックスを完了へ更新する。

## 読むべきファイル・実行推奨Grep

**コンテンツ制作方針・必須テーマを確認するため（優先度: 高）**

- 読む: `DOCS/pivot/product-and-architecture.md` — オフライン制作ワークフローとディレクトリ規約
- 読む: `DOCS/pivot/roadmap-and-validation.md` — Phase 1 の必須テーマ 5領域（認証/認可漏れ、エッジケースバグ、DB 競合・N+1、フロント XSS / 状態不整合、既存設計との不整合）と件数要件（5〜10件）
- 読む: `types/review-case.ts` / `utils/review-cases/loader.ts` / `server/utils/review-cases/server-loader.ts`（Step 1 で作成） — 必須メタデータ項目と `numericId` 一意性要件

**E2E テストと既存ヘルパーの書き方を確認するため（優先度: 高）**

- 読む: `test/e2e/helpers.ts` / `test/e2e/authentication.spec.ts` / `test/e2e/navigation.spec.ts` / `test/e2e/integration.spec.ts` — Playwright の認証セットアップ・テストデータ管理規約
- Grep: `rubric` — ビルド後チェックの対象となるルーブリック参照箇所とテスト確認ポイントの把握

## 触るファイル

### 新規

- `content/review-cases/002-idor-invoice-download/{meta.yaml,commits.md,diffs/*.diff,rubric.md}` — テーマ例: 認証/認可漏れ（所有者チェック欠落による IDOR 等）
- `content/review-cases/003-async-edgecase-timezone/{meta.yaml,commits.md,diffs/*.diff,rubric.md}` — テーマ例: エッジケースバグ（タイムゾーン/境界値・null 処理漏れ等）
- `content/review-cases/004-db-race-n-plus-one/{meta.yaml,commits.md,diffs/*.diff,rubric.md}` — テーマ例: DB 競合・N+1（TOCTOU 二重更新やループ内クエリ等）
- `content/review-cases/005-frontend-xss-stale-state/{meta.yaml,commits.md,diffs/*.diff,rubric.md}` — テーマ例: フロント XSS / 状態不整合（非サニタイズ描画・非同期レスポンス競合等）
- `content/review-cases/006-serverless-architecture-mismatch/{meta.yaml,commits.md,diffs/*.diff,rubric.md}` — テーマ例: 既存設計との不整合（サーバーレス環境での `fs.readFileSync` 混入や共通ガード迂回等）
  - ※上記スラッグは仮称。実際にローカルで AI コーディングエージェントから得られたリアルな失敗 PR に合わせて命名し、計 **5〜10件**（Step 1 の `001-*` 含む）を投入する
- `DOCS/pivot/review-case-authoring.md` — ローカルで AI コーディングエージェントから失敗 PR を採取し、機密除去・unified diff 整形・`meta.yaml` / `rubric.md` 作成・テスト検証するまでの再現可能な制作手順書
- `test/e2e/review-mvp.spec.ts` — 一覧表示（5件以上表示）→ ケース詳細遷移 → ファイル切替で差分表示確認 → ログイン済み状態でレビュー提出＆モック構造化採点結果表示 → ブックマーク切替 → `/profile` でクリア履歴・要復習・ブックマークにケースタイトルと詳細リンクが表示されることの一貫 E2E テスト

### 変更

- `test/unit/review-cases/loader.test.ts` — 投入ケース数が 5〜10件以上であること、5大テーマ（カテゴリ/タグ）が網羅されていること、および各ケースの `diffs/*.diff` が `diff-parser` でエラーなく 1ファイル以上パースできることの検証を強化
- `DOCS/pivot/roadmap-and-validation.md` — Phase 1 の全チェックボックスを完了（`[x]`）へ更新

## 決定事項・注意点／落とし穴

| 決定・注意点 | 理由 |
| --- | --- |
| ケース素材は机上の一発創作にせず、ローカルの別ディレクトリまたはサンプルリポジトリで実際に AI コーディングエージェントへ実務タスクを指示した実差分（複数ファイル・複数コミット背景付き）から抽出する | 本プロダクトの差別化コア（「AI エージェント特有のリアルな失敗パターン」）を担保するため（`product-and-architecture.md` 原則 1） |
| 抽出した差分・コミットログ・メタデータから、実在の API キー・メールアドレス・社内 URL・個人パスなどの機密/ノイズを必ず除去・匿名化する | 公開リポジトリおよび本番フロントエンドへ機密情報が混入するのを防ぐため |
| 少なくとも先頭 1〜2ケースは初級〜中級・理解しやすい題材に選定し、Phase 2 の X / Zenn 記事発信と未ログイン体験のフックとして機能する品質に仕上げる | Phase 2 の集客・反応検証で最初に触られるケースの体験品質が登録 CV・購入意向を大きく左右するため |
| `pnpm build` 実行後にクライアント公開バンドル（`.output/public/`）を検索し、`rubric.md` 固有のフレーズや採点基準本文が含まれていないこと、およびビルド後のプレビューサーバーで `/sitemap.xml` と `POST /api/review/evaluate` が Nitro アセットから正常動作することを必ず検証する | Vite の意図しないモジュール解決によるルーブリック漏洩と、Nitro `serverAssets` パス設定ミスをリリース前に確実に遮断するため |
| 最終検証として `pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm build`、`pnpm test:e2e` をすべて実行し、Phase 1 完了を記録する | Phase 2（Step 2〜4）が本プランの成果物へ直接接続するため、土台の品質を確定させる |

## ルール更新ポイント

- ルールファイルの追加変更は不要（Step 1〜3 で更新済み）。制作手順の正本は `DOCS/pivot/review-case-authoring.md` に記録し、`DOCS/pivot/roadmap-and-validation.md` の Phase 1 チェックボックスを完了状態へ同期する。

## 進め方

- **実行主体**: 実 AI エージェントによる失敗 PR 採取とケース整形はユーザー／メインエージェント協働（またはメインエージェントがサンプルプロジェクト上で検証採取）で実施し、自動検証・E2E テスト・ビルド確認・ドキュメント同期はメインエージェントが完了させる。
- **TODO化**: (1) `DOCS/pivot/review-case-authoring.md` 整備と実 AI エージェント失敗 PR ケースの制作・投入（計 5〜10件、5テーマ網羅）、(2) `loader.test.ts` 拡充と `test/e2e/review-mvp.spec.ts` 作成、(3) `pnpm build` による `rubric.md` クライアント非露出＆Nitro プレビュー検証・全テスト（typecheck/lint/unit/e2e）実行・`DOCS/pivot/roadmap-and-validation.md` 更新、の 3項目で進める。
