# 💳 Stripe サブスクリプション決済 仕様・現状分析ドキュメント

本ドキュメントでは、本アプリケーションにおける **Stripe を用いたサブスクリプション決済システム** のアーキテクチャ、データモデル、実装済み機能、および**現在未実装の課題・技術的負債・今後の実装ロードマップ**についてまとめます。

---

## 1. 概要とプラン体系 (Overview & Plan Structure)

本システムは、**Stripe Checkout (Hosted Checkout)** および **Stripe Webhook** を利用してサブスクリプション（月額課金）機能を提供します。
学習機能の基本利用（SQL問題の解答・実行、パフォーマンス/デッドロック解析、進捗記録等）はすべてのユーザーに**無制限**で開放し、**AI学習アシスタントの月間実行枠**に応じたシンプルかつ分かりやすい2段階プラン設計（**Free** / **Basic**）を採用しています。

### 1.1 プラン比較表

| 項目 | Free (無料プラン) | Basic (有料プラン) |
| :--- | :--- | :--- |
| **月額料金** | **¥0** (永久無料) | **¥300 / 月** (税込) |
| **SQL問題の解答・実行** | ✅ **無制限** (全問題対応) | ✅ **無制限** (全問題対応) |
| **高度なSQL・デッドロック解析** | ✅ **無制限** | ✅ **無制限** |
| **学習進捗・正解記録の保存** | ✅ **無制限** | ✅ **無制限** |
| **AI学習アシスタント実行回数** | **月50回まで** | **月1,000回まで** |
| **サポート** | コミュニティサポート | 優先サポート |
| **主な対象** | SQL自習・通常利用の全学習者 | AI質問・解説を日常的にフル活用したい学習者 |

> [!NOTE]
> **プラン設計方針**:
> - 基本機能（SQLエディタ、AlaSQL実行、クイズ、解析）には一切の機能制限・ロックをかけず、誰でもストレスなく学習できる環境を提供します。
> - APIコストが発生する **AI機能（OpenAI）の実行回数** をプラン差別化の軸とし、Free（月50回）でも十分試用・学習可能、Basic（月1,000回 / 300円）で実質使い放題に近い学習体験を提供します。

### 1.2 サブスクリプションフロー全体図

```mermaid
sequenceDiagram
    autonumber
    actor User as ユーザー (ブラウザ)
    participant UI as フロントエンド (/subscription)
    participant API as サーバー API (/api/stripe/*)
    participant DB as データベース (SQLite / Turso)
    participant Stripe as Stripe API / Checkout

    Note over User, Stripe: 1. チェックアウト開始フロー
    User->>UI: プラン選択 (Basicプラン: 月額300円)
    UI->>API: POST /api/stripe/create-checkout-session { priceId }
    API->>API: requireAuthUser(event) でログイン検証
    alt Stripe Customer 未登録
        API->>Stripe: stripe.customers.create({ email, metadata: { userId } })
        Stripe-->>API: customer.id
        API->>DB: database.updateUser(userId, { stripe_customer_id })
    end
    API->>Stripe: stripe.checkout.sessions.create({ mode: 'subscription', line_items, ... })
    Stripe-->>API: { id: sessionId, url: checkoutUrl }
    API-->>UI: { sessionId, url }
    UI->>Stripe: window.location.href で Stripe Checkout 画面へ遷移

    Note over User, Stripe: 2. 決済完了・非同期ステータス更新 (Webhook)
    User->>Stripe: クレジットカード情報入力・決済完了
    Stripe-->>User: success_url (/subscription?success=true) へリダイレクト
    Stripe->>API: POST /api/stripe/webhook (checkout.session.completed)
    API->>API: stripe.webhooks.constructEvent (署名検証)
    API->>DB: database.updateUser(userId, { subscription_status: 'active', subscription_id })
    API-->>Stripe: 200 OK { received: true }

    Note over User, DB: 3. ステータス確認・画面反映
    User->>UI: 完了画面表示
    UI->>API: GET /api/stripe/subscription-status
    API->>DB: user 情報取得
    API-->>UI: { hasSubscription: true, subscriptionStatus: 'active', subscriptionId }
```

---

## 2. データベース構造とデータモデル

### 2.1 `users` テーブルの決済・プラン関連カラム

