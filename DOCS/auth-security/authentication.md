# 🔐 ユーザー認証・認可 仕様・設計ドキュメント

本ドキュメントでは、本アプリケーションにおけるユーザー認証・認可システムのアーキテクチャ、データモデル、サーバー/フロントエンドの実装、およびセキュリティ対策についてまとめます。

---

## 1. 概要とアーキテクチャ

本システムは、**Cookie ベースのセッション管理**、**bcrypt によるパスワードハッシュ化**、および **Resend によるメールアドレス検証（Email Verification）** を採用したセキュアな認証システムです。
データベース層は SQLite (開発・ローカル) および Turso (本番・エッジ環境) をサポートする抽象化レイヤーを介して永続化されています。

### 1.1 サインアップ & メールアドレス検証フロー概要図

```mermaid
sequenceDiagram
    autonumber
    actor User as ユーザー (ブラウザ)
    participant UI as フロントエンド (Vue / useAuth)
    participant API as サーバーAPI (/api/register, /api/auth/verify-email)
    participant Guard as 認証・検証サービス (Verification/Mail Service)
    participant DB as データベース (SQLite / Turso)
    participant Mail as メール配信 (Resend)

    Note over User, Mail: 1. サインアップ & 検証メール送信
    User->>UI: メールアドレス & パスワード入力
    UI->>API: POST /api/register { email, password, username }
    API->>DB: createUser(..., email_verified = false)
    API->>Guard: verificationService.createToken(userId)
    Guard->>DB: INSERT INTO email_verification_tokens (user_id, token_hash, expires_at, ...)
    Guard-->>API: rawToken, expiresAt
    API->>Mail: mailService.sendVerificationEmail(email, verificationUrl)
    Mail-->>User: 認証リンク付きメール受信
    API-->>UI: 200 OK (requiresVerification: true)
    UI->>UI: 「確認メール送信完了」画面へ切り替え

    Note over User, Mail: 2. メールリンク押下 & アカウント有効化
    User->>UI: メール内の認証リンクをクリック (/verify-email?token=xxx)
    UI->>API: POST /api/auth/verify-email { token }
    API->>Guard: verificationService.verifyToken(token)
    Guard->>DB: getVerificationTokenByHash(sha256(token))
    Guard->>DB: verifyUserEmail(userId) -> email_verified = 1, email_verified_at = now
    Guard->>DB: deleteVerificationTokensByUserId(userId)
    API->>Guard: sessionService.createSession(userId)
    Guard->>DB: INSERT INTO sessions (session_id, user_id, ...)
    API-->>UI: 200 OK (Set-Cookie: session=xxx; HttpOnly; SameSite=Lax)
    UI->>UI: checkAuth() で状態更新 & 自動でホーム画面へ遷移
```

### 1.2 ログイン・認証付きリクエストフロー概要図

```mermaid
sequenceDiagram
    autonumber
    actor User as ユーザー (ブラウザ)
    participant UI as フロントエンド (Vue / useAuth)
    participant API as サーバーAPI (/api/login, /api/me)
    participant Guard as 認証ガード / サービス (Auth/Session Service)
    participant DB as データベース (SQLite / Turso)

    Note over User, DB: ログイン・セッション発行フロー
    User->>UI: メールアドレス & パスワード入力
    UI->>API: POST /api/login { email, password }
    API->>DB: getUserByEmail(email)
    DB-->>API: ユーザー情報 (password_hash, email_verified含む)
    API->>Guard: authService.verifyPassword(password, hash)
    Guard-->>API: パスワード検証成功 (true)
    Note over API: email_verified === false の場合は 403 エラー (再送信案内)
    API->>Guard: sessionService.createSession(userId)
    Guard->>DB: INSERT INTO sessions (session_id, user_id, ...)
    API-->>UI: 200 OK (Set-Cookie: session=xxx; HttpOnly; SameSite=Lax)
    UI->>UI: checkAuth() で状態更新 & 進捗データ初期化

    Note over User, DB: 認証付きリクエストフロー
    User->>UI: 保護ページ・APIへのアクセス
    UI->>API: GET /api/me または 保護API (Cookie自動付与)
    API->>Guard: requireAuthUser(event) / defineAuthEventHandler
    Guard->>DB: getSession(sessionId) -> getUserById(userId)
    DB-->>Guard: ユーザー情報 (UserData)
    Guard-->>API: 認証完了 (user)
    API-->>UI: 200 OK + レスポンスデータ
```

