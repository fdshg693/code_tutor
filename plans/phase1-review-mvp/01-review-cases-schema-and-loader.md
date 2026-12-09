---
type: Plan Step
status: implementing-done
---

# Step 1: マルチファイル／Git 差分ケース規約の確定と静的ローダー実装

> [00-overview.md](00-overview.md) の Step 1。Phase 1 全体のデータ基盤となるディレクトリ規約・型定義・フロント/サーバー分離ローダー・diff パーサーを確立する。

## やること

`content/review-cases/<case-id>/` のディレクトリ規約と `meta.yaml` スキーマを確定し、Vercel サーバーレス制約（`fs.readFileSync` / `process.cwd()` 禁止）を満たす静的ローダーを実装する。クライアント側は Vite の `import.meta.glob(..., { eager: true, query: '?raw', import: 'default' })` で `meta.yaml` / `commits.md` / `diffs/*.diff` のみを読み込み、Nitro サーバー側は `nuxt.config.ts` の `nitro.serverAssets` + `useStorage('assets:review-cases')` でケース本文とサーバー専用 `rubric.md` を読み込む構成へ物理分離する。あわせて unified diff パーサーとスモーク検証用の第1ケースを配置し、スキーマ検証・ID 一意性・ルーブリック非露出を単体テストおよび `pnpm build` で担保する。

## 読むべきファイル・実行推奨Grep

**既存の静的データ規約と Nuxt/Nitro・Vite 設定を確認するため（優先度: 高）**

- 読む: `.agents/rules/json-data.md` — 静的データバンドル方針と `rubric.md` 隔離要件
- 読む: `DOCS/pivot/product-and-architecture.md` — `content/review-cases/` のディレクトリ構造案とバンドル境界要件
- 読む: `nuxt.config.ts` — `nitro` セクションの現行設定（`publicAssets` の書き方、`serverAssets` 追加位置）
- 読む: `types/import-meta.d.ts` — 現行 `ImportMeta.glob` の型定義（`query?: string` 欠落の確認）
- 読む: `package.json` — `yaml` の未導入状況および `zod` が `devDependencies` にあることの確認

**既存 DB の問題 ID 型との互換性を確認するため（優先度: 高）**

- 読む: `server/utils/db/schema.ts` — `user_progress` / `user_bookmarks` / `user_mistakes` の `question_id INTEGER NOT NULL` 制約
- 読む: `server/api/user/progress.post.ts` / `server/api/user/mistakes.post.ts` / `server/api/user/bookmarks.post.ts` — `questionId` の正の整数バリデーション確認

**サイトマップ接続箇所の前提を確認するため（優先度: 中）**

- 読む: `server/routes/sitemap.xml.ts` — Phase 1 ローダー合流前提のコメントと `SitemapUrlEntry` 型
- Grep: `fs\.readFileSync|process\.cwd\(\)|import\.meta\.glob` — サーバー配下に `import.meta.glob` や `fs.readFileSync` が混入していないか確認

## 触るファイル

### 新規

- `types/review-case.ts` — ケースメタデータ（`id`, `numericId`, `title`, `summary`, `difficulty`, `difficultyLevel`, `language`, `category`, `tags`, `estimatedMinutes`, `prTitle`, `authorAgent`, `guestTrial`）、変更ファイル差分、`ParsedDiffFile`、採点ルーブリック型定義、および `zod` スキーマ
- `utils/review-cases/diff-parser.ts` — unified diff 文字列を行単位（ハンクヘッダ・追加・削除・コンテキスト、旧/新行番号、追加/削除行数集計）へ変換する純粋パーサー
- `utils/review-cases/loader.ts` — クライアント/Vue 向けの公開ケースローダー（`meta.yaml`, `commits.md`, `diffs/*.diff` のみ `import.meta.glob` で収集。`rubric.md` は一切参照しない）。一覧取得、スラッグ検索、`numericId` 逆引き、カテゴリ/タグ一覧取得を提供
- `server/utils/review-cases/server-loader.ts` — Nitro サーバー専用ローダー（`useStorage('assets:review-cases')` 経由で公開メタ・差分一覧・サーバー専用 `rubric.md` を取得。テスト容易性のためストレージ注入オプションを持つ）
- `composables/useReviewCases.ts` — フロントエンド向けの薄い Composable ラッパー（一覧・フィルタ・詳細取得・`numericId` 逆引き）
- `content/review-cases/001-auth-session-race/{meta.yaml,commits.md,diffs/*.diff,rubric.md}` — 規約検証および後続ステップ（採点 API・UI）のスモーク動作確認に使う実ケース第1号
- `test/unit/review-cases/loader.test.ts` — 全ケースの `meta.yaml` zod 検証、`id` / `numericId` の重複検出、`diffs/*.diff` 存在チェック、`rubric.md` 欠落検出、公開ローダー出力に `rubric` 本文が含まれないこと、および `server-loader` のモックストレージ読み込み検証テスト
- `test/unit/review-cases/diff-parser.test.ts` — unified diff の追加・削除・複数ハンク・新規/削除ファイル・特殊文字のパース単体テスト

