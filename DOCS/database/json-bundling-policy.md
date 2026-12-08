# 📦 静的 JSON ビルド時バンドル方針 (`import.meta.glob`)

本ドキュメントでは、SQL問題データや解説などの静的 JSON データをサーバーレス環境（Vercel 等）で安全かつ高速に配信・処理するためのビルド時バンドル方針について説明します。

---

## 1. 目的と課題

### サーバーレス環境におけるランタイム I/O の制約
- Vercel / AWS Lambda 等のエッジ・サーバーレス環境では、実行時に `fs.readFileSync` や `process.cwd()` を用いたローカルファイル読み込みを行うと、ファイルパス不一致やアクセス不可によるランタイムエラーの原因となります。
- 大量の JSON ファイルをリクエストのたびにディスク I/O すると、レスポンス遅延やコールドスタート時間の増大につながります。

### 解決策: ビルド時バンドル
Vite の `import.meta.glob` 機能を活用し、ビルド時にすべての静的 JSON を JavaScript バンドル内に組み込むことで、ランタイム I/O を完全に排除します。

---

## 2. 実装方針

### 2.1 Eager インポートの書き方

API ルートやデータローダー内では、以下のように `{ eager: true, import: 'default' }` を指定します：

```typescript
// 例: SQL解説・問題データのバンドルインポート
const explanationModules = import.meta.glob<Record<string, any>>(
  '../../data/sqlExplanation/*Explanation.json',
  { eager: true, import: 'default' }
);
```

- **利点**:
  - アプリケーション起動時にすべてのデータがメモリ内に展開され、I/O オーバーヘッドがゼロになります。
  - Vercel 等のサーバーレス環境でもスタンドアロンで確実に動作します。

### 2.2 型定義 (`types/import-meta.d.ts`)

TypeScript で `import.meta.glob` の型解決を行うため、プロジェクト共通の型定義ファイルを配置しています。

---

## 3. SQLite との取り扱いの違い

| 対象 | 取り扱い方針 | 理由 |
| :--- | :--- | :--- |
| **静的 JSON** (`data/**/*.json`) | ビルド時バンドル (`import.meta.glob`) | 読み取り専用データであり、ランタイム I/O を排除するため |
| **開発用 SQLite DB** (`*.db`) | ランタイムファイル I/O (`/tmp` やローカル) | 実行時にデータの書き込み・更新が発生するため |

---

## 4. データ更新時の注意点

- 静的 JSON（問題文、解説、スキーマ）を追加・修正した場合は、ビルドプロセスに反映させるため再ビルド（または Vite の HMR）が必要です。
- JSON データのスキーマ整合性保証には Zod スキーマ（`schemas/`）による自動テスト・検証を適用します。

---

## 5. 関連ドキュメント

- [システムアーキテクチャ概要](../architecture/overview.md)
- [SQL学習エンジン 設計ガイド](../architecture/sql-learning-engine.md)
- [ルール: JSONデータ管理規約](../../.agents/rules/json-data.md)
