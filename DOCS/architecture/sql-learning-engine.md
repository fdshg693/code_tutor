# 🧩 SQL学習エンジン 設計・実装ガイド

本ドキュメントでは、ブラウザ上で動作するSQL学習環境（AlaSQL実行基盤、テーブル隔離モデル、クエリ書き換え・実行、採点・照合アルゴリズム、学習進捗の同期フロー、および**マルチユーザー対応性とスケーラビリティ**）について詳細に説明します。

---

## 1. 概要とアーキテクチャ

本アプリケーションのSQL学習機能は、**ブラウザ完結型のクライアントサイド実行（Client-Side In-Memory Execution）** を採用しています。
サーバー側でRDBMSプロセスやコンテナを起動・管理してクエリを実行するのではなく、ユーザーのブラウザメモリ空間上で動く [AlaSQL](https://github.com/AlaSQL/alasql) エンジンを利用して安全かつ超低レイテンシでSQLを実行・採点します。

```mermaid
sequenceDiagram
    autonumber
    actor User as ユーザー (Browser)
    participant UI as SQL問題画面 (pages/sql/*)
    participant Ctrl as useSqlQuestionController
    participant Exec as useSqlExecution
    participant Utils as useSqlTableUtils
    participant AlaSQL as AlaSQL インメモリDB (Client)
    participant Progress as 進捗管理 (useUserProgress)
    participant API as サーバーAPI (/api/progress)
    participant Turso as 本番DB (Turso / SQLite)

    Note over UI,AlaSQL: 【1. 初期化・テーブル隔離フェーズ】
    User->>UI: 問題ページを開く / 問題を切り替える
    UI->>Ctrl: loadQuestion(question)
    Ctrl->>Utils: createUserCopyTables() & createAnswerCopyTables()
    Utils->>AlaSQL: 初期データから tableName_user / tableName_answer テーブルを作成

    Note over UI,AlaSQL: 【2. ユーザーSQL実行フェーズ】
    User->>UI: SQLクエリを入力して「実行」または「回答判定」
    UI->>Ctrl: executeUserSQL()
    Ctrl->>Exec: executeUserSQL(sql, currentQA, result, userAnswerColumns)
    Exec->>Utils: executeSQLWithTablePostfix(sql, 'user', dbNames)
    Note over Utils: テーブル名を正規表現で tableName_user に置換
    Utils->>AlaSQL: 置換後SQLを実行
    AlaSQL-->>Utils: レコード配列 + カラム情報返却
    opt DML/DDL等で showRecordsSql が定義されている場合
        Utils->>AlaSQL: showRecordsSql（_user置換済）を実行して変更後状態を取得
    end
    Exec-->>Ctrl: result.value, userAnswerColumns.value を更新
    Exec->>Utils: createUserCopyTables() で副作用を安全にリセット
    Ctrl-->>UI: 実行結果テーブルを表示

    Note over UI,Turso: 【3. 採点・結果照合フェーズ】
    User->>UI: 「解答を送信（判定）」
    Ctrl->>Exec: checkAnswer()
    Exec->>Utils: executeSQLWithTablePostfix(correctSql, 'answer', dbNames)
    Utils->>AlaSQL: 模範解答SQLを実行（tableName_answerに対して実行）
    AlaSQL-->>Exec: 正解結果 (correctResult) 返却
    Exec->>Exec: lodash.isEqual(result.value, correctResult.value) で深層比較
    
    alt 正解の場合 (isEqual === true)
        Exec-->>Ctrl: isCorrect = true
        Ctrl->>Progress: recordCorrectAnswer(questionId, genre, subgenre, level)
        alt ログイン中
            Progress->>API: POST /api/progress { questionId, ... }
            API->>Turso: 学習進捗レコードをINSERT/UPDATE
        else 未ログイン
            Progress->>Progress: localStorage に進捗保存
        end
        Ctrl-->>UI: 正解ステータス + 解説モーダル解放
    else 不正解またはエラーの場合
        Exec-->>Ctrl: isCorrect = false / sqlErrorDisplay
        Ctrl-->>UI: 不正解通知 + エラーメッセージ / 差分表示
    end
```

---

## 2. ユーザーSQLの評価と結果取得の仕組み

ユーザーが入力したSQLがどのように安全に評価され、結果が取得されるのか、その詳細な内部ステップは以下の通りです。

### ステップ 1: テーブルの複製と空間分離 (`useSqlTableUtils.ts`)
問題が読み込まれると、マスターの初期データ（`data/sqlDatabases.json`）を元に、同一ブラウザ内の AlaSQL メモリDB上に2つの独立したテーブルセットが作成されます。
- **`{tableName}_user`**: ユーザーが実行・試行錯誤するための作業用テーブル
- **`{tableName}_answer`**: システムの模範解答を実行するための比較用テーブル

```typescript
// useSqlTableUtils.ts の抜粋（テーブル作成ロジック）
dbs.forEach((tbl: DatabaseTable) => {
  const copyTableName = `${tbl.name}_${postfix}`; // 例: employees_user / employees_answer
  if ($alasql.databases.ALASQL.tables[copyTableName]) {
    $alasql(`DROP TABLE ${copyTableName};`);
  }
  const colsDef = tbl.columns.join(',');
  $alasql(`CREATE TABLE ${copyTableName} (${colsDef});`);
  tbl.rows.forEach((row) => {
    // 初期レコードを INSERT
  });
});
```

### ステップ 2: テーブル名の動的置換 (`executeSQLWithTablePostfix`)
ユーザーは通常通り `SELECT * FROM employees` のようにテーブル名を記述します。実行時に、単語境界正規表現（`\b${tableName}\b`）を用いて、クエリ内のテーブル名のみを自動的に `{tableName}_user` に書き換えます。

```typescript
// テーブル名のみを安全に置換
let replacedSql = sqlText;
dbNames.forEach((name: string) => {
  const re = new RegExp(`\\b${name}\\b`, 'g');
  replacedSql = replacedSql.replace(re, `${name}_${postfix}`);
});
const res = $alasql(replacedSql);
```

これにより、ユーザーが意識することなく完全に隔離された作業用テーブルに対してクエリが適用されます。

### ステップ 3: DML/DDLクエリの可視化 (`showRecordsSql`)
`INSERT`, `UPDATE`, `DELETE`, `CREATE` などのDML/DDLクエリは、実行してもレコード配列ではなく更新件数や完了ステータスしか返しません。
そのため、問題データに `showRecordsSql`（例: `SELECT * FROM employees`）が定義されている場合は、クエリ実行直後に変更後のテーブル内容を取得し、UIの「実行結果」テーブルに反映させます。

### ステップ 4: 判定アルゴリズム (`checkAnswer` & `lodash/isEqual`)
ユーザーの実行結果 `result.value` と、模範解答を `{tableName}_answer` に対して実行した `correctResult.value` を比較します。

```typescript
// useSqlExecution.ts
isCorrect.value = isEqual(toRaw(result.value), toRaw(correctResult.value));
```

- **構造比較**: カラム名、カラム数、順序の整合性。
- **データ比較**: 各行の各カラムの値、データ型（数値/文字列/NULL等）、行数の完全一致。
- **副作用リセット**: 実行後は `finally` 句で再度テーブルを初期化するため、何度クエリを失敗・再実行しても常に初期状態から安全に再試行できます。

---

## 3. 👥 マルチユーザー対応性とスケーラビリティ

### 💡 クライアントサイド完結モデルの最大の強み

一般的なWebアプリケーションで「ユーザーが自由に入力したSQLを実行する」場合、以下のような重大なマルチユーザー課題が発生します：
1. **サーバーCPU/メモリの枯渇**: 多数のユーザーが同時に重いクエリ（直積JOIN、集約関数等）を実行するとサーバーが過負荷でダウンする。
2. **データ破壊とマルチテナント干渉**: ユーザーAが `DELETE FROM users` や `DROP TABLE` を実行すると、ユーザーBの学習環境まで破壊される。
3. **セキュリティ脅威 (SQL Injection / RCE)**: サーバーのDBやホストOSに不正アクセスされるリスク。

本システムでは、**SQL実行エンジンを完全に各ユーザーのブラウザ（AlaSQL）へオフロード** することで、これらの問題を根本から解決しています。

```
【従来のサーバー実行方式】
ユーザーA (Browser) ──┐
ユーザーB (Browser) ──┼──> [ サーバー側 RDBMS ] ──> ⚠️ 負荷集中・データ汚染・同時実行制限
ユーザーC (Browser) ──┘

【本システムのクライアントサイド実行方式】
ユーザーA (Browser) ──> [ ブラウザ内 AlaSQL (ユーザーA専用メモリ) ] ─┐
ユーザーB (Browser) ──> [ ブラウザ内 AlaSQL (ユーザーB専用メモリ) ] ─┼─> (正解時のみ軽量進捗API) ─> [ サーバー / Turso ]
ユーザーC (Browser) ──> [ ブラウザ内 AlaSQL (ユーザーC専用メモリ) ] ─┘
```

### 📊 マルチユーザー環境における特性比較

| 項目 | 本システムの挙動・耐性 | 解説・評価 |
| :--- | :--- | :--- |
| **同時接続数スケーラビリティ** | **理論上 無限（$O(1)$ サーバー負荷）** | SQL実行そのものはクライアント端末のCPU/メモリで行われるため、10人でも100,000人でもサーバーのクエリ実行負荷は **ゼロ** です。 |
| **ユーザー間のデータ完全分離** | **完全隔離（100% アイソレーション）** | 各ユーザーのブラウザメモリ空間が独立したサンドボックスです。ユーザーAがどんなクエリを実行しても、ユーザーBには一切影響しません。 |
| **セキュリティ・耐攻撃性** | **安全（サーバー侵害リスクなし）** | サーバー側でユーザーの生SQLを評価・実行するエンドポイントが存在しないため、SQLインジェクション攻撃やサーバーDB破壊は物理的に不可能です。 |
| **サーバー側の負荷と責務** | **極小（軽量な進捗保存のみ）** | サーバーが担当するのは「正解時の進捗レコード保存（`/api/progress`）」と「AI解説（`/api/ai/*`）」のみです。Turso (libSQL Edge) と Vercel Serverless の組み合わせで高効率にスケールします。 |

---

## 4. クライアントサイド実行の制約事項と考慮点 (Trade-offs)

本アーキテクチャを採用する上での制約と設計上の配慮事項は以下の通りです：

1. **データセットのサイズ**:
   - ブラウザのメモリ上で動作するため、数千万行のようなビッグデータの処理には不向きです。
   - 学習・クイズ用途（数十〜数百行のサンプルデータ）に特化しているため、極めて高速（数ミリ秒）に動作し、メモリ消費も数MB程度に収まります。
2. **AlaSQL の SQL 互換性**:
   - AlaSQL は主要な SQL-92 / SQL-99 構文、JOIN、集約関数、ウィンドウ関数、サブクエリ等を幅広くサポートしていますが、特定RDBMS（PostgreSQL, Oracle, SQL Server等）の極めて特殊な独自拡張関数やストアドプロシージャには一部非対応な場合があります。
3. **ブラウザスペック依存**:
   - 意図せぬ巨大な直積JOIN（CROSS JOIN）などをユーザーが記述した場合、クライアントブラウザのタブが一時的に重くなる可能性があります（他のユーザーやサーバーには無影響）。

---

## 5. コアコンポーネント構成一覧

| コンポーザブル / モジュール | 責務 |
| :--- | :--- |
| **`plugins/alasql.client.ts`** | Nuxt クライアントプラグイン。アプリ起動時に AlaSQL DB (`ALASQL`) を作成し、初期データをロード。 |
| **`composables/useSqlDb.ts`** | 静的JSON（`sqlDatabases.json`）のテーブル定義・シードデータの管理と取得。 |
| **`composables/useSqlTableUtils.ts`** | `_{postfix}` 付きの作業用テーブル複製（`createCopyTables`）および正規表現テーブル名置換実行（`executeSQLWithTablePostfix`）。 |
| **`composables/useSqlExecution.ts`** | ユーザーSQLおよび模範解答SQLの実行制御、エラーハンドリング、`lodash/isEqual` による結果照合。 |
| **`composables/useSqlQuestionController.ts`** | 問題のロード、SQL実行、正解時の進捗記録トリガー、AIアシスタント連携の中核コントローラー。 |
| **`composables/useUserProgress.ts`** | 解答結果のローカル保存（未ログイン時）およびサーバーAPI連携（ログイン時）。 |

---

## 6. 問題データ定義構造 (`data/sqlExplanation/`)

各問題データは JSON 形式で管理され、Vercel サーバーレス環境での動作を保証するためビルド時に静的バンドルされます。

```typescript
interface SqlQuestion {
  id: number;                // 問題固有ID
  genre: string;             // 大分類（例: "DML", "DQL", "DDL"）
  subgenre: string;          // 中分類（例: "SELECT_BASIC", "JOIN", "GROUP_BY"）
  level: number;             // 難易度 (1〜5)
  title: string;             // 問題タイトル
  description: string;       // 問題文・要件
  initialSql: string;        // テーブル作成・データ投入用SQL (または DbName 参照)
  answer: string;            // 模範解答SQL
  showRecordsSql?: string;   // DML/DDL実行後の結果表示用SQL
  explanation: {             // 解説データ
    summary: string;
    points: string[];
    relatedDocs?: string[];
  };
}
```

---

## 7. 関連ドキュメント

- [システムアーキテクチャ概要](./overview.md)
- [静的JSONバンドル方針](../database/json-bundling-policy.md)
- [データベース抽象化設計（進捗永続化）](../database/database-abstraction.md)
- [ルール: SQLクイズ規約](../../.agents/rules/sql-quiz.md)