---

## 2. データベース構造

### 2.1 `users` テーブル (ユーザー情報)

| カラム名 | 型 | 制約 | 説明 |
| :--- | :--- | :--- | :--- |
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | ユーザー固有ID |
| `email` | TEXT | UNIQUE NOT NULL | メールアドレス（ログインID） |
| `username` | TEXT | NOT NULL | 表示ユーザー名 |
| `password_hash` | TEXT | NULL 許容 (※後方互換対応) | bcryptでハッシュ化されたパスワード |
| `is_admin` | BOOLEAN | DEFAULT 0 | 管理者フラグ (1: 管理者, 0: 一般) |
| `email_verified` | BOOLEAN | DEFAULT 0 | メール検証完了フラグ (1: 検証済み, 0: 未検証) |
| `email_verified_at` | TEXT | NULL 許容 | メール検証完了日時 (ISO8601 文字列) |
| `created_at` | TEXT | NOT NULL | 作成日時 (ISO8601 文字列) |
| `updated_at` | TEXT | NOT NULL | 更新日時 (ISO8601 文字列) |
| `stripe_customer_id` | TEXT | NULL 許容 | Stripe カスタマーID |
| `subscription_status` | TEXT | NULL 許容 | サブスクリプション状態 |
| `subscription_id` | TEXT | NULL 許容 | Stripe サブスクリプションID |

### 2.2 `email_verification_tokens` テーブル (メール検証トークン)

| カラム名 | 型 | 制約 | 説明 |
| :--- | :--- | :--- | :--- |
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | トークンレコードID |
| `user_id` | INTEGER | FOREIGN KEY (`users.id`) | 紐づくユーザーID |
| `token_hash` | TEXT | UNIQUE NOT NULL | トークンの SHA-256 暗号学的ハッシュ値 |
| `expires_at` | TEXT | NOT NULL | 有効期限日時 (ISO8601、発行から24時間) |
| `created_at` | TEXT | NOT NULL | 発行日時 (ISO8601) |

### 2.3 `sessions` テーブル (セッション情報)

| カラム名 | 型 | 制約 | 説明 |
| :--- | :--- | :--- | :--- |
| `session_id` | TEXT | PRIMARY KEY | 暗号学的に安全なランダム文字列 (64文字 Hex) |
| `user_id` | INTEGER | FOREIGN KEY (`users.id`) | 紐づくユーザーID |
| `created_at` | TEXT | NOT NULL | セッション発行日時 (ISO8601) |
| `last_activity` | TEXT | NOT NULL | 最終アクティビティ日時 (ISO8601) |

---

## 3. サーバーサイド実装

### 3.1 Cookie 管理 (`server/utils/auth/cookies.ts`)

Cookie はブラウザの JavaScript から直接読み取れないよう、セキュアな属性を設定して発行します。

- **Cookie名**: `session`
- **有効期限**: 7日間 (`60 * 60 * 24 * 7` 秒)
- **設定値**:
  - `httpOnly: true` (XSS対策: スクリプトからのアクセス遮断)
  - `secure: process.env.NODE_ENV === 'production'` (本番時はHTTPS通信のみ)
  - `sameSite: 'lax'` (CSRF対策)
  - `path: '/'`

### 3.2 サービス層

- **`AuthService` (`server/utils/services/auth.service.ts`)**
  - パスワードハッシュ化（ソルトラウンド 10）: `hashPassword(password: string): Promise<string>`
  - パスワード照合: `verifyPassword(password: string, hash: string): Promise<boolean>`
- **`VerificationService` (`server/utils/services/verification.service.ts`)**
  - トークン生成（CSPRNG 256bit）: `generateRawToken(): string`
  - SHA-256 ハッシュ化: `hashToken(rawToken: string): string`
  - トークン作成・永続化: `createToken(userId: number, hoursValid?: number): Promise<{ rawToken: string, expiresAt: string }>`
  - トークン照合・アカウント有効化: `verifyToken(rawToken: string): Promise<{ success: boolean, user?: UserData, message?: string }>`
