# 🧪 テスト開発総合ガイド - Nuxt Memo App

本ドキュメントでは、本アプリケーションにおけるテスト戦略、Vitest によるユニット/統合テスト、および Playwright による E2E テストの作成・実行手順について説明します。

---

## 1. テスト戦略とピラミッド

| テスト種別 | フレームワーク | 対象領域 | 実行頻度 |
| :--- | :--- | :--- | :--- |
| **ユニット・統合テスト** | **Vitest** + `@vue/test-utils` | コンポーザブル (`useSqlQuiz`, `useAuth` 等)、AlaSQL実行ロジック、サーバーAPI、UIコンポーネント | コミット時 / CI (高速) |
| **E2E テスト** | **Playwright** | ユーザー登録/ログインフロー、SQL問題の解答〜正解判定〜進捗保存、管理者操作 | プルリクエスト / リリース前 |

---

## 2. Vitest によるユニット・統合テスト

### 2.1 実行コマンド

```bash
# 全ユニットテストの実行
npm run test:unit
# または
npx vitest run

# ウォッチモード
npx vitest

# カバレッジレポート生成
npx vitest run --coverage
```

### 2.2 テスト作成のベストプラクティス

1. **コンポーザブルのテスト (`test/composables/`)**:
   - `useSqlDb`: AlaSQLの初期化・クエリ実行結果の検証。
   - `useAuth`: ログイン/ログアウト時のリアクティブ状態の変化検証。
2. **モックの適切な利用**:
   - 外部ネットワーク通信（OpenAI API, Turso リモート接続）は `vi.mock` やローカル SQLite アダプターを用いて決定論的にテストします。

---

## 3. Playwright による E2E テスト

### 3.1 実行コマンド

```bash
# E2E テストの実行
npx playwright test

# UIモードでのデバッグ実行
npx playwright test --ui

# レポートの表示
npx playwright show-report
```

### 3.2 主要 E2E シナリオ

- **シナリオ 1: SQLクイズ解答フロー**
  - 問題ページにアクセス → 正しい SQL をエディタに入力 → 実行ボタン押下 → 正解判定と解説モーダルが表示されることを検証。
- **シナリオ 2: 認証・進捗同期フロー**
  - 新規ユーザー登録 → 問題に解答 → プロフィール画面で進捗がカウントされていることを検証 → ログアウト。
- **シナリオ 3: セキュアサンドボックス検証**
  - Playground 画面で `fetch` などの禁止コードを実行 → エラーとして正しくブロックされることを検証。

---

## 4. 関連ドキュメント

- [システムアーキテクチャ概要](../architecture/overview.md)
- [SQL学習エンジン 設計ガイド](../architecture/sql-learning-engine.md)
- [ルール: テスト規約](../../.agents/rules/testing.md)
