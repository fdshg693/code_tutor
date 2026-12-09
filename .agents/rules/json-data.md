---
trigger: glob
globs: data/**, content/**, utils/review-cases/**, server/utils/review-cases/**
---

## 静的データ管理 & バンドル規約

Vercel 等のサーバーレス環境で安全に動作させるため、静的データ・演習ケースの読み込み方針を定めています（旧 SQL 用 JSON 群・JSON Schema・`pnpm test:data` は Phase 0 で撤去済み）。

### レビュー演習ケースのディレクトリ規約（`content/review-cases/`）
- 各演習ケースは `content/review-cases/<case-id>/` に 1 ケース = 1 ディレクトリで配置する。
  ```text
  content/review-cases/<case-id>/
  ├── meta.yaml       # メタデータ（zod スキーマ検証必須）
  ├── commits.md      # PR 概要・直前コミット履歴・前提仕様
  ├── diffs/          # ファイル単位の unified diff（01-*.diff のようにプレフィックスで順序固定）
  │   └── 01-*.diff
  └── rubric.md       # 採点基準（サーバー専用・クライアント非公開）
  ```
- `meta.yaml` にはディレクトリ名と一致する kebab-case の `id`、全ケース間で一意な正の整数 `numericId`（既存 DB の `question_id INTEGER` との互換キー）、および `difficultyLevel`（`1 | 2 | 3`）を必須定義する。
- `diffs/` 配下のファイルは `01-...diff` のようにプレフィックス付きでソート順を安定させ、UI 表示用の実ファイルパスは diff ヘッダ（`+++ b/...` / `--- a/...`）から抽出する。

### バンドル方針（フロント / サーバー物理分離）
- **ランタイム I/O 禁止**: サーバー側 API やコンポーザブルで静的 JSON / Markdown / 差分ファイル等を読み込む際、`fs.readFileSync` や `path.join(process.cwd(), ...)` を使用してはならない（サーバーレス環境で失敗するため）。
- **クライアント公開ローダー（`utils/review-cases/loader.ts`）**: Vite の `import.meta.glob(..., { eager: true, query: '?raw', import: 'default' })` を使用し、マッチ対象を `meta.yaml` / `commits.md` / `diffs/*.diff` のみに厳格限定する。**`rubric.md` は glob パターンに一切含めない**（フィルタ除外ではなくマッチさせないことでクライアントチャンクへの混入を物理防止する）。
- **Nitro サーバー専用ローダー（`server/utils/review-cases/server-loader.ts`）**: `server/` 配下は Vite ではなく Nitro（Rollup）でビルドされるため `import.meta.glob` を使用してはならない。`nuxt.config.ts` の `nitro.serverAssets`（`baseName: 'review-cases'`）と `useStorage('assets:review-cases')` 経由でケース本文およびサーバー専用 `rubric.md` を読み込む。
- **例外（SQLite）**: ローカル開発時に書き込みが必要な SQLite DB ファイルのみランタイムパス（`data/users.db` や `/tmp`）を使用する。

### 関連ドキュメント
- JSON バンドル方針: @DOCS/database/json-bundling-policy.md
- ピボット後のコンテンツ設計: @DOCS/pivot/product-and-architecture.md
