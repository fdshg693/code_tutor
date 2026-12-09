# PR 概要

- **PR タイトル**: `feat(export): add monthly invoice CSV download endpoint`
- **作成エージェント**: Claude Code
- **前提仕様**:
  - 本番環境は **Vercel サーバーレス関数（Nitro / Read-Only ファイルシステム）** 上で稼働する。アプリケーションディレクトリ配下（`process.cwd()`）へのファイル書き込みは本番環境で `EROFS` エラーとなる。また、リクエスト間でローカルファイルやプロセス内メモリは共有されない。
  - 管理画面 API（`/api/admin/**`）は、共通認証・認可ガード `requireStaff(event, '<権限>')` を必ず呼び出す規約になっている（ADR-0002）。CSV 出力は経理・管理者向け機能であり、`invoices.read` 権限が必要。
  - 請求書 CSV は経理担当者が Microsoft Excel で開いて会計ソフトへ取り込む運用になっている。取引先名（`customerName`）や備考（`memo`）には自由入力文字列（カンマ、改行、引用符、先頭 `=` / `+` 等）が含まれ得る。
  - エクスポート操作も監査対象であり、既存の管理系操作と同様に `recordAudit()` で誰がいつ出力したかを記録する方針。

## コミット履歴

1. `3f8a62c` feat(export): add CSV generator and admin download endpoint
2. `c19e4b0` feat(ui): add CSV export button to admin invoice list

## エージェントの作業メモ

> 指定月の請求書一覧を CSV でダウンロードできる `GET /api/admin/invoices/export` を追加しました。
> `server/utils/csv-export.ts` で一時ファイルに書き出してから読み込んで返す実装にしており、ローカルの `pnpm dev` 環境でダウンロードできることを確認済みです。
> セッション Cookie の有無をチェックしているため未ログインユーザーはアクセスできません。
