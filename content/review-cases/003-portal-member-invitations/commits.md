# PR 概要

- **PR タイトル**: `feat(portal): let customers invite colleagues as portal members`
- **作成エージェント**: Claude Code
- **補足**: 請求まわりの5つの要望（取引先の複数メンバー・請求書の承認・部分入金・督促・CSV 出力）をまとめて実装した大きな PR のうち、「取引先の複数メンバー」に関係するファイルだけを抜き出したものです。
- **前提仕様**:
  - 依頼文（抜粋）: 「いまは取引先1社につきポータルのアカウントが1つですが、取引先の経理と現場の担当者など、複数人で使いたいという声が多いです。取引先側で、同じ会社のメンバーを招待して増やせるようにしてください。メール送信の仕組みはすでにあるので、招待もメールで届くと助かります。」
  - アプリは請求書の社内管理画面と、取引先向けポータルからなる（Nuxt 4 + Nitro、SQLite）。取引先ポータルの利用者はロール `customer` で、`users.customer_id` に所属する取引先を持つ。ポータルの API は最初に `requireCustomer(event)` を呼び、セッションから得た `customerId` で自社のデータに絞る。社内スタッフの API は `requireStaff(event, '<権限>')` を呼ぶ。`customers.write` は管理者・経理・営業が持つ。
  - 変更前は、社内スタッフが取引先ごとに1つだけポータルのアカウントを発行していた（初期パスワードを別経路で伝える方式）。`users.customer_id` には一意インデックスがあった。
  - ログインでは `disabled_at` のあるユーザーを拒否する。セッションは DB の `sessions` テーブルで管理し、`deleteSessionsOfUser()` で消すとそのユーザーはログアウトされる。
  - 状態を変える処理はサービス層で `withTransaction()` にまとめ、同じトランザクションで `recordAudit()` を呼ぶ（ADR-0001）。
  - メールはリクエストの中で送らない。業務処理のトランザクションで `enqueueEmail()` を呼び、宛先・件名・本文を `email_outbox` テーブルに積む。毎分の定期処理（`POST /api/internal/outbox/flush`）が送り、送った行は `sent`、5回失敗した行は `failed` としてテーブルに残る（ADR-0006）。
  - DB ファイルは本番コンテナのボリューム上にあり、バックアップは別に取っている（ADR-0003）。
  - スキーマ変更は `server/db/migrations/NNN_*.ts` を追加して行い、適用済みのマイグレーションは書き換えない（ADR-0003）。
  - この PR のほかの変更（抜き出していない部分）:
    - ポータルに、メンバー一覧（`GET /api/portal/members`）と招待の取消（`DELETE /api/portal/members/invitations/[id]`）を追加した。どちらも `requireCustomer()` の `customerId` を使って、同じサービス関数（`listMembers()` / `cancelInvitation()`）を呼ぶ。
    - 管理画面の取引先ページから、社内スタッフ（`customers.write`）も同じサービス関数で招待・招待の取消・メンバーの無効化と有効化をできる。スタッフが初期パスワードでアカウントを直接発行する機能も残し、1社に複数作れるようにした。
    - 招待メールは `notifyPortalInvitation()` が `enqueueEmail()` で積む。本文には、招待元の会社名、招待した人の表示名、リンク `${appUrl()}/invite/<token>`、有効期限が入る。
    - 招待リンクの画面（`/invite/[token]`）は未ログインで開く。`GET /api/auth/invitations/[token]` で会社名とメールアドレスを表示し、`POST /api/auth/invitations/[token]/accept` で表示名とパスワードを決めて参加する。
    - `customer_invitations` とメンバー管理を扱うリポジトリ関数（`revokePendingInvitationsFor()`、`listPendingInvitations()` など）を追加した。`listPendingInvitations()` は、承諾も取消もされていない期限内の招待を返す。

## コミット履歴

1. `43932b1` feat(portal): let customers invite colleagues as portal members

## エージェントの作業メモ

> 取引先1社でポータルのアカウントを複数持てるようにしました。ポータルのメンバーが同じ会社の人をメールで招待でき、
> 招待された人はリンク（7日間有効・1回だけ使えます）から表示名とパスワードを決めて参加します。メンバーの無効化もできます。
> 社内スタッフも取引先の画面から招待・無効化ができ、メールを使わない直接発行も残しています。
> 招待メールを外部へ大量に送る用途に悪用されないよう、未承諾の招待は1社10件までにしています。
> ポータルのメンバーに権限差はなく、全員が同じ請求書を見られ、だれでも招待・無効化ができます。「招待できるのは代表者だけ」にしたい場合は別途対応が必要です。
> `pnpm test`（106件）、`pnpm typecheck`、`pnpm build` は通っています。画面はブラウザでは動かしておらず、型検査とビルドまでの確認です。
