---
trigger: glob
globs: data/**, content/**
---

## 静的データ管理 & バンドル規約

Vercel 等のサーバーレス環境で安全に動作させるため、静的データ・演習ケースの読み込み方針を定めています（旧 SQL 用 JSON 群・JSON Schema・`pnpm test:data` は Phase 0 で撤去済み）。

### バンドル方針（ビルド時解決）
- **ランタイム I/O 禁止**: サーバー側 API やコンポーザブルで静的 JSON / Markdown / 差分ファイル等を読み込む際、`fs.readFileSync` や `path.join(process.cwd(), ...)` を使用してはならない（サーバーレス環境で失敗するため）。
- **`import.meta.glob` の利用**: 複数ファイルやレビュー演習ケース（Phase 1 の `content/review-cases/` 等）の読み込みには Vite の `import.meta.glob` を `eager: true`（テキスト資産は `query: '?raw'` 併用）で使用してビルド時にバンドルする。
  ```typescript
  // 例: ビルド時に静的バンドル
  const caseFiles = import.meta.glob('../../content/review-cases/**/*', { eager: true, query: '?raw', import: 'default' })
  ```
- **採点基準（ルーブリック）の隔離**: `rubric.md` 等の採点基準ファイルはサーバー側モジュールからのみ読み込み、クライアントバンドルへ露出させない。
- **例外（SQLite）**: ローカル開発時に書き込みが必要な SQLite DB ファイルのみランタイムパス（`data/users.db` や `/tmp`）を使用する。

### 関連ドキュメント
- JSON バンドル方針: @DOCS/database/json-bundling-policy.md
- ピボット後のコンテンツ設計: @DOCS/pivot/product-and-architecture.md