| カラム名 | 型 | 制約 | 説明 | 現状の用途 |
| :--- | :--- | :--- | :--- | :--- |
| `stripe_customer_id` | TEXT | NULL 許容, インデックス | Stripe の顧客 ID (`cus_...`) | Checkout 作成時に自動生成・紐付け |
| `subscription_status` | TEXT | NULL 許容 | サブスクリプション状態 | `active`, `canceled`, `past_due` などを格納 |
| `subscription_id` | TEXT | NULL 許容 | Stripe の契約 ID (`sub_...`) | Webhook 経由で契約中の ID を保持 |
| `subscription_tier` | TEXT | DEFAULT `'free'` | 契約プラン種別 | `'free'` または `'basic'` |
| `ai_usage_count` | INTEGER | DEFAULT 0 | 当月のAI学習アシスタント実行回数 | AI クォータ制限のカウント（Phase 3連動） |
| `ai_usage_reset_at` | INTEGER | NULL 許容 | 次回AI回数リセット日時 | UNIX タイムスタンプ（次回更新日/月次） |
| `current_period_end` | INTEGER | NULL 許容 | 契約有効期限（次回更新日時） | Stripe Subscription の期間終了 UNIX タイム |
| `cancel_at_period_end` | BOOLEAN | DEFAULT 0 | 期間満了時解約予約フラグ | `true` の場合は更新日に解約予定 |

### 2.2 `processed_stripe_events` テーブル (Webhook 冪等性保証)

| カラム名 | 型 | 制約 | 説明 |
| :--- | :--- | :--- | :--- |
| `event_id` | TEXT | PRIMARY KEY | Stripe Webhook イベントのユニーク ID (`evt_...`) |
| `event_type` | TEXT | NOT NULL | イベント種別 (例: `checkout.session.completed`) |
| `processed_at` | TEXT | NOT NULL | 処理完了日時 (ISO 8601 文字列) |

### 2.3 データベースアダプター実装 (`server/utils/db/`)

- **スキーマ定義 (`schema.ts`)**: 初期テーブル定義（`users`, `processed_stripe_events` 等）およびマイグレーション定義 (`ALTER TABLE users ADD COLUMN ...`)、および `idx_users_stripe_customer_id` インデックスに対応。
- **データマッピング (`base-adapter.ts`)**: `UserData` 型と DB 行データの相互変換、`updateUser(id, data)` による各カラムの部分更新に対応。
- **高速検索 (`getUserByStripeCustomerId`)**: Webhook 処理時に Customer ID から直接ユーザーを O(1) 取得するクエリメソッドを実装。
- **冪等性管理 (`isStripeEventProcessed`, `markStripeEventProcessed`)**: 重複イベントの検知・記録処理を実装。

---

## 3. 実装済み機能 (Implemented Features)

### 3.1 サーバー API エンドポイント

| エンドポイント | メソッド | 認証 | 役割・処理概要 |
| :--- | :--- | :--- | :--- |
| `/api/stripe/create-checkout-session` | `POST` | 必須 (`requireAuthUser`) | ① 未作成なら Stripe Customer を作成・DB 保存<br/>② `runtimeConfig.stripePriceBasic` を安全に解決し `mode: 'subscription'` で Checkout Session を発行 |
| `/api/stripe/create-portal-session` | `POST` | 必須 (`requireAuthUser`) | Stripe Customer Portal (Billing Portal) のセッションを発行し、カード変更・プラン確認・解約画面への URL を返却 |
| `/api/stripe/subscription-status` | `GET` | 必須 (`requireAuthUser`) | 現在ログイン中のユーザーの契約状態 (`hasSubscription`, `subscriptionStatus`, `subscriptionId`, `subscriptionTier`, `currentPeriodEnd`, `cancelAtPeriodEnd`, `aiUsageCount`, `hasCustomerPortal`) を返却 |
| `/api/stripe/webhook` | `POST` | 不要 (Stripe 署名検証) | Stripe からの Webhook イベントを受信・検証し、`processed_stripe_events` による冪等性保証のもと DB のステータス・プラン・期間情報を同期 |

### 3.2 フロントエンド (`pages/subscription.vue`)

- **料金プラン UI**: 2 つのプラン（Free: ¥0 / AI月50回、Basic: ¥300/月 / AI月1,000回）の機能比較・カード表示。
- **ステータス表示**: 現在の契約状態（アクティブ、未加入、キャンセル済み等の日本語バッジ表示）。
- **カスタマーポータル連携**: 契約中ユーザー向けの「契約・支払い方法の管理」セルフサービスボタン。
- **決済遷移**: 未ログイン時のログインページ誘導、ローディング状態のボタン制御、Stripe Checkout へのリダイレクト。
- **完了・キャンセル通知**: クエリパラメータ (`?success=true`, `?canceled=true`) に応じた通知トーストの表示。

### 3.3 セキュリティ・Webhook 署名検証 & 冪等性

- **生ボディ検証**: Nitro の `readRawBody(event)` と `stripe-signature` ヘッダーを用いて、Stripe 公式 SDK の `stripe.webhooks.constructEvent()` による暗号学的改ざん防止・署名検証を実装。
- **イベント重複排除 (冪等性)**: 同一イベント ID が再送された場合、早期に 200 OK `{ received: true, duplicate: true }` を返却し、DB 更新の重複を完全に防止。
- **イベント拡充**:
  - `checkout.session.completed`: 新規契約開始
  - `customer.subscription.updated`: 契約変更・ステータス同期
  - `customer.subscription.deleted`: 契約終了・Freeへ切り替え
  - `invoice.payment_succeeded`: 定期更新決済成功・Active維持
  - `invoice.payment_failed`: 決済失敗検知・`past_due` へ遷移
