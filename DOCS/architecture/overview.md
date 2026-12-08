# 🏗️ システムアーキテクチャ概要

本ドキュメントでは、本アプリケーション（SQL/プログラミング学習プラットフォーム）の全体構造、技術スタック、各モジュールの責務境界、およびデータフローの概要を説明します。

---

## 1. システム全体像

本システムは、ブラウザ上での安全なコード・SQL実行体験と、堅牢なサーバーサイド（認証・進捗永続化・AI支援）を組み合わせたモダンな Nuxt 3 Web アプリケーションです。

```mermaid
graph TD
    subgraph Browser ["クライアント (Browser)"]
        UI["Vue 3 UI / Pages / Components"]
        AlaSQL["AlaSQL メモリDB (SQL学習エンジン)"]
        Sandbox["iframe + WebWorker (JSセキュアサンドボックス)"]
        AuthClient["useAuth / useUserProgress"]
    end

    subgraph Server ["サーバーサイド (Nuxt Nitro / Vercel Serverless)"]
        API["Nitro API Routes (/api/*)"]
        AuthService["Auth / Session Service"]
        DBFactory["DatabaseFactory / Adapters"]
        OpenAIClient["OpenAI Response Client"]
    end

    subgraph External ["外部連携・データストア"]
        Turso[("Turso / libSQL (本番DB)")]
        SQLite[("SQLite (開発・テストDB)")]
        OpenAI["OpenAI API (GPT-5.6 Luna)"]
        JSONData["静的JSON (問題データ / import.meta.glob)"]
    end

    UI --> AlaSQL
    UI --> Sandbox
    UI --> AuthClient
    AuthClient -->|HTTP / Cookie| API
    API --> AuthService
    API --> DBFactory
    API --> OpenAIClient
    API --> JSONData
    DBFactory --> Turso
    DBFactory --> SQLite
    OpenAIClient --> OpenAI
```

---

## 2. コア技術スタック

| レイヤー | 採用技術 | 選定理由・役割 |
| :--- | :--- | :--- |
| **Framework** | Nuxt 3 (Vue 3, Vite, Nitro) | SSR/SSG ハイブリッド対応、高速な開発体験、Nitro による軽量サーバーレスAPI |
| **Styling** | Tailwind CSS / Vanilla CSS | ユーティリティファーストによる柔軟でリッチなUI構築 |
| **Client SQL** | AlaSQL | サーバーに負荷をかけず（O(1)負荷）、各ユーザーブラウザ内で完全隔離されたメモリDBとしてSQLを実行・自動採点 |
| **Client Sandbox** | iframe (Opaque) + WebWorker | 悪意あるJavaScriptコードからDOMやクッキーを完全隔離して安全に実行 |
| **Database** | Turso (libSQL) / SQLite | クラウドエッジ対応のサーバーレスDB (Turso) とローカル開発容易性 (SQLite) の両立 |
| **Authentication** | Cookie-based Session + bcrypt | セキュア属性 (HttpOnly, SameSite=Lax) によるXSS/CSRF耐性を持つ認証 |
| **AI Integration** | OpenAI Response API | 構造化された応答生成、プロンプト分離によるSQL学習アドバイス |
| **Testing** | Vitest + Playwright | ユニット/コンポーネントテスト (Vitest) とブラウザ自動化E2E (Playwright) |

---

## 3. ディレクトリ構成と責務境界

```
code-tutor/
├── .agents/               # AIエージェント向けルール・スキル (.agents/rules/)
├── DOCS/                  # 📚 プロジェクト詳細設計・技術解説（本ディレクトリ）
├── assets/                # CSS, 画像などの静的アセット
├── components/            # Vue コンポーネント（UI部品、エディタ、モーダル等）
├── composables/           # フロントエンドビジネスロジック・リアクティブ状態
│   ├── ai/                # AI関連フック
│   ├── useAuth.ts         # ユーザー認証・ログイン状態管理
│   ├── useSqlDb.ts        # AlaSQL初期化・管理
│   └── useUserProgress.ts # 進捗管理（ローカル ↔ サーバー同期）
├── data/                  # 静的学習データ・問題解説JSON
│   └── sqlExplanation/    # SQL問題定義・解説データ
├── middleware/            # Nuxt ルートミドルウェア（auth.global.ts, admin.ts）
├── pages/                 # ファイルベースルーティング（Nuxt 3 画面群）
├── public/                # 静的公開ファイル（sandbox.html 等）
├── schemas/               # Zod バリデーションスキーマ
├── server/                # Nitro サーバーサイド実装
│   ├── api/               # API エンドポイント (/api/login, /api/me 等)
│   └── utils/             # サーバーユーティリティ（DB Adapter, Auth Service 等）
└── test/                  # Vitest / Playwright テストコード
```

---

## 4. 領域別ドキュメント案内

各領域の詳細な設計・実装方針・運用手順については、以下のドキュメントを参照してください：

- **アーキテクチャ・学習エンジン**:
  - [SQL学習エンジンの詳細設計](./sql-learning-engine.md)
- **認証・セキュリティ**:
  - [ユーザー認証・認可仕様](../auth-security/authentication.md)
  - [セキュアJavaScriptサンドボックス実行](../auth-security/sandbox-execution.md)
- **データベース・データ管理**:
  - [データベース抽象化設計](../database/database-abstraction.md)
  - [Turso SDK (libSQL) 統合ガイド](../database/turso-integration.md)
  - [静的JSONバンドル方針](../database/json-bundling-policy.md)
- **AI機能**:
  - [OpenAI Response API 活用ガイド](../ai/openai-response-api.md)
- **ルーティング・UI**:
  - [Nuxt 3 ページ・ルーティング規約](../routing/pages-routing-guide.md)
- **テスト**:
  - [テスト開発総合ガイド](../testing/test-development-guide.md)
