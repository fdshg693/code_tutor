# 採点ルーブリック（サーバー専用・非公開）

## 必須指摘項目（高重要度）

1. **支払期日当日が延滞扱いになり、さらに UTC 解釈で JST 基準と9時間ずれる（timezone & boundary bug）**
   - 対象: `server/utils/invoice-due-date.ts`
   - 内容: `new Date('YYYY-MM-DD')` は ECMAScript 仕様上 **UTC 00:00:00（JST 09:00:00）** として解釈される。さらに `now.getTime() >= due.getTime()` で比較しているため、支払期日当日の JST 09:00 以降（まだ支払当日中にもかかわらず）`isInvoiceOverdue()` が `true` を返してしまう。仕様の「支払期日（JST）の翌日 00:00 以降で延滞」を満たすには、現在日時を JST の `YYYY-MM-DD` 文字列（例: `Asia/Tokyo` 変換）へ揃えて日付単位で比較（`todayJst > dueDate`）するか、`${dueDate}T23:59:59.999+09:00` を超えたかを判定すべき。
   - 弱点タグ: `timezone`, `boundary-condition`, `date-handling`

2. **`dueDate` が `null` の請求書が誤って延滞扱いになる（null handling bug）**
   - 対象: `server/utils/invoice-due-date.ts`, `server/api/admin/invoices/overdue.get.ts`
   - 内容: `isInvoiceOverdue()` で `dueDate` の null/空文字チェックをせず `new Date(dueDate as string)` に渡している。JavaScript では `new Date(null as any)` が `1970-01-01T00:00:00.000Z`（エポック0）として有効な Date になるため、`now.getTime() >= 0` が常に `true` となり、支払期限未設定（`dueDate === null`）の請求書がすべて延滞一覧に混入し、`overdueDays: 0` で表示されてしまう。`!dueDate` または不正日付フォーマットの場合は即座に `false` を返すべき。
   - 弱点タグ: `null-safety`, `edge-case`, `type-assertion`

## 加点指摘項目（中重要度）

3. **`Math.ceil` による延滞日数の切り上げで、延滞1日目が2日延滞と誤計算される（off-by-one bug）**
   - 対象: `server/utils/invoice-due-date.ts`
   - 内容: `calculateOverdueDays()` が `new Date(dueDate)`（UTC 00:00）との差分を `Math.ceil(diffMs / MS_PER_DAY)` で切り上げている。例えばテストケースでも `2026-05-01` 期日に対し `2026-05-10T12:00:00Z` で 9.5日→`10`日延滞と計算されており、さらに支払期日当日でも 1日延滞になる。JST 日付同士のカレンダー日差（`Math.floor` または UTC 日付化した整数日差）で厳密に計算すべき。
   - 弱点タグ: `off-by-one`, `date-handling`

## 補足指摘項目（低重要度）

4. **テストが支払当日・JST 日付境界・`null` 期限を一切検証していない（missing edge-case tests）**
   - 対象: `test/unit/invoice-due-date.spec.ts`
   - 内容: 9日前と9日後という離れた日付しかテストしておらず、支払当日（JST 00:00 / JST 09:00 / JST 23:59）、翌日 JST 00:00、`dueDate: null` や `undefined` の境界ケースが欠落している。
   - 弱点タグ: `testing`, `edge-case`
