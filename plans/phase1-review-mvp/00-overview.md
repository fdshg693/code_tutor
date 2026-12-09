---
type: Plan
status: implementing-in-progress
order: 1/2
blocks:
  - ../phase2-growth-and-validation/00-overview.md # Step 2〜4（ゲスト体験・ファネル計測・発信）は本プラン完了後に着手可
---

## 実装ステータス

- [x] [01-review-cases-schema-and-loader.md](01-review-cases-schema-and-loader.md) — マルチファイル／Git 差分ケース規約の確定と静的ローダー実装（フロント `import.meta.glob` / サーバー Nitro `serverAssets` 分離）
- [x] [02-ai-structured-evaluation-api.md](02-ai-structured-evaluation-api.md) — OpenAI Response API 構造化採点 API（`score`/`matchedIssues`/`missedIssues`/`weaknessTags`）と既存 `progress`/`mistakes` 連携
- [x] [03-pr-review-ui-and-profile-integration.md](03-pr-review-ui-and-profile-integration.md) — PR レビュー風「ファイル切替・ファイル単位差分チェック UI」＋演習一覧/詳細ページ・プロフィール・サイトマップ連携
- [ ] [04-real-ai-agent-cases-and-verification.md](04-real-ai-agent-cases-and-verification.md) — 実 AI コーディングエージェントによるリアルな失敗 PR ケース 5〜10件の作成・投入と E2E・バンドル境界検証

# Phase 1: MVP 構築＆実 AI エージェント問題 5〜10件投入 実装プラン - 概要

> [DOCS/pivot/roadmap-and-validation.md](../../DOCS/pivot/roadmap-and-validation.md) の Phase 1（Week 2〜4 / 15〜25時間）および [DOCS/pivot/product-and-architecture.md](../../DOCS/pivot/product-and-architecture.md) の設計要件を実現するための詳細プラン。

## 要件

- マルチファイル／Git 差分ケースのディレクトリ規約（`content/review-cases/<case-id>/`）を確定し、Vercel サーバーレス制約（`fs.readFileSync` / `path.join(process.cwd(), ...)` 禁止）を満たす静的ローダーを実装する（クライアント側は `import.meta.glob(..., { eager: true, query: '?raw', import: 'default' })`、Nitro サーバー側は `nitro.serverAssets` + `useStorage('assets:review-cases')` で分離し、`rubric.md` はサーバー側のみ参照）。
- PR レビュー風「ファイル切替・ファイル単位差分チェック UI」とレビュー記述フォーム（演習一覧 `/reviews` および詳細 `/reviews/[id]`）を実装し、既存トップページ・ヘッダー・プロフィール画面・サイトマップへ接続する。
- OpenAI Response API（`gpt-6-luna` 固定）による AI 構造化採点 API（`score`, `matchedIssues`, `missedIssues`, `weaknessTags`）を実装し、入力長制限・プロンプトインジェクション対策・API 成功後アトミッククォータ消費を維持しつつ既存の `progress` / `mistakes` / `bookmarks` 基盤へ連携する。
- ローカル環境で実際に AI コーディングエージェント（Claude Code / Cursor / Codex 等）を動かして生成したリアルな失敗 PR ケースを **5〜10件**（認証/認可漏れ、エッジケースバグ、DB 競合・N+1、フロント XSS / 状態不整合、既存設計との不整合を網羅）作成・投入し、ユニット／統合／E2E テストとクライアントバンドル非露出検証を通過させる。

## 実装ステップ

1. [01-review-cases-schema-and-loader.md](01-review-cases-schema-and-loader.md) — `content/review-cases/<case-id>/` ディレクトリ規約・スキーマ定義、クライアント公開ローダー（`import.meta.glob`）とサーバー専用ローダー（Nitro `serverAssets` + `useStorage`）の分離実装、およびスモーク検証用ケース 1件の投入
2. [02-ai-structured-evaluation-api.md](02-ai-structured-evaluation-api.md) — OpenAI Response API 構造化出力ヘルパー、`POST /api/review/evaluate` の実装（認証・入力長制限・成功後アトミッククォータ消費・モックフォールバック）、および採点結果に応じた `progress` / `mistakes` DB 連携
3. [03-pr-review-ui-and-profile-integration.md](03-pr-review-ui-and-profile-integration.md) — ファイル切替・unified diff 表示・レビュー記述・構造化採点結果表示コンポーネント、`/reviews`・`/reviews/[id]` ページ、`pages/index.vue`・`AppHeader.vue`・`pages/profile.vue`・`sitemap.xml.ts` の接続
4. [04-real-ai-agent-cases-and-verification.md](04-real-ai-agent-cases-and-verification.md) — 実 AI エージェントから抽出した失敗 PR ケースの拡充（計 5〜10件）、コンテンツ品質・機密除去・バンドル境界検証、E2E テスト追加、および `DOCS/pivot/roadmap-and-validation.md` の完了同期