- **`MailService` (`server/utils/services/mail.service.ts`)**
  - Resend SDK 経由での HTML/テキストマルチパートメール配信
  - `RESEND_API_KEY` 未設定時はコンソール出力にフォールバックするモック機構
- **`SessionService` (`server/utils/services/session.service.ts`)**
  - セッションID生成: `randomBytes(32).toString('hex')`
  - セッション作成: `createSession(userId: number): Promise<string>`
  - セッション検証 & ユーザー解決: `getUserBySessionId(sessionId: string): Promise<UserData | null>`
  - セッション破棄: `destroySession(sessionId: string): Promise<boolean>`

---

## 4. 認証関連 API エンドポイント一覧

| メソッド | パス | 認証要件 | 説明 |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/register` | 不要 | ユーザー新規登録（未検証）＋ 確認メール送信 |
| `POST` | `/api/auth/verify-email` | 不要 | メール検証トークンの照合 ＋ アカウント有効化 ＋ 自動ログイン (Session Cookie 設定) |
| `POST` | `/api/auth/resend-verification` | 不要 | 確認メールの再送信（60秒以内のレートリミット付き） |
| `POST` | `/api/login` | 不要 | メールアドレス・パスワードによる認証（未検証アカウントは403エラー返却） |
| `POST` | `/api/logout` | 不要/任意 | DBのセッション破棄およびブラウザの Cookie クリア |
| `GET` | `/api/me` | **必須** | 現在ログイン中のユーザー情報 (`username`, `email`, `is_admin`, `loginAt`) を取得 |
| `GET` | `/api/admin/users` | **管理者** | 全登録ユーザーの一覧取得 (パスワード等の機密情報を除外) |
| `POST` | `/api/admin/users` | **管理者** | 新規ユーザーの作成 |
| `PUT` | `/api/admin/users/:id` | **管理者** | 指定ユーザーの更新 |
| `DELETE` | `/api/admin/users/:id` | **管理者** | 指定ユーザーの削除 |

---

## 5. フロントエンド実装

### 5.1 コンポーザブル (`composables/useAuth.ts`)

- `verifyEmail(token)`: トークンを送信して検証し、セッション同期と進捗ロードを実行
- `resendVerification(email)`: 確認メールの再送信を要求
- `register(email, password, username)`: サインアップを実行し、未検証状態の案内レスポンスを返却
- `login(email, password)`: ログインを実行（未検証時はエラーおよび再送フラグを返却）

### 5.2 UI コンポーネント & 画面

1. **`pages/register.vue`**:
   - 新規登録フォーム。送信成功時に「確認メール送信完了」画面へ切り替え（再送信ボタン付き）。
2. **`pages/verify-email.vue`**:
   - メール内リンクからの受信用画面。トークン検証の自動実行、成功時の自動ホーム遷移、失敗時のエラー表示と再送フォーム。
3. **`pages/login.vue`**:
   - ログインフォーム。未検証エラー時に再送信ボタンを表示。
4. **`pages/profile.vue`**:
   - ユーザー情報、学習進捗統計の表示、進捗データのリセット、ログアウト機能。

---

## 6. セキュリティ対策のポイント

1. **トークンの暗号学的ハッシュ化 (OWASP準拠)**:
   - 検証トークンは CSPRNG (`crypto.randomBytes(32)`) で生成し、データベースには SHA-256 ハッシュ値のみを保存します。DB流出時でも攻撃者がアカウントを不正有効化することは不可能です。
2. **トークンの使い捨て & 有効期限**:
   - トークンは24時間有効とし、検証完了時または新規トークン再発行時に過去のトークンを物理削除します。
3. **アカウント存在探査防止 (User Enumeration Defense)**:
   - 再送信 API (`/api/auth/resend-verification`) では、存在しないメールアドレスが指定された場合でも同一の成功風メッセージを返却し、アドレスの有無を探査できないように保護します。
4. **再送信レートリミット**:
   - 同一メールアドレスに対する再送信は 60 秒に 1 回に制限し、迷惑メール送信攻撃や API クォータ枯渇を防止します。
5. **セッションハイジャック・CSRF対策**:
   - セッションIDに 256 ビットのエントロピーを確保し、`HttpOnly` + `SameSite=lax` + 本番 `Secure` Cookie で保護します。

---

## 7. Resend メール配信プロバイダ設定手順

本機能で実際の確認メールを送受信するための Resend (https://resend.com) の設定手順です。

### 7.1 アカウント開設と API キー取得

1. **[Resend 公式サイト](https://resend.com)** にアクセスし、GitHub アカウントまたはメールアドレスでサインアップします。
2. ダッシュボード左メニューの **「API Keys」** を選択します。
3. **「Create API Key」** ボタンをクリックします。
   - **Name**: 任意の名前（例: `code-tutor-dev` または `code-tutor-prod`）
   - **Permission**: `Full access` または `Sending access`
4. 発行された API キー（`re_xxxxxxxxxxxxxxxxxxxxxxxxxxxx`）をコピーします（※一度しか表示されないため確実に控えてください）。

### 7.2 送信元ドメインの設定（テスト用ドメイン vs 独自ドメイン）

#### A. 開発・テスト時（独自ドメイン未設定の場合）
- Resend には最初から共有のテスト用ドメイン `onboarding@resend.dev` が用意されています。
- 独自ドメインの DNS 設定を行わなくても、`EMAIL_FROM=Code Tutor <onboarding@resend.dev>` と設定することで即座にテスト送信できます。
- > [!NOTE]
  > `onboarding@resend.dev` からの送信時は、**Resend アカウントに登録した自身のメールアドレス宛にのみ** メールが届きます（スパム対策のサンドボックス制限）。

#### B. 本番環境（独自ドメインで送信する場合）
1. Resend ダッシュボードの **「Domains」** > **「Add Domain」** をクリックします。
2. 送信に使用するドメインまたはサブドメインを入力します（例: `yourdomain.com` または `mail.yourdomain.com`）。
3. 画面に表示される以下の DNS レコードをお使いのドメイン管理サービス（Cloudflare, Route53, お名前.com, Vercel 等）に登録します：
   - **DKIM** (TXT レコード: `resend._domainkey`)
   - **SPF** (TXT レコード)
   - **DMARC** (TXT レコード: `_dmarc`)
   - **MX レコード**
4. DNS 設定反映後、Resend 画面で **「Verify DNS Records」** をクリックし、ステータスがすべて `Verified` になれば完了です。

### 7.3 環境変数の設定

#### 1. ローカル開発環境 (`.env`)
プロジェクト直下の `.env` ファイルに以下を追記します：

```bash
# Resend API キー（未設定時はコンソール出力のモック動作となります）
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxxxxxx

