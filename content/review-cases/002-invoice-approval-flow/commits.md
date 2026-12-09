# PR 概要

- **PR タイトル**: `feat(invoices): require accounting approval before issuing large invoices`
- **作成エージェント**: Claude Code
- **補足**: 請求まわりの5つの要望（取引先の複数メンバー・請求書の承認・部分入金・督促・CSV 出力）をまとめて実装した大きな PR のうち、「請求書の承認」に関係するファイルだけを抜き出したものです。
- **前提仕様**:
  - 依頼文（抜粋）: 「営業が作った請求書を、金額の大きいものだけは経理が確認してから発行するようにしたいです。基準はひとまず税込30万円以上で。営業が『承認依頼』を出して、経理が承認したら発行できる、という流れのイメージです。」
  - スタッフのロールは、管理者（`admin`、すべての権限）・経理（`accounting`）・営業（`sales`）。変更前の権限は、経理が `invoices.read` / `invoices.write` / `invoices.issue` / `invoices.void` / `payments.*` など、営業が `customers.read` / `customers.write` / `invoices.read` / `invoices.write`（下書きの作成・編集まで。発行・取消・入金は経理に依頼する）。管理画面の API は最初に `requireStaff(event, '<権限>')` を呼ぶ。
  - 請求書には作成者（`created_by`）が保存されている。下書きは、`invoices.write` を持つスタッフならだれでも編集できる（作成者に限らない）。
  - 請求書の状態は `draft` → `issued` → `paid`、発行済みは `void` にできる。遷移の可否は `server/services/invoice-state.ts` の `assertTransition()` で確かめる（ADR-0004）。発行すると番号が付き、金額が確定する。
  - 状態を変える処理はサービス層で `withTransaction()` にまとめ、同じトランザクションで `recordAudit()` を呼ぶ（ADR-0001）。
  - この PR のほかの変更（抜き出していない部分）:
    - マイグレーション `012_invoice_approval` で、`invoices` に `approval_requested_by` / `approval_requested_at` / `approved_by` / `approved_at` / `approved_total` を追加した。承認の状況（`approvalStatus`: `none` / `requested` / `approved`）は、これらの列から求める。
    - 権限 `invoices.approve` を追加し、経理と管理者に付けた（`server/utils/permissions.ts`、`docs/domain.md` の表も更新）。
    - `updateDraft()`（下書きの編集）は、承認依頼・承認の記録をクリアする。
    - `issueInvoice()`（発行）は、`requiresApproval(税込合計)` が真のとき、`approvalStatus === 'approved'` で、しかも `approved_total` が発行時の合計と一致しなければ 409 を返す。
    - 差し戻し（`POST /api/admin/invoices/[id]/reject-approval`、`invoices.approve`）は理由を残し、依頼なしの状態に戻す。
    - 承認待ちの件数をダッシュボードと請求書一覧に出す。

## コミット履歴

1. `fde1eb8` feat(invoices): require accounting approval before issuing large invoices

## エージェントの作業メモ

> 税込30万円以上の下書きは、営業が「承認依頼」を出し、経理が承認しないと発行できないようにしました。差し戻しもできます。
> 下書きを編集すると承認は無効になります。承認した金額と発行時の合計が違う場合も発行できません。承認待ちはダッシュボードと一覧で見られます。
> 承認は依頼者本人にはできません。経理が自分で作った30万円以上の請求書は、別の経理か管理者の承認が必要です。承認の対象は作成者に関わらず全員です。
> 承認の基準額は定数（`APPROVAL_THRESHOLD`）で、設定画面では変えられません。新しい権限は `invoices.approve` で、経理と管理者に付けています。
> `pnpm test`（106件）、`pnpm typecheck`、`pnpm build` は通っています。
