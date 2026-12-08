---
trigger: glob
globs: server/utils/auth/**, server/utils/services/{auth,session,verification,mail}*, server/api/{login,register,logout,me}*, server/api/auth/**, server/api/admin/**, composables/use{Auth,UserProgress}.ts, middleware/*
---

## ユーザー認証・認可 & 進捗状態管理規約

本システムは、Cookie ベースのセッション管理、bcrypt パスワードハッシュ化、および Resend によるメールアドレス検証を採用しています。

### 認証仕様 & 規約
- **メールアドレス検証**:
  - トークンは `crypto.randomBytes(32)` で生成し、データベース（`email_verification_tokens`）には SHA-256 ハッシュを保存する（平文保存厳禁）。
  - トークン有効期限は24時間とし、使用後は即時物理削除する。
  - メール送信には Resend を使用し、`RESEND_API_KEY` 未設定時はモックログ出力にフォールバックする。
  - 再送信 API は 60 秒以内の連打を制限（レートリミット）する。
  - 未検証ユーザーのログインは拒否し（403）、検証完了時にセッションを発行して自動ログインする。
- **セッション Cookie**: Cookie 名は `session`（7日間有効、`httpOnly: true`、`sameSite: 'lax'`、本番環境で `secure: true`）。
  - 操作ヘルパー: `@server/utils/auth/cookies.ts` (`getSessionIdFromCookie`, `setSessionCookie`, `clearSessionCookie`)
- **パスワード処理**: 平文保存は厳禁。`AuthService.hashPassword` (bcrypt コスト 10) / `verifyPassword` を使用する。
  - 実装: `@server/utils/services/auth.service.ts`
- **バックドア禁止 & 正規認証テスト前提**:
  - テスト用の固定アカウント自動作成・ログインバックドア（旧 `1@gmail.com` / `1234` 等）は Phase 0 で完全撤去済みであり、再導入を厳禁とする。
  - 統合テスト・E2E テストでは正規のユーザー登録・メール検証済みユーザー、またはテスト専用の DB セットアップを用いる。
- **サーバー側アクセス制御**: API ルートでは以下のハンドラーまたはガードを必ず使用する。
  - 認証必須 API: `defineAuthEventHandler((event, user) => ...)` または `requireAuthUser(event)`
  - 管理者専用 API: `defineAdminEventHandler((event, user) => ...)` または `requireAdminUser(event)`
  - 任意認証 API: `defineOptionalAuthEventHandler((event, user) => ...)`
  - 実装: `@server/utils/auth/handler.ts`, `@server/utils/auth/guard.ts`
- **フロントエンド状態管理**: `composables/useAuth.ts` のシングルトン状態（`isLoggedIn`, `userProfile`）を介してアクセスする。
  - ページ遷移時に `middleware/auth.global.ts` が自動で `checkAuth()` を呼び出す。
  - API 呼び出し時は `fetch(..., { credentials: 'include' })` を明示する。
- **進捗状態連動（useUserProgress）**:
  - ユーザー進捗データ（`useUserProgress`）はモジュールスコープのシングルトンとして管理され、`useAuth` の状態変化（ログイン、ログアウト、セッション復元）と自動連動する。
  - コンポーネントや各ページ側で手動で `loadProgressFromServer()` を多重呼び出ししない。
  - テスト時は状態リークを防ぐため `_resetProgressStateForTest()` を使用して前後の状態を初期化する。

### 関連ドキュメント
- 詳細設計・シーケンス図: @DOCS/auth-security/authentication.md
- 管理者画面: @pages/admin.vue