- **環境変数保護**: 秘密鍵（`STRIPE_SECRET_KEY`）、Webhook シークレット（`STRIPE_WEBHOOK_SECRET`）、Price ID（`STRIPE_PRICE_BASIC_ID`）はサーバーサイド専用の `runtimeConfig` に格納し、クライアントへ露出しません。

### 3.4 単体テスト (`test/unit/server/api/stripe/`, `test/unit/server/db/`)

- Vitest により、Stripe SDK / Database / Auth Guard をモック化した以下のテストケースを網羅：
  - 新規 Customer 作成 & Checkout Session 発行（環境変数 Price ID マッピング検証）
  - 既存 `stripe_customer_id` 利用時の Session 発行
  - Customer Portal Session 発行 API (`create-portal-session.post`)
  - `STRIPE_SECRET_KEY` 未設定時の 500 エラー
  - Webhook 署名不正時の 400 エラー
  - Webhook 冪等性処理 (重複イベントスキップ)
  - Webhook 各イベント処理 (`checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_succeeded`, `invoice.payment_failed`) と `getUserByStripeCustomerId` 連動
  - `subscription-status.get` の拡張状態返却
  - `database-stripe.test.ts`: DB アダプターにおける新フィールドの初期値・更新・高速インデックス検索および `processed_stripe_events` 冪等性テスト

---

## 4. 実装済み機能 & ロードマップ状況

```
┌───────────────────────────────────────────────────────────────────────────────────┐
│                           🎉 実装完了マトリクス                                    │
├─────────────────────────┬───────────────────────────────┬─────────────────────────┤
│ カテゴリ                │ 項目・機能                    │ 状況 / 対象フェーズ      │
├─────────────────────────┼───────────────────────────────┼─────────────────────────┤
│ 1. 決済・Stripe連携     │ Customer Portal 実装          │ 🟢 Phase 2 (完了)       │
│                         │ Webhook イベント拡充 & 冪等性 │ 🟢 Phase 2 (完了)       │
├─────────────────────────┼───────────────────────────────┼─────────────────────────┤
│ 2. 認可・機能ゲート     │ AI利用回数制限 (50/1000回)連動│ 🟢 Phase 3 (完了)       │
│                         │ フロント UI 残回数インジケータ│ 🟢 Phase 3 (完了)       │
└─────────────────────────┴───────────────────────────────┴─────────────────────────┘
```

---

## 5. 実装ロードマップ

```mermaid
gantt
    title Stripe サブスクリプション & AI利用制限 実装ロードマップ
    dateFormat  YYYY-MM
    section Phase 1: 基礎改修 (完了)
    DBスキーマ拡張 (Tier, AI利用カウント)  :done, p1_1, 2026-10, 15d
    Price ID 環境変数マッピング (Basic: ¥300) :done, p1_2, after p1_1, 10d
    getUserByStripeCustomerId 高速化     :done, p1_3, after p1_2, 5d
    section Phase 2: ポータル & Webhook (完了)
    Customer Portal API & UI実装         :done, p2_1, 2026-11, 15d
    Webhook イベント拡充 & 冪等性対応    :done, p2_2, after p2_1, 15d
    section Phase 3: AI利用上限連携 (完了)
    AI利用制限ガード実装 (50回 / 1000回)  :done, p3_1, 2026-12, 20d
    UI側の残回数表示 & アップグレード導線 :done, p3_2, after p3_1, 15d
```

### ✅ Phase 1: データベース拡張 & 決済パラメータ適正化 (完了)
1. `users` テーブルに新カラムを追加：
   - `subscription_tier TEXT DEFAULT 'free'` (`'free' | 'basic'`)
   - `ai_usage_count INTEGER DEFAULT 0` (当月のAI実行回数)
   - `ai_usage_reset_at INTEGER` (次回リセット日時 / UNIXタイムスタンプ)
   - `current_period_end INTEGER` (UNIX タイムスタンプ)
   - `cancel_at_period_end BOOLEAN DEFAULT 0`
2. `runtimeConfig` に Stripe の実 Price ID（`STRIPE_PRICE_BASIC_ID` / `STRIPE_PRICE_BASIC`）マッピングを追加。
3. `DatabaseAdapter` に `getUserByStripeCustomerId` を実装し、全件取得を廃止。

