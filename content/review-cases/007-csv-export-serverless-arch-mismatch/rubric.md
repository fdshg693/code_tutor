# 採点ルーブリック（サーバー専用・非公開）

## 必須指摘項目（高重要度）

1. **サーバーレス環境で `process.cwd()` 配下へ `fs.writeFileSync` / `readFileSync` しており本番で確実に落ちる（serverless filesystem violation & path traversal）**
   - 対象: `server/utils/csv-export.ts`
   - 内容: `join(process.cwd(), 'tmp', 'exports')` に `mkdirSync` / `writeFileSync` / `readFileSync` を行っているが、Vercel サーバーレス環境ではプロジェクトディレクトリが Read-Only のため本番デプロイ後に `EROFS` で必ず 500 エラーになる。しかもそもそもディスクに書き出す必要がなく、インメモリで文字列または `Buffer.from(csvContent, 'utf-8')` を返せばよい。さらに、`month` クエリをバリデーションせずに `invoices-${month}.csv` のファイルパスへ結合しているためパストラバーサル（`../`）と同時リクエストによる同一ファイル上書き競合のリスクも生じている。
   - 弱点タグ: `serverless`, `architecture`, `path-traversal`

2. **共通認証・認可ガード `requireStaff()` を迂回し、Cookie の存在チェックだけで済ませている（authentication & authorization bypass）**
   - 対象: `server/api/admin/invoices/export.get.ts`
   - 内容: 既存規約の `await requireStaff(event, 'invoices.read')` を使わず、`getCookie(event, 'session_id')` が空でないことしか確認していない。これでは任意の偽造 Cookie 値（例: `session_id=anything`）を送るだけで未認証ユーザーが全請求書データを取得できるうえ、取引先ポータルユーザーや権限を持たないスタッフのアクセス制御も完全に無効化される。必ず `requireStaff(event, 'invoices.read')` を呼び出し、`month` も `/^\d{4}-\d{2}$/` で検証すべき。
   - 弱点タグ: `authentication`, `authorization`, `architecture`

## 加点指摘項目（中重要度）

3. **CSV の引用符エスケープと Excel 数式インジェクション対策が欠落している（CSV escaping & formula injection）**
   - 対象: `server/utils/csv-export.ts`
   - 内容: 配列を単純に `.join(',')` しているため、`customerName` や `memo` にカンマ・改行・ダブルクォートが含まれると列ずれ・行崩れが起きる。さらに Excel で開く運用にもかかわらず、`=`, `+`, `-`, `@` で始まるセル値の無害化（CSV Injection / Formula Injection 対策）や UTF-8 BOM の付与（Excel 文字化け対策）が行われていない。RFC 4180 準拠のエスケープと先頭危険文字の対策を実装すべき。
   - 弱点タグ: `csv-injection`, `security`, `data-integrity`

## 補足指摘項目（低重要度）

4. **`Content-Disposition` ヘッダインジェクションと監査ログ（`recordAudit`）の欠落**
   - 対象: `server/api/admin/invoices/export.get.ts`
   - 内容: `month` パラメータを未検証のまま `Content-Disposition` ヘッダに埋め込んでいるためヘッダインジェクションの余地がある。また前提仕様にある監査ログ（`recordAudit()`）の記録も漏れている。
   - 弱点タグ: `audit-log`, `input-validation`