# 送信元アドレス（独自ドメイン認証前は onboarding@resend.dev、認証後は自身のドメイン）
EMAIL_FROM=Code Tutor <onboarding@resend.dev>

# アプリケーションのベースURL（メール内リンクの生成に使用）
APP_URL=http://localhost:3000
```

#### 2. 本番環境（Vercel 等）
Vercel プロジェクトのダッシュボード（`Settings` > `Environment Variables`）で以下を設定します：

| 環境変数名 | 設定値の例 | 説明 |
| :--- | :--- | :--- |
| `RESEND_API_KEY` | `re_xxxxxxxxxxxxxxxxxxxx` | Resend で発行した本番用 API キー |
| `EMAIL_FROM` | `Code Tutor <noreply@yourdomain.com>` | 認証済みの独自ドメインアドレス |
| `APP_URL` | `https://your-domain.com` | 本番サービスのURL（末尾スラッシュなし） |

### 7.4 ローカル開発時のモック動作について

`RESEND_API_KEY` を `.env` に設定していない場合でも、開発が滞らないよう **モックフォールバック機構** が自動で有効になります。

- サインアップ時や再送信時にエラーにならず、サーバーコンソール（ターミナル）に以下のように認証リンクが出力されます：
  ```
  ====================================================
  📧 [MOCK EMAIL SERVICE] Verification Email Generated
  To: user@example.com (ユーザー名)
  Verification URL: http://localhost:3000/verify-email?token=0123456789abcdef...
  ====================================================
  ```
- 出力された URL をブラウザで開くことで、メール受信なしでそのまま認証フローをテストできます。

---

## 8. 関連ドキュメント

- [データベース抽象化設計](../database/database-abstraction.md)
- [ルール: 認証・認可規約](../../.agents/rules/auth.md)
