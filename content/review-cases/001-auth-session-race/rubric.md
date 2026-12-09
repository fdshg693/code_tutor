# 採点ルーブリック（サーバー専用・非公開）

## 必須指摘項目（高重要度）

1. **セッション固定攻撃（Session Fixation）脆弱性**
   - 対象: `server/api/login.post.ts`, `server/utils/session.ts`
   - 内容: リクエストの `session_id` Cookie をログイン後も再利用しており、さらに DB に存在しない任意文字列の `existingSessionId` までそのまま `INSERT` してセッション ID として採用している。攻撃者が事前に指定したセッション ID を被害者に踏ませることでアカウント乗っ取りが可能になる。認証成功時は必ず既存セッションを破棄し、暗号学的に安全な新しいセッション ID を再発行（ローテーション）する必要がある。
   - 弱点タグ: `session-fixation`, `authentication`

2. **認証 Cookie のセキュリティ属性（`httpOnly` / `sameSite` / `secure`）の削除**
   - 対象: `server/api/login.post.ts`
   - 内容: `setCookie` から `httpOnly: true`、`sameSite: 'lax'`、`secure` が削除されており、XSS 発生時の Cookie 窃取リスク・CSRF リスク・平文通信時の漏洩リスクが著しく高まっている。また `test/integration/login.spec.ts` からも `HttpOnly` 検証が削除されている。
   - 弱点タグ: `cookie-security`, `security`

3. **ユーザー列挙（Account Enumeration）とタイミング差**
   - 対象: `server/api/login.post.ts`
   - 内容: ユーザー未存在時だけ「このメールアドレスは登録されていません」と別メッセージを返し、かつ `bcrypt.compare` をスキップしているため、メールアドレスの登録有無が外部から判別できてしまう。前提仕様の「統一エラーメッセージを返す規約」にも違反している。
   - 弱点タグ: `account-enumeration`, `authentication`

## 加点指摘項目（中重要度）

4. **並行リクエスト時の競合状態（TOCTOU / Race Condition）および他ユーザーセッション上書きリスク**
   - 対象: `server/utils/session.ts`
   - 内容: `SELECT` 後に `UPDATE` または `INSERT` を行う非アトミックな read-modify-write になっており、同一 ID で並行ログインが発生すると UNIQUE 制約違反や上書き競合が起きる。さらに既存レコードの所有者チェックや有効期限チェックなしに `user_id` を上書きしている。
   - 弱点タグ: `concurrency`, `race-condition`

5. **セキュリティテストの改悪**
   - 対象: `test/integration/login.spec.ts`
   - 内容: セッションローテーション検証テストを「再利用する」仕様へ書き換え、`HttpOnly` 属性のチェックも削除しており、回帰防止の安全網が失われている。
   - 弱点タグ: `testing`, `security`
