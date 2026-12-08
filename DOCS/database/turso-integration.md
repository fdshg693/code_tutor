# 🚀 Turso SDK (libSQL) 統合・運用ガイド

本ドキュメントでは、本プロジェクトの本番環境データベースとして採用されている **Turso (libSQL)** の接続構成、SDK利用方法、Vercel サーバーレスデプロイ時のベストプラクティス、およびトラブルシューティングについてまとめます。

---

## 1. 概要と採用理由

Turso は SQLite 互換のサーバーレス分散データベースです。

### 採用メリット
- **SQLite完全互換**: 開発時にローカル SQLite で記述したクエリやスキーマ定義が本番でもそのまま動作。
- **エッジ高速応答**: HTTP / WebSocket 経由でエッジロケーションから超低レイテンシでアクセス可能。
- **サーバーレス適性**: 常時接続プールを維持できない Vercel Functions などの環境でも安定して動作。

---

## 2. クライアント初期化と接続構成

公式 TypeScript SDK（`@libsql/client`）を使用しています。

### 基本設定

```typescript
import { createClient, type Client } from '@libsql/client';

const client = createClient({
  url: process.env.TURSO_DATABASE_URL!,      // libsql://your-database.turso.io
  authToken: process.env.TURSO_AUTH_TOKEN!   // 認証JWTトークン
});
```

### Nuxt Runtime Config (`nuxt.config.ts`)

```typescript
export default defineNuxtConfig({
  runtimeConfig: {
    // サーバーサイドでのみ参照可能
    tursoUrl: process.env.TURSO_DATABASE_URL,
    tursoAuthToken: process.env.TURSO_AUTH_TOKEN,
    databaseType: process.env.DATABASE_TYPE || 'turso'
  }
});
```

---

## 3. 本プロジェクトでの実装パターン (`server/utils/turso-adapter.ts`)

### 3.1 クライアントの再利用と初期化保証
サーバーレス関数内での多重初期化を防ぐため、アダプターインスタンス内でクライアントを保持し、テーブル作成などの初期化は Promise で完了を保証します。

```typescript
export class TursoAdapter implements DatabaseAdapter {
  private client: Client;
  private initPromise: Promise<void>;

  constructor() {
    this.client = createClient({
      url: process.env.TURSO_DATABASE_URL!,
      authToken: process.env.TURSO_AUTH_TOKEN!
    });
    this.initPromise = this.initTables();
  }

  private async ensureInitialized(): Promise<void> {
    await this.initPromise;
  }
}
```

### 3.2 パラメータ化クエリによる SQL インジェクション防止
ユーザー入力値は必ず `args` 配列を用いたプレースホルダー渡しを行います。

```typescript
// ✅ 安全なパラメータ化クエリ
await this.client.execute({
  sql: `SELECT * FROM users WHERE email = ?`,
  args: [email]
});

// ❌ 文字列連結は禁止（脆弱性の原因）
// await this.client.execute(`SELECT * FROM users WHERE email = '${email}'`);
```

### 3.3 トランザクション処理
複数のテーブル更新（例: ユーザー作成と初期進捗セットアップ）を原子的に実行する場合：

```typescript
const transaction = await this.client.transaction();
try {
  await transaction.execute({
    sql: `INSERT INTO users (email, username, ...) VALUES (?, ?, ...)`,
    args: [email, username, ...]
  });
  await transaction.commit();
} catch (error) {
  await transaction.rollback();
  throw error;
}
```

---

## 4. Vercel デプロイメント手順

1. **Turso データベースの作成**:
   ```bash
   turso db create code-tutor-db
   turso db show code-tutor-db --url
   turso db tokens create code-tutor-db
   ```
2. **Vercel 環境変数の設定**:
   - `TURSO_DATABASE_URL`: `libsql://code-tutor-db-[user].turso.io`
   - `TURSO_AUTH_TOKEN`: 発行された認証トークン
   - `DATABASE_TYPE`: `turso`

---

## 5. トラブルシューティング

| エラー事象 | 主な原因 | 解決策 |
| :--- | :--- | :--- |
| `SQLITE_AUTH: not authorized` | `TURSO_AUTH_TOKEN` の誤り・期限切れ | トークンを再生成し、環境変数を更新して再デプロイ |
| `network connection timeout` | エッジネットワークの一時的不通 | 再試行ロジックの確認、Turso 稼働ステータス確認 |
| `UNIQUE constraint failed: users.email` | 既存メールアドレスの重複登録 | API 側で 409 Conflict または分かりやすいバリデーションエラーを返却 |

---

## 6. 関連ドキュメント

- [データベース抽象化レイヤー](./database-abstraction.md)
- [ユーザー認証・認可仕様](../auth-security/authentication.md)
- [ルール: データベース規約](../../.agents/rules/database.md)
