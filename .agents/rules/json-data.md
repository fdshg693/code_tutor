---
trigger: glob
globs: data/**, schemas/**, scripts/generate-json-schemas.ts, test/unit/data/**
---

## 静的 JSON データ管理 & バンドル規約

Vercel 等のサーバーレス環境で安全に動作させるため、静的 JSON の読み込み方針およびスキーマ検証規約を定めています。

### バンドル方針（ビルド時解決）
- **ランタイム I/O 禁止**: サーバー側 API やコンポーザブルで静的 JSON を読み込む際、`fs.readFileSync` や `path.join(process.cwd(), ...)` を使用してはならない（サーバーレス環境で失敗するため）。
- **`import.meta.glob` の利用**: 複数 JSON や解説データの読み込みには Vite の `import.meta.glob` を `eager: true` で使用してビルド時にバンドルする。
  ```typescript
  // 実装例（server/api/explanation.get.ts など）
  const modules = import.meta.glob('../../data/sqlExplanation/*Explanation.json', { eager: true, import: 'default' });
  ```
- **例外（SQLite）**: 書き込みが必要な SQLite DB ファイルのみランタイムパス（`/tmp` 等）を使用する。

### スキーマ検証 & 整合性保証
- **スキーマ定義**: `schemas/*.schema.json` または Zod によるスキーマ定義に準拠する。
- **事前検証**: ビルド前（`prebuild`, `pregenerate`）に `pnpm test:data` が自動実行され、データの破損や ID 重複を検知する。
- **スキーマ生成**: `pnpm generate:schemas` (`scripts/generate-json-schemas.ts`) で Zod から JSON Schema を再生成可能。

### 関連ドキュメント
- JSON バンドル方針: @DOCS/database/json-bundling-policy.md
- データ定義: @data/index.ts
