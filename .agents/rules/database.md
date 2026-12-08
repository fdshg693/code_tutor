---
trigger: glob
globs: server/utils/db/**, server/utils/database-factory.ts
---

## データベース抽象化規約

本システムは、Turso (libSQL) と SQLite (ローカル/フォールバック) を統一インターフェースで操作する抽象化レイヤーを採用しています。

### 実装規約
- **基底クラスの継承**: すべての DB アダプターは `BaseDatabaseAdapter` を継承し、低レベル実行プリミティブメソッド（`queryOne`, `queryAll`, `execute`, `execRaw`, `close`）のみを実装する。
  - 定義: `@server/utils/db/base-adapter.ts`
- **DDL・スキーマ定義の一元化**: テーブル定義やマイグレーション用 SQL は個別のアダプターに記述せず、必ず `schema.ts` に集約する。
  - 定義: `@server/utils/db/schema.ts`
- **インターフェース準拠**: すべての DB アダプターは `DatabaseAdapter` (`IDatabaseAdapter`) を満たす。
  - 定義: `@server/utils/db/interfaces.ts`
- **インスタンス取得**: DB へのアクセスは常に `database` シングルトンを経由する。
  - 実装: `import { database } from '~/server/utils/database-factory'`
- **完全非同期（Promise）**: すべてのデータベース操作メソッドは非同期（`Promise`）で実装・呼び出しを行う（`await database.getUserByEmail(email)`）。
- **アダプター切り替えロジック**:
  - `TURSO_DATABASE_URL` および `TURSO_AUTH_TOKEN` が設定されている場合は Turso (`@libsql/client`) を利用。
  - 未設定または `DATABASE_TYPE=sqlite` の場合は SQLite (`better-sqlite3`) に自動フォールバック。
  - 実装: `@server/utils/db/turso-adapter.ts`, `@server/utils/db/sqlite-adapter.ts`
- **サーバーレス環境のパス**: SQLite 使用時、Vercel などのサーバーレス環境では書き込み可能な `/tmp/users.db` を利用するよう判定ロジックを設けること。
- **学習履歴・ブックマーク・弱点テーブルの管理 (`user_progress`, `user_bookmarks`, `user_mistakes`)**:
  - 外部キー制約には `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE` を付与し、ユーザー削除時に孤児レコードを残さないこと。
  - 同一ユーザー・同一問題の重複を防ぐため `UNIQUE(user_id, question_id)` を定義し、日時カラム（`created_at`, `last_failed_at`, `resolved_at` 等）は ISO8601 文字列（`TEXT`）で統一して保存する。
  - `user_mistakes` の再不正解時は `mistake_count` をインクリメントするとともに `is_resolved = 0`・`resolved_at = NULL` へリセットする。
  - ユーザー削除（`deleteUser`）および進捗リセット（`/api/user/reset`）時は、`user_progress`・`user_bookmarks`・`user_mistakes` を漏れなく一括クリーンアップすること。

### 関連ドキュメント
- 抽象化設計: @DOCS/database/database-abstraction.md
- Turso SDK 利用法: @DOCS/database/turso-integration.md