## 主要な決定事項

| 決定 | 理由 |
| --- | --- |
| クライアント公開ローダー（`utils/review-cases/loader.ts`）は Vite の `import.meta.glob`、サーバー専用ローダー（`server/utils/review-cases/server-loader.ts`）は Nitro の `serverAssets` + `useStorage('assets:review-cases')` で物理分離する | `server/` 配下は Vite ではなく Nitro（Rollup）でバンドルされるため `import.meta.glob` は実行時エラーになる。また公開ローダーの glob パターンから `rubric.md` を完全除外することで、採点基準・模範回答がクライアントチャンクへ露出するリスクと Vercel サーバーレス制約の両方を満たせる |
| 各ケースの `meta.yaml` に文字列スラッグ `id`（ディレクトリ名）と一意な正の整数 `numericId` を持たせる | 既存 DB（`user_progress` / `user_bookmarks` / `user_mistakes`）の `question_id` は `INTEGER NOT NULL` であり、`numericId` でマッピングすれば破壊的マイグレーションなしで既存 API・プロフィール画面と完全互換で連携できるため |
| `meta.yaml` のパースには `yaml` パッケージを導入し、`zod`（`devDependencies` から `dependencies` へ移動）でメタデータと AI 構造化出力を検証する | 手書き YAML パーサーは複数行文字列や引用符で破綻しやすく、`zod` は本番 Nitro バンドル内でもランタイム検証に利用するため `dependencies` に明示する必要がある |
| AI 構造化採点 API（`POST /api/review/evaluate`）は認証済みユーザー限定とし、OpenAI Response API（`gpt-6-luna` 固定）の JSON Schema 構造化出力＋サーバー側 `zod` 検証を行う | Phase 2 のゲスト体験方針（AI 採点は登録後）と一致させ、モデル固定・入力長 2,000文字上限・成功後アトミッククォータ消費・API キー未設定時のモック応答（クォータ非消費）を厳守するため |
| 合格（`score >= 70`）時の `progress` 保存・未解決ミス解消、および不合格（`score < 70`）時の `mistakes` 記録は `POST /api/review/evaluate` のサーバー側で直接 DB 反映する | フロントエンドからの自己申告 API 呼び出しに頼ると改ざん・通信途絶による不整合が起きるため。フロント側は採点後に `useUserProgress` / `useUserMistakes` を再同期する |
| 差分ビューアは unified diff パーサー＋ Vue テンプレートのテキスト補間（行種別カラーリング）で描画し、`v-html` に生差分を流し込まない（トークン単位シンタックスハイライトは MVP 後の拡張対象） | 演習ケースに XSS 脆弱性を含むコード差分（`<script>` 等）を扱うため、MVP では XSS 安全性と開発速度を最優先する |
| ルート構成は `/reviews`（一覧）と `/reviews/[id]`（詳細・`[id]` はケーススラッグ、不存在時は HTTP 404）とし、Phase 2 の未ログイン体験・ファネル計測と衝突しない設計にする | SEO 上の Soft 404 を防ぎつつ、Phase 2 Step 1 の `sitemap.xml.ts` および Step 2〜3 のゲスト体験・イベント計測がそのまま接続できるクリーンな URL 設計とするため |

## 変更/新規ファイル一覧

（各ファイルの役割・読むべき既存ファイルは各ステップを参照）

### 新規