### 変更

- `package.json` — `yaml` を `dependencies` へ追加し、`zod` を `devDependencies` から `dependencies` へ移動（`pnpm-lock.yaml` 更新含む）
- `nuxt.config.ts` — `nitro.serverAssets` へ `{ baseName: 'review-cases', dir: '../content/review-cases' }`（実パスはビルド時に確認）を登録
- `types/import-meta.d.ts` — `ImportMeta.glob` オプションに `query?: string` を追加
- `.agents/rules/json-data.md` — `globs` にローダー格納先を追加し、`content/review-cases/<case-id>/` の確定ディレクトリ規約・`numericId` 規約・フロント `import.meta.glob` と Nitro サーバー `serverAssets` + `useStorage` の使い分け規約を追記

## 決定事項・注意点／落とし穴

| 決定・注意点 | 理由 |
| --- | --- |
| Nitro サーバー側（`server/`）では `import.meta.glob` を使用せず、`nitro.serverAssets` + `useStorage('assets:review-cases')` を使用する | Nuxt 4 / Nitro の `server/` は Rollup でビルドされるため Vite 固有の `import.meta.glob` は変換されず本番実行時にクラッシュする（Vitest は Vite 経由のため単体テストでは検知できない落とし穴がある）。Step 1 完了時に必ず `pnpm build` で Nitro バンドル解決を確認する |
| クライアント公開ローダー（`utils/review-cases/loader.ts`）では `import.meta.glob` のパターンを `meta.yaml` / `commits.md` / `diffs/*.diff` に限定し、`rubric.md` を一切マッチさせない | 同一ファイル内で `rubric.md` を glob して後からフィルタすると、Vite がクライアントチャンクへ `rubric.md` の生文字列をバンドルしてしまうため |
| `meta.yaml` に `id`（ディレクトリ名一致を検証）と一意な正の整数 `numericId`、`difficultyLevel`（1〜3）を必須定義する | 既存の `user_progress` / `user_bookmarks` / `user_mistakes` の `question_id`（`INTEGER`）および `pages/profile.vue` の難易度表示（1:初級 / 2:中級 / 3:上級）と無改修で整合させるため |
| `meta.yaml` に Phase 2 を見据えた任意の `guestTrial?: boolean`（デフォルト `false`）をスキーマ定義に含めておく | Phase 2 Step 2（未ログイン体験導線）で先頭 1〜2ケースへフラグ付与する際のスキーマ変更コストを最小化するため |
| `diffs/` 配下のファイルは `01-...diff` のようにプレフィックス付きでソート順を安定させ、実際の表示ファイルパスは diff ヘッダ（`+++ b/...` または `--- a/...`）から抽出する | OS やビルド環境によるキー順の揺れを防ぎつつ、UI 上では GitHub PR のように実プロジェクトの相対パスを表示するため |
| `yaml` と `zod` は `dependencies` に配置する | Nitro サーバーバンドルおよび Vercel サーバーレス実行時にランタイム依存が欠落するのを防ぐため |

## ルール更新ポイント

- `.agents/rules/json-data.md`（追記）: `globs` へ `utils/review-cases/**`, `server/utils/review-cases/**` を追記し、`content/review-cases/<case-id>/` のディレクトリ構造、`numericId` の一意性要件、およびフロント（`import.meta.glob`）と Nitro サーバー（`nitro.serverAssets` + `useStorage`）の分離規約を追記する。

## 進め方

- **実行主体**: メインエージェントが一貫して実装する。
- **TODO化**: (1) `package.json`（`yaml` 追加・`zod` 移動）・`nuxt.config.ts`（`nitro.serverAssets`）・`types/import-meta.d.ts`・`types/review-case.ts` 定義、(2) `utils/review-cases/diff-parser.ts`・`utils/review-cases/loader.ts`・`server/utils/review-cases/server-loader.ts`・`composables/useReviewCases.ts` 実装、(3) 第1ケース配置・単体テスト作成・`.agents/rules/json-data.md` 更新と `pnpm typecheck` / `pnpm test` / `pnpm build` 確認、の 3項目で進める。