### ✅ Phase 2: カスタマーポータル & Webhook 強化 (完了)
1. `/api/stripe/create-portal-session` を実装し、解約・カード変更をセルフサービス化。
2. `invoice.payment_failed` / `invoice.payment_succeeded` ハンドラーを追加。
3. `processed_stripe_events` テーブルを用いたイベント ID に基づく重複処理排除（冪等性対応）。
4. フロントエンド UI (`pages/subscription.vue`) に「契約・支払い方法の管理」ボタンを配置。

### ✅ Phase 3: AI利用制限ガード (Quota Gate) 連携 (完了)
1. サーバーサイド共通ガード `checkAndConsumeAiQuota(user)` (`server/utils/ai/quota.ts`) の実装：
   - 契約プラン（Free / Basic）に応じた月間利用枠（Free: 50回、Basic: 1,000回）を取得。
   - 月初リセット・Stripe次回更新日同期の自動判定と 1 回ごとのインクリメント消費。
   - 上限到達時は 429 Too Many Requests エラー（アップグレード案内メッセージ付き）を返却。
2. `/api/openai.post.ts`, `/api/ai-quiz.post.ts`, `/api/generate-question.post.ts` に認証ガードと利用制限ガードを組み込み。
3. フロントエンドの AI モーダル (`components/AiPromptModal.vue`) に「今月の利用枠（例: 24/50回、残り回数、プログレスバー）」のインジケーターおよび上限到達時のアップグレード導線を実装。
4. サブスクリプションページ (`pages/subscription.vue`) に当月のAIアシスタント利用量メーターと次回リセット予定日を表示。
5. `composables/useAiQuota.ts` を実装し、AIリクエスト完了時にリアルタイムで利用状況を同期。

---

## 6. 環境変数設定一覧

| 環境変数名 | 必須 | 格納先 | 説明 | 設定例 |
| :--- | :--- | :--- | :--- | :--- |
| `STRIPE_SECRET_KEY` | ✅ | サーバーのみ | Stripe API 秘密鍵 | `sk_test_...` / `sk_live_...` |
| `STRIPE_WEBHOOK_SECRET` | ✅ | サーバーのみ | Webhook 署名検証シークレット | `whsec_...` |
| `NUXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | 任意 | クライアント公開 | Stripe 公開可能キー | `pk_test_...` / `pk_live_...` |
| `STRIPE_PRICE_BASIC_ID` | 任意 | サーバーのみ | Basicプラン (¥300/月) の Stripe Price ID | `price_1N...` |

---

## 7. 関連ファイル・ドキュメント

- サーバー実装:
  - [create-checkout-session.post.ts](file:///c:/C/code-tutor/server/api/stripe/create-checkout-session.post.ts)
  - [create-portal-session.post.ts](file:///c:/C/code-tutor/server/api/stripe/create-portal-session.post.ts)
  - [subscription-status.get.ts](file:///c:/C/code-tutor/server/api/stripe/subscription-status.get.ts)
  - [webhook.post.ts](file:///c:/C/code-tutor/server/api/stripe/webhook.post.ts)
  - [openai.post.ts](file:///c:/C/code-tutor/server/api/openai.post.ts)
  - [quota.ts](file:///c:/C/code-tutor/server/utils/ai/quota.ts)
- データベース基盤:
  - [schema.ts](file:///c:/C/code-tutor/server/utils/db/schema.ts)
  - [types.ts](file:///c:/C/code-tutor/server/utils/db/types.ts)
  - [interfaces.ts](file:///c:/C/code-tutor/server/utils/db/interfaces.ts)
  - [base-adapter.ts](file:///c:/C/code-tutor/server/utils/db/base-adapter.ts)
- フロントエンド実装:
  - [subscription.vue](file:///c:/C/code-tutor/pages/subscription.vue)
  - [AiPromptModal.vue](file:///c:/C/code-tutor/components/AiPromptModal.vue)
  - [useAiQuota.ts](file:///c:/C/code-tutor/composables/useAiQuota.ts)
- テスト:
  - [ai-quota.test.ts](file:///c:/C/code-tutor/test/unit/server/ai-quota.test.ts)
  - [openai-api.test.ts](file:///c:/C/code-tutor/test/unit/server/api/openai-api.test.ts)
  - [useAiQuota.test.ts](file:///c:/C/code-tutor/test/unit/composables/useAiQuota.test.ts)
  - [stripe-api.test.ts](file:///c:/C/code-tutor/test/unit/server/api/stripe/stripe-api.test.ts)
  - [database-stripe.test.ts](file:///c:/C/code-tutor/test/unit/server/db/database-stripe.test.ts)
- 関連仕様書:
  - [ユーザー認証・認可仕様 (`DOCS/auth-security/authentication.md`)](file:///c:/C/code-tutor/DOCS/auth-security/authentication.md)
  - [データベース抽象化設計 (`DOCS/database/database-abstraction.md`)](file:///c:/C/code-tutor/DOCS/database/database-abstraction.md)

