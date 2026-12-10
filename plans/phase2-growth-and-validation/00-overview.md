---
type: Plan
status: implementing-in-progress
order: 2/2
depends_on:
  - ../phase1-review-mvp/00-overview.md # Step 2〜4 は Phase 1（ケースローダー・レビュー演習UI・AI構造化採点・実ケース投入）完了が前提
---

## 実装ステータス

- [x] [01-seo-ogp-and-analytics.md](01-seo-ogp-and-analytics.md) — SEO基本設定・静的アセット（OGP/robots/sitemap/favicon）とアクセス解析基盤の導入
- [x] [02-guest-trial-experience.md](02-guest-trial-experience.md) — 未ログイン（ゲスト）体験導線の実装（最初の1〜2ケース開放・登録戻り導線）
- [x] [03-funnel-and-wtp-measurement.md](03-funnel-and-wtp-measurement.md) — クリック率・演習完了率・有料パック購入意向（事前登録 / Zenn本）計測導線の実装
- [ ] [04-content-distribution-and-validation.md](04-content-distribution-and-validation.md) — X / Zenn 発信（5〜10本）テンプレート整備と3ヶ月 Go / Pivot / No-Go 検証運用の開始

# Phase 2: 集客・反応検証 実装プラン - 概要

> [DOCS/pivot/roadmap-and-validation.md](../../DOCS/pivot/roadmap-and-validation.md) の Phase 2（Week 4〜6 / 5〜10時間）を実現するための詳細プラン。

## 要件

- SEO 基本設定（`useHead`、OGP、シェア用カード、`robots.txt`、`sitemap.xml`、`favicon.ico`）とアクセス解析（PostHog）を導入する。
- 未ログインでも最初の 1〜2ケースは PR 差分の閲覧・レビュー体験ができる導線を用意し、登録・メール認証の壁を後ろ倒しにする。
- クリック率・演習完了率・有料パック購入意向（事前登録 / Zenn 本 ¥1,500〜¥2,980 等）をファネルイベントとして定量計測できるようにする。
- X / Zenn での実ケース記事発信（5〜10本）と、公開 3ヶ月時点の Go / Pivot / No-Go 判断ゲートを運用できる体制・ドキュメントを整える。

## 実装ステップ

1. [01-seo-ogp-and-analytics.md](01-seo-ogp-and-analytics.md) — SEO 基本設定・静的アセット・アクセス解析基盤の導入（Phase 1 未完了でも先行着手可。`sitemap.xml` のケース URL 連動は Phase 1 完了後に接続）
2. [02-guest-trial-experience.md](02-guest-trial-experience.md) — 未ログイン体験導線と登録・メール認証後リダイレクト導線の実装（**Phase 1 のレビュー演習ページ・ケースローダー完成が前提**）
3. [03-funnel-and-wtp-measurement.md](03-funnel-and-wtp-measurement.md) — ファネルイベント計測と有料パック購入意向（事前登録 / Zenn 本）導線の実装（**Phase 1 + Step 1〜2 完了が前提**）
4. [04-content-distribution-and-validation.md](04-content-distribution-and-validation.md) — X / Zenn 発信（5〜10本）の運用テンプレート整備・公開確認・3ヶ月判定ゲートの計測運用開始（**Step 1〜3 + Phase 1 実ケース 5〜10件公開が前提**）

## 主要な決定事項

| 決定 | 理由 |
| --- | --- |
| Step 1 のみ先行着手可能とし、Step 2〜4 は Phase 1（レビュー演習 MVP）の完成後に統合する | 現時点で Phase 1 の `content/review-cases/` および演習画面が未実装のため。SEO・アクセス解析基盤だけ先に固めて手戻りを防ぐ |
| `sitemap.xml` と `robots.txt` は Nitro サーバールート（`server/routes/`）で動的生成する | 静的ファイル手書きだとドメイン変更や Phase 1 以降のケース追加時にズレ・更新漏れが起きる。`import.meta.glob` ローダー経由なら Vercel サーバーレス制約（`fs.readFileSync` 禁止）も維持できる |
| アクセス解析は PostHog（`posthog-js`）を採用し、`persistence: 'memory'`・autocapture 無効・未設定時 no-op で抽象化する | 無料枠でファネル計測が完結し、Phase 3 のプライバシーポリシー整備前でも Cookie 非使用・非 PII の安全な計測が可能。未設定時 no-op でテスト汚染も防ぐ |
| 未ログイン体験は「最初の 1〜2ケースの差分閲覧・レビュー記述体験」を開放し、AI 構造化採点と進捗保存は無料登録後に誘導する（デフォルト方針） | 未ログインへ `gpt-6-luna` API を開放するとボット連打による原価超過リスクが高い。無料登録を挟むことでコスト保護と登録 CV 計測を両立する |
| メール認証経由の復帰導線は認証リンクの `redirect` クエリ（サーバー側検証付き）で引き継ぎ、レビュー下書きは `localStorage`（TTL 付き）へ退避する | メールクライアントからのリンクは別タブで開かれることが多く、`sessionStorage` 頼みだと復帰先と下書きが失われるため |
| 有料パック購入意向の計測は `ENABLE_BILLING=false` を維持したまま、Zenn 本リンク／外部事前登録フォーム＋イベント計測で行う | Phase 3 の法務 4ページ整備前にアプリ内課金や新たな個人情報 DB テーブルを増やさず、最小コストで支払い意欲（WTP）を検証するため |
| `nuxt.config.ts` の本番・開発両方の CSP、`/ogp.png` の `Cross-Origin-Resource-Policy`、および管理・認証系ルートの `X-Robots-Tag: noindex, nofollow` を明示設定する | 現行 CSP のままでは解析通信がブロックされ、`CORP: same-origin` は OGP プレビュー読み込みと衝突しうるため |

