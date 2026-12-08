# 💾 データベース抽象化レイヤー 設計ガイド

本ドキュメントでは、本アプリケーションにおけるデータベースアクセス抽象化設計（アダプターパターン、ファクトリーパターン、および SQLite / Turso の自動フォールバック機構）について説明します。

---

## 1. 設計思想とアーキテクチャ

本システムでは、開発環境（ローカル実行・CIテスト）と本番環境（Vercel サーバーレス・エッジ環境）のデータ永続化要件の違いを吸収するため、**共通インターフェース（`DatabaseAdapter`）** を介してデータベースにアクセスします。

```mermaid
graph TD
    API["API Routes / Services (server/api/*, server/utils/services/*)"]
    Factory["DatabaseFactory (server/utils/database-factory.ts)"]
    Interface["DatabaseAdapter インターフェース"]
    Turso["TursoAdapter (server/utils/turso-adapter.ts)<br/>本番 / libSQL Cloud"]
    SQLite["SqliteAdapter (server/utils/sqlite-adapter.ts)<br/>開発 / ローカルファイル"]

    API -->|database インスタンス利用| Factory
    Factory -->|生成| Turso
    Factory -->|生成 / 自動フォールバック| SQLite
    Turso -.->|implements| Interface
    SQLite -.->|implements| Interface
```

---

## 2. 使用方法

### 2.1 サービスからの呼び出し

ビジネスロジックや API ハンドラーからは、環境に依存せず同一のインターフェースで非同期呼び出しを行います。

```typescript
import { database } from '~/server/utils/database-factory';

// 環境変数（TURSO_DATABASE_URL の有無等）に応じて適切なアダプターが自動選択される
const user = await database.getUserByEmail('user@example.com');
```

### 2.2 環境変数による切り替え

| 環境変数 | 値 | 動作 |
| :--- | :--- | :--- |
| `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` | 設定あり | 自動的に `TursoAdapter` を使用（本番推奨） |
| （Turso環境変数なし） | 未設定 | 自動的に `SqliteAdapter` にフォールバック |
| `DATABASE_TYPE` | `sqlite` | 強制的に `SqliteAdapter` を使用 |
| `DATABASE_TYPE` | `turso` | `TursoAdapter` を使用 |

---

## 3. インターフェース設計 (`DatabaseAdapter`)

すべてのデータベースアダプターは以下の主要メソッド群を実装します：

- **ユーザー管理**:
  - `getUserById(id: number): Promise<UserData | null>`
  - `getUserByEmail(email: string): Promise<UserData | null>`
  - `createUser(email, username, passwordHash, isAdmin?): Promise<UserData>`
  - `updateUser(id, data): Promise<boolean>`
  - `deleteUser(id): Promise<boolean>`
  - `getAllUsers(): Promise<UserData[]>`
- **セッション管理**:
  - `createSession(sessionId: string, userId: number): Promise<void>`
  - `getSession(sessionId: string): Promise<SessionData | null>`
  - `deleteSession(sessionId: string): Promise<boolean>`
- **進捗管理**:
  - `saveProgress(userId, questionId, genre?, subgenre?, level?): Promise<void>`
  - `getUserProgress(userId: number): Promise<UserProgress[]>`
  - `resetUserProgress(userId: number): Promise<void>`

---

## 4. 拡張方法（新しいデータベースの追加）

MySQL や PostgreSQL など、新しいバックエンドを追加する場合は以下の手順で行います：

1. `DatabaseAdapter` を実装した新しいクラスを作成（例: `server/utils/mysql-adapter.ts`）
2. `DatabaseFactory.create()` に分岐を追加
3. 環境変数 `DATABASE_TYPE=mysql` で切り替え可能にする

---

## 5. 設計上の利点

1. **型安全性**: TypeScript インターフェースにより、アダプター間の挙動差異をコンパイル時に検知。
2. **ゼロ設定での開発開始**: Turso の認証情報がない場合でもローカル SQLite で即座に動作。
3. **テスタビリティ**: テスト実行時にインメモリやモックアダプターへの差し替えが容易。
4. **非同期統一**: 全メソッドが `Promise` を返す設計となっており、サーバーレスエッジ環境での非同期通信に対応。

---

## 6. 関連ドキュメント

- [Turso SDK 統合ガイド](./turso-integration.md)
- [ユーザー認証・認可仕様](../auth-security/authentication.md)
- [ルール: データベース規約](../../.agents/rules/database.md)
