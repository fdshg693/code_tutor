---
trigger: glob
globs: composables/useSql*.ts, components/Sql*.vue, components/DatabaseTable.vue, components/ResultTable.vue, components/sql/**, pages/sql/**, data/sql*.json, data/randomQuestions.json
---

## SQL 学習 & クイズエンジン規約

クライアントサイドで完結する SQL 実行環境および問題出題ステートマシンに関する規約です。

### アーキテクチャ & 実装規約
- **SQL 実行エンジン**: クライアント側で `alasql` を使用してインメモリ実行する。
  - 実装: `@composables/useSqlExecution.ts`
  - テーブルスキーマ・初期データは `data/sqlDatabases.json` から動的に初期化される。
- **問題状態管理**:
  - `useSqlQuestionController.ts`: クエリ実行、解答判定、AI プロンプト連携、解説遷移、および弱点自動追跡の中核コントローラー。
  - `useSqlQuestionState.ts`: 現在の問題データ、実行結果テーブル、エラー状態などのリアクティブステート。
  - 状態変更は直接 state を書き換えずコントローラーのメソッド経由で行う。
- **弱点自動追跡 & 克服フック**:
  - `useSqlQuestionController.ts` は、`executeUserSQL()` での SQL 構文・実行エラー発生時および `checkAnswer()` での結果不一致時に自動で `useUserMistakes().recordMistake()` を呼び出す。
  - 再挑戦して `checkAnswer()` で正解した際は、`useUserProgress().recordCorrectAnswer()` と併せて自動で `useUserMistakes().markResolved()`（`resolveMistake`）を呼び出し克服済みへ昇格させる。
  - 練習モード（`disableProgressRecording: true`）および AI 生成問題（`currentQA.generated === true`）では、進捗・弱点記録をすべてスキップする。
- **出題モード**:
  - 通常モード (`pages/sql/[[id]].vue`): 問題 ID に基づくシーケンシャルな出題と前へ/次へナビゲーション。
  - ランダムモード (`pages/sql/random.vue`): `randomQuestions.json` または条件に応じたランダム抽選。ナビゲーションを隠し「再抽選」ボタンを提供。
- **演習ワークスペース統合 (`SqlWorkspace.vue`)**:
  - SQL演習UI（問題ヘッダー・問題文・AI解説・実行エディタ・分析パネル・解説モーダル）を構築する際は、個別のパネルコンポーネントを直接並べず、必ず `components/sql/SqlWorkspace.vue` を使用する。
  - 画面ごとの固有UI（ランダム再抽選、練習バッジ、前後ナビゲーション）はスロット（`#header-extra`, `#navigation` 等）経由で注入する。
- **テーブル表示 & 結果比較**:
  - 表示: `@components/DatabaseTable.vue`, `@components/ResultTable.vue`
  - 判定: 期待されるクエリ結果とユーザーの実行結果をオブジェクト/配列レベルで照合。

### 関連ドキュメント
- SQL学習エンジン設計: @DOCS/architecture/sql-learning-engine.md
- ルーティング仕様: @DOCS/routing/pages-routing-guide.md