## 変更/新規ファイル一覧

（各ファイルの役割・読むべき既存ファイルは各ステップを参照）

### 新規

- `public/favicon.ico`
- `public/ogp.png`（SNS シェア用 OGP カード画像）
- `server/routes/robots.txt.ts`
- `server/routes/sitemap.xml.ts`
- `composables/useAnalytics.ts`
- `plugins/analytics.client.ts`
- `components/review/GuestTrialBanner.vue`（または Phase 1 のコンポーネント配置規約に合わせたパス）
- `components/marketing/PaidPackInterestCard.vue`
- `DOCS/pivot/distribution-and-validation-ops.md`
- `test/unit/composables/useAnalytics.test.ts`
- `test/unit/server/seo-routes.test.ts`
- `test/e2e/guest-trial-and-seo.spec.ts`

### 変更

- `package.json`（`posthog-js` 追加）
- `nuxt.config.ts`
- `.env.example`
- `iac/__main__.py`
- `pages/index.vue`
- `pages/login.vue`
- `pages/register.vue`
- `pages/verify-email.vue`
- `composables/useAuth.ts`
- `server/api/register.post.ts`
- `server/api/auth/resend-verification.post.ts`
- `server/utils/services/mail.service.ts`
- `middleware/auth.global.ts`
- `components/ui/AppHeader.vue`
- `test/unit/pages/index.test.ts`
- `test/unit/components/AppHeader.test.ts`
- `test/e2e/navigation.spec.ts`
- Phase 1 で作成されるレビュー演習一覧・詳細ページおよびケースローダー（Step 2〜3 で接続）
- `.agents/rules/pages-routing.md`
- `.agents/rules/architecture.md`
- `.agents/rules/iac-vercel.md`
- `DOCS/pivot/roadmap-and-validation.md`

## ルール更新ポイント

- `.agents/rules/pages-routing.md`（Step 1〜2, 追記）: 各ページの `useHead` / OGP 設定規約、`X-Robots-Tag: noindex, nofollow` 対象、公開体験ルート（未ログイン許可）と認証保護ルートの境界、および `redirect` クエリのオープンリダイレクト防止規約を追記
- `.agents/rules/architecture.md`（Step 1・Step 3, 追記）: アクセス解析（`useAnalytics`）の非 PII 原則・未設定時 no-op・Cookie 非使用設定の規約を追記
- `.agents/rules/iac-vercel.md`（Step 1・Step 3, 追記）: 管理対象の主要環境変数へアクセス解析用キー（`NUXT_PUBLIC_POSTHOG_KEY`, `NUXT_PUBLIC_POSTHOG_HOST`）および外部購入意向リンク（`NUXT_PUBLIC_ZENN_BOOK_URL`, `NUXT_PUBLIC_WAITLIST_URL`）を追記
- `DOCS/pivot/roadmap-and-validation.md`（Step 4, チェック更新）: Phase 2 完了項目のチェックボックスと検証開始日の同期

## 進め方

- **TODO化**: ステップ一覧の各項目を 1ステップずつ順に完了させ、各ステップ内の TODO は「1項目 = 1コミット/1レビュー単位」で進める。各ステップの実行主体・細分 TODO は各ステップファイルの「進め方」節を参照する。
- **Phase 1 完了ゲートと依存同期**: Step 1 は先行実施可。Step 2 以降は Phase 1（`plans/phase1-review-mvp/`）のレビュー演習ルート・ケースローダーがマージされた後に着手し、実際のファイルパスに合わせて「触るファイル」を同期してから実装する。`order` / `depends_on` / `blocks` は `plans/phase1-review-mvp/00-overview.md` と相互設定済み。