- `types/review-case.ts`
- `utils/review-cases/diff-parser.ts`
- `utils/review-cases/loader.ts`
- `server/utils/review-cases/server-loader.ts`
- `server/utils/ai/review-evaluator.ts`
- `server/api/review/evaluate.post.ts`
- `composables/useReviewCases.ts`
- `composables/useReviewEvaluation.ts`
- `components/review/DiffFileList.vue`
- `components/review/DiffViewer.vue`
- `components/review/ReviewResultPanel.vue`
- `pages/reviews/index.vue`
- `pages/reviews/[id].vue`
- `content/review-cases/<case-id>/{meta.yaml,commits.md,diffs/*.diff,rubric.md}`（5〜10ケース）
- `DOCS/pivot/review-case-authoring.md`（実 AI エージェントからのケース制作・機密除去手順書）
- `test/unit/review-cases/loader.test.ts`
- `test/unit/review-cases/diff-parser.test.ts`
- `test/unit/server/review-evaluate-api.test.ts`
- `test/unit/components/DiffViewer.test.ts`
- `test/e2e/review-mvp.spec.ts`

### 変更

- `package.json`（`yaml` 追加、`zod` を `dependencies` へ移動）
- `nuxt.config.ts`（`nitro.serverAssets` へ `content/review-cases` を登録）
- `types/import-meta.d.ts`
- `server/utils/ai/client.ts`
- `server/utils/ai/types.ts`
- `server/utils/ai/validation.ts`
- `server/utils/ai/prompts.ts`
- `server/routes/sitemap.xml.ts`
- `pages/index.vue`
- `pages/profile.vue`
- `components/ui/AppHeader.vue`
- `test/unit/server/ai-client.test.ts`
- `test/unit/pages/index.test.ts`
- `test/unit/pages/profile-review-tabs.test.ts`
- `test/unit/components/AppHeader.test.ts`
- `test/unit/server/seo-routes.test.ts`
- `test/e2e/navigation.spec.ts`
- `test/e2e/integration.spec.ts`
- `test/e2e/authentication.spec.ts`
- `.agents/rules/json-data.md`
- `.agents/rules/ai-service.md`
- `.agents/rules/pages-routing.md`
- `.agents/rules/architecture.md`
- `DOCS/pivot/roadmap-and-validation.md`

## ルール更新ポイント

- `.agents/rules/json-data.md`（Step 1, 追記）: `globs` へローダー格納先（`utils/review-cases/**`, `server/utils/review-cases/**`）を追記し、`content/review-cases/<case-id>/` の確定ディレクトリ規約、`numericId` 一意性、フロント `import.meta.glob` と Nitro サーバー `serverAssets` + `useStorage` の使い分け・バンドル境界規約を追記
- `.agents/rules/ai-service.md`（Step 2, 追記）: `globs` へ `server/api/review/**`, `composables/useReviewEvaluation.ts` を追記し、`POST /api/review/evaluate` の構造化出力（JSON Schema + `zod` 検証）、`gpt-6-luna` 固定、合格判定基準（`score >= 70`）とサーバー側 `progress`/`mistakes` 連携規約を追記
- `.agents/rules/pages-routing.md`（Step 3, 追記）: 主要ルート一覧へ `/reviews` および `/reviews/[id]`（不存在時 404）を追記し、公開ケースページの SEO / OGP 設定方針を同期
- `.agents/rules/architecture.md`（Step 3, 追記）: 主要ディレクトリの責務へ `content/review-cases/`、`utils/review-cases/`、`/reviews`・`/reviews/[id]` ルートを追記
- `DOCS/pivot/roadmap-and-validation.md`（Step 4, チェック更新）: Phase 1 完了項目のチェックボックスを同期

## 進め方

- **TODO化**: Step 1 → Step 2 → Step 3 → Step 4 の順に 1ステップずつ完了させ、各ステップ内の TODO は「1項目 = 1コミット/1レビュー単位」で進める。各ステップ完了時に `pnpm typecheck` と関連する `pnpm test` を実行し、Step 1・Step 3・Step 4 では `pnpm build` で Nitro サーバーアセット解決も含めて検証する。
- **Phase 2 への引き継ぎ**: 本プラン完了後、`plans/phase2-growth-and-validation/` の Step 2〜4（未ログイン体験導線・ファネル計測・記事発信）の「触るファイル」に本プランで確定した実際のパス（`/reviews`, `/reviews/[id]`, `utils/review-cases/loader.ts` 等）を同期して着手する。
