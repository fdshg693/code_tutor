# PR 概要

- **PR タイトル**: `feat(invoices): add overdue invoice detection and overdue days calculation`
- **作成エージェント**: Cursor
- **前提仕様**:
  - 請求書（`invoices`）の `due_date` カラムは `YYYY-MM-DD` 形式の日付文字列（または下書き・スポット案件で未設定の場合は `null`）で保存される。
  - 業務上の基準タイムゾーンは日本標準時（JST / `Asia/Tokyo`, UTC+9）。本番サーバー（Vercel / Linux コンテナ）のシステムタイムゾーンは **UTC** で稼働している。
  - 「支払期限切れ（延滞）」の業務定義は、**支払期日（JST）の翌日 00:00 以降になっても未入金（`status === 'issued'`）であること**。支払期日当日はまだ期限内であり、延滞一覧には含めない。
  - 管理画面 API は `requireStaff(event, 'invoices.read')` で認可し、`GET /api/admin/invoices/overdue` で延滞請求書一覧と延滞日数を返す。

## コミット履歴

1. `7a91c04` feat(invoices): add overdue date utility and overdue invoices endpoint
2. `9e30d18` test(invoices): add unit tests for overdue helper

## エージェントの作業メモ

> 支払期限を過ぎた未入金請求書を抽出するユーティリティと API エンドポイントを追加しました。
> `isInvoiceOverdue()` と `calculateOverdueDays()` を `server/utils/invoice-due-date.ts` に実装し、一覧 API から呼び出しています。
> 単体テストは `pnpm test` で全件グリーンを確認済みです。
