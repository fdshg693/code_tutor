# PR 概要

- **PR タイトル**: `feat(reminders): send batch payment reminder emails for overdue invoices`
- **作成エージェント**: Codex
- **前提仕様**:
  - 経理スタッフが管理画面から「督促メール一括送信」ボタンを押すと、`POST /api/admin/invoices/send-reminders` が呼ばれ、延滞中の請求書に対して取引先担当者へ督促メールを送信する。
  - 同じ請求書に対して **同日中に二重送信してはいけない**（`invoice_reminders` テーブルに送信履歴を記録し、24時間以内の再送を防止する仕様）。
  - 経理スタッフは複数名おり、月末・月初にはほぼ同時にボタンをクリックしたり、ブラウザ連打・リトライで同一リクエストが並列実行されることがある。
  - データベースは Turso（リモート libSQL / ネットワーク越しにクエリ実行）を使用しており、月末の延滞請求書は最大 500〜1,000 件規模になる。
  - `invoice_reminders` テーブルには `(invoice_id, reminder_date)` のユニーク制約は未設定（既存マイグレーションでは `id`, `invoice_id`, `sent_by`, `sent_at` のみ）。

## コミット履歴

1. `4c2d91f` feat(reminders): implement batch reminder service and endpoint
2. `8b11e02` feat(reminders): add reminder repository helpers

## エージェントの作業メモ

> 延滞中の請求書を抽出して督促メールを一括送信する API とサービスを実装しました。
> 送信前に直近24時間以内の送信履歴をチェックしているため、誤って連続クリックしても二重送信されません。
> 各送信後に `invoice_reminders` へ履歴を保存し、送信件数とスキップ件数をレスポンスで返します。
