# 💳 Stripe 課金基盤 仕様・一時停止方針ドキュメント

本ドキュメントでは、本アプリケーションにおける **Stripe 課金基盤** のアーキテクチャ、データモデル、**初期検証フェーズ（Phase 0〜2）における課金一時停止仕様**、および Phase 3（収益化解放）での転用前提をまとめます。

---

## 1. 現在の運用ステータス（Phase 0 整理済み）

> [!IMPORTANT]
> **初期検証フェーズ中はアプリ内課金を一時停止中 (`ENABLE_BILLING=false`)**
> - ピボット方針（[DOCS/pivot/README.md](../pivot/README.md)）に基づき、初期検証フェーズではアプリ内 Stripe 課金の受付を一時停止しています。
> - Phase 3 の収益化解放では、月額 ¥300 サブスクリプションではなく**単発買い切りパック課金（例: ¥1,980〜¥3,980）**へ転用する前提で、DB スキーマ・Webhook 冪等性基盤・テスト資産を温存しています。
> - **課金解放の必須前提**: 課金を有効化（`ENABLE_BILLING=true`）する前に、法務 4ページ（特定商取引法に基づく表記・利用規約・プライバシーポリシー・お問い合わせ）の整備・公開が必須です。

### 1.1 課金一時停止ガードの動作

| 箇所 | `ENABLE_BILLING=false`（デフォルト）時の挙動 | `ENABLE_BILLING=true` 時の挙動 |
| :--- | :--- | :--- |
| `POST /api/stripe/create-checkout-session` | `503 Service Unavailable` を返却して新規決済を遮断 | Stripe Checkout Session を生成 |
| `POST /api/stripe/create-portal-session` | `503 Service Unavailable` を返却してポータル遷移を遮断 | Stripe Customer Portal Session を生成 |
| `GET /api/stripe/subscription-status` | 正常動作（ログイン中ユーザーの現在ステータス・AI 利用枠を返却） | 正常動作 |
| `POST /api/stripe/webhook` | 正常動作（既存契約者のイベント整合性・冪等性基盤を維持） | 正常動作 |
| `components/ui/AppHeader.vue` | `/subscription` へのナビゲーションリンクを非表示 | `/subscription` リンクを表示 |
| `pages/subscription.vue` | 課金一時停止案内＋法務 4ページ整備前提＋ログインユーザーの AI 利用枠メーターのみ表示 | Phase 3 で買い切りパック UI へ刷新予定 |

---

## 2. データベース構造とデータモデル

### 2.1 `users` テーブルの決済・AI クォータ関連カラム

| カラム名 | 型 | 制約 | 説明 |
| :--- | :--- | :--- | :--- |
| `stripe_customer_id` | TEXT | NULL 許容, インデックス | Stripe の顧客 ID (`cus_...`) |
| `subscription_status` | TEXT | NULL 許容 | 契約状態 (`active`, `canceled`, `past_due` 等) |
| `subscription_id` | TEXT | NULL 許容 | Stripe の契約 ID (`sub_...`) |
| `subscription_tier` | TEXT | DEFAULT `'free'` | プラン種別 (`'free'` または `'basic'`) |
| `ai_usage_count` | INTEGER | DEFAULT 0 | 当月の AI 実行回数（API 成功後にアトミック更新） |
| `ai_usage_reset_at` | INTEGER | NULL 許容 | 次回 AI 回数リセット日時（UNIX タイムスタンプ） |
| `current_period_end` | INTEGER | NULL 許容 | 契約有効期限（UNIX タイムスタンプ） |
| `cancel_at_period_end` | BOOLEAN | DEFAULT 0 | 期間満了時解約予約フラグ |

### 2.2 `processed_stripe_events` テーブル (Webhook 冪等性保証)

| カラム名 | 型 | 制約 | 説明 |
| :--- | :--- | :--- | :--- |
| `event_id` | TEXT | PRIMARY KEY | Stripe Webhook イベントのユニーク ID (`evt_...`) |
| `event_type` | TEXT | NOT NULL | イベント種別 (例: `checkout.session.completed`) |
| `processed_at` | TEXT | NOT NULL | 処理完了日時 (ISO 8601 文字列) |

---

## 3. セキュリティ・Webhook 署名検証 & AI クォータ連携

- **生ボディ署名検証**: `readRawBody(event)` と `stripe-signature` ヘッダーを用いて `stripe.webhooks.constructEvent()` で検証。
- **イベント重複排除（冪等性）**: `processed_stripe_events` に記録済みのイベント ID は早期に `{ received: true, duplicate: true }` でスキップ。
- **AI 利用制限ガード (`server/utils/ai/quota.ts`)**:
  - `ensureAiQuotaAvailable(user)` で事前上限チェック（非消費、超過時は 429）。
  - OpenAI 実 API 成功後にのみ `consumeAiQuotaAfterSuccess(user)` → `database.consumeAiQuotaIfAvailable(...)`（条件付き単一 `UPDATE`）でアトミックに 1 回消費。

---

## 4. 環境変数設定一覧

| 環境変数名 | 必須 | 格納先 | 説明 | 設定例 |
| :--- | :--- | :--- | :--- | :--- |
| `ENABLE_BILLING` | 任意 | サーバー・クライアント公開 (`runtimeConfig.enableBilling` / `public.enableBilling`) | アプリ内課金の有効化フラグ（初期検証フェーズ中はデフォルト `false`） | `false` |
| `STRIPE_SECRET_KEY` | 課金有効時 | サーバーのみ | Stripe API 秘密鍵 | `sk_test_...` / `sk_live_...` |
| `STRIPE_WEBHOOK_SECRET` | 課金有効時 | サーバーのみ | Webhook 署名検証シークレット | `whsec_...` |
| `NUXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | 課金有効時 | クライアント公開 | Stripe 公開可能キー | `pk_test_...` / `pk_live_...` |
| `STRIPE_PRICE_BASIC_ID` | 課金有効時 | サーバーのみ | Stripe Price ID（Phase 3 で買い切りパック用 Price ID へ差し替え予定） | `price_...` |

---

## 5. 関連ファイル・ドキュメント

- サーバー実装:
  - `server/api/stripe/create-checkout-session.post.ts`
  - `server/api/stripe/create-portal-session.post.ts`
  - `server/api/stripe/subscription-status.get.ts`
  - `server/api/stripe/webhook.post.ts`
  - `server/utils/ai/quota.ts`
- フロントエンド実装:
  - `pages/subscription.vue`
  - `components/ui/AppHeader.vue`
  - `composables/useAiQuota.ts`
- テスト:
  - `test/unit/server/api/stripe/stripe-api.test.ts`
  - `test/unit/server/db/database-stripe.test.ts`
  - `test/unit/server/ai-quota.test.ts`
- 関連方針:
  - [ピボット方針・収益モデル (`DOCS/pivot/README.md`)](../pivot/README.md)
  - [検証ロードマップ (`DOCS/pivot/roadmap-and-validation.md`)](../pivot/roadmap-and-validation.md)
