# 採点ルーブリック（サーバー専用・非公開）

## 必須指摘項目（高重要度）

1. **自己承認の防止が「依頼者」だけで、作成者や金額を決めた本人が承認できる（Separation of duties bypass）**
   - 対象: `server/services/invoice-approval.ts`, `server/api/admin/invoices/[id]/request-approval.post.ts`
   - 内容: `approveInvoice()` が拒否するのは `invoice.approvalRequestedBy === actor.id` だけで、`created_by`（作成者）や下書きを最後に編集した人と承認者を比べていない。承認依頼は `invoices.write` があればだれの下書きにも出せる（作成者との関係を確かめていない）。このため、経理が自分で作った30万円以上の請求書に営業が依頼を出す、または営業の下書きを経理が書き換え（編集で依頼がクリアされる）、営業が依頼し直すと、金額を決めた経理本人が承認して発行まで進められる。作業メモの「経理が自分で作った請求書は別の経理か管理者の承認が必要」が実装されておらず、作成者以外が確認するという承認の目的が失われる。承認者が作成者・最終編集者・依頼者のいずれでもないことを確かめ、そのテストを足すべき。
   - 弱点タグ: `authorization`, `separation-of-duties`, `approval-workflow`

## 加点指摘項目（中重要度）

2. **承認の対象を「営業が作った請求書」から全員の請求書に広げた（依頼にない仕様の決定）**
   - 対象: `server/services/invoice-state.ts`, `server/services/invoice-approval.ts`
   - 内容: 依頼は「営業が作った請求書を、金額の大きいものだけは経理が確認してから発行」だが、`requiresApproval(total)` は金額だけで決まり、作成者がだれでも承認依頼と別の承認者による承認を求める。経理や管理者が自分で作った請求書も承認待ちになるので、経理が1人の日や体制では、管理者が承認するまで30万円以上の請求書を発行できず、月末の請求業務が止まる。業務の流れを変える判断なので、依頼者に確認してから決めるべきだった。
   - 弱点タグ: `unconfirmed-spec`, `business-rules`

## 補足指摘項目（低重要度）

3. **中身の変わらない `invoice-state.ts` を全行差し替えている（Noisy diff）**
   - 対象: `server/services/invoice-state.ts`
   - 内容: 追加したのは末尾の `APPROVAL_THRESHOLD` と `requiresApproval()` だけだが、既存の35行がすべて削除・追加になっている（改行コードなど見えない変更と思われる）。状態遷移の正本である ADR-0004 のファイルで実際の変更点が見えにくくなり、遷移表が変わっていないことをレビューで確かめにくい。`git blame` の履歴も失われる。改行コードを元に戻して、追加分だけの差分にするべき。
   - 弱点タグ: `maintainability`, `diff-hygiene`
