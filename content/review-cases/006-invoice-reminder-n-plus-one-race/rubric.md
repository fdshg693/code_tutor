# 採点ルーブリック（サーバー専用・非公開）

## 必須指摘項目（高重要度）

1. **同時実行時の TOCTOU 競合により、同一取引先へ督促メールが二重送信される（race condition / TOCTOU）**
   - 対象: `server/services/invoice-reminders.ts`, `server/repositories/invoice-reminders.ts`
   - 内容: `findLatestReminderByInvoiceId()` で送信履歴を確認してから `sendMail()` を呼び、その後に `insertReminderLog()` を行う Check-Then-Act（TOCTOU）構造になっている。さらに `invoice_reminders` テーブルに `(invoice_id, reminder_date)` などのユニーク制約もロックも無いため、複数の経理スタッフやリトライによって 2リクエストが同時実行されると、双方が「未送信」と判定して同じ請求書の督促メールを2通送ってしまう。DB に `(invoice_id, reminder_date)` の UNIQUE 制約（または排他ロック／送信予約レコードの `INSERT ... ON CONFLICT DO NOTHING`）を設けて先に送信権をアトミックに確保してからメール送信すべき。
   - 弱点タグ: `race-condition`, `concurrency`, `idempotency`

2. **ループ内で1件ごとに DB クエリを3回発行する深刻な N+1 クエリ問題（N+1 query）**
   - 対象: `server/services/invoice-reminders.ts`, `server/repositories/invoice-reminders.ts`
   - 内容: `for (const invoice of overdueInvoices)` の中で、毎回 `findLatestReminderByInvoiceId()`、`findCustomerById()`、`insertReminderLog()` を直列に発行している。リモート DB（Turso）に対して 500〜1,000 件処理すると 1,500〜3,000 回の往復が発生し、サーバーレス関数のタイムアウト（10〜60秒）を容易に超過して途中停止する。`listOverdueIssuedInvoices()` の時点で `JOIN customers` と直近24時間以内の送信履歴除外（`LEFT JOIN` / `NOT EXISTS`）をまとめて取得し、バッチサイズ制限や非同期キュー処理も検討すべき。
   - 弱点タグ: `n-plus-one`, `performance`, `database`

## 加点指摘項目（中重要度）

3. **メール送信失敗・途中中断時のエラーハンドリングと部分失敗リカバリが欠落している（partial failure）**
   - 対象: `server/services/invoice-reminders.ts`
   - 内容: ループ内の `sendMail()` や `insertReminderLog()` に `try / catch` が無く、1件でもメールアドレス不正や SMTP/Resend の一時エラーが起きると例外で全体が中断し、残りの請求書が未送信のまま 500 エラーになる。また、`sendMail()` 成功後に `insertReminderLog()` が失敗した場合に送信済み記録が残らず次回再送されてしまう。1件ごとの失敗を集計して継続する設計と、送信状態（`pending` → `sent` / `failed`）の管理を検討すべき。
   - 弱点タグ: `error-handling`, `reliability`

## 補足指摘項目（低重要度）

4. **DB クエリの snake_case カラム名とサービス層の camelCase プロパティ名が不一致（column mapping bug）**
   - 対象: `server/repositories/invoice-reminders.ts`, `server/services/invoice-reminders.ts`
   - 内容: リポジトリは `SELECT id, invoice_number, customer_id, total_amount, due_date` / `sent_at` / `billing_email` の生 `result.rows` をそのまま返しているが、サービス層は `invoice.customerId`・`latestReminder.sentAt`・`customer.billingEmail` のように camelCase で参照している。実行時に `undefined` になり全件スキップまたは `NaN` 比較を引き起こすため、SQL エイリアスまたは明示的なマッパー関数で型安全に変換すべき。
   - 弱点タグ: `type-safety`, `database`
