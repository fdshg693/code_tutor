---
type: Plan Step
status: implementing-done
---

# Step 3: クリック率・演習完了率・有料パック購入意向の計測導線実装

> [00-overview.md](00-overview.md) の Step 3。Step 1（アクセス解析基盤）および Step 2（未ログイン体験導線）の完了後に着手する。

## やること

流入から演習完了・登録・有料パック購入意向までのファネルイベントを画面・操作へ組み込み、`ENABLE_BILLING=false` を維持したまま有料パック購入意向（事前登録フォーム / Zenn 本 ¥1,500〜¥2,980 リンク）を定量計測できる UI 導線と計測規約を整備する。

## 読むべきファイル・実行推奨Grep

**解析基盤・既存 UI を確認するため（優先度: 高）**

- 読む: `composables/useAnalytics.ts`（Step 1 で作成） — イベント送信 API と UTM 属性の扱い
- 読む: `pages/index.vue` — トップページ構成と CTA 配置
- 読む: `pages/subscription.vue` — 課金一時停止中（`ENABLE_BILLING=false`）の表示内容との整合確認
- 読む: `nuxt.config.ts` / `.env.example` / `iac/__main__.py` — 外部 URL 用公開環境変数の追加位置

**演習完了・結果表示画面を確認するため（優先度: 高・着手時必須）**

- 読む: Phase 1 で作成されたレビュー結果表示コンポーネント・ケース詳細ページ
- Grep: `enableBilling` — 課金フラグ参照箇所を確認し、Phase 2 の購入意向導線がアプリ内課金解放と混線しないことを確認

## 触るファイル

### 新規

- `components/marketing/PaidPackInterestCard.vue` — 演習完了後・体験枠終了後・トップページに配置する「有料パック（買い切り予定）先行案内・事前登録 / Zenn 本」CTA カード（クリックイベント計測付き）

### 変更

- `composables/useAnalytics.ts` — ファネル標準イベント名（型安全なイベント定義）と UTM パラメータ（`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`）のセッション内保持ヘルパーを追加
- `test/unit/composables/useAnalytics.test.ts` — ファネルイベント型・UTM 保持・非 PII サニタイズの単体テストケースを追加
- `nuxt.config.ts` / `.env.example` / `iac/__main__.py` — 外部計測先リンク用の公開環境変数（`NUXT_PUBLIC_ZENN_BOOK_URL`, `NUXT_PUBLIC_WAITLIST_URL`）を追加（未設定時は該当ボタンを非表示にしてリンク切れを防止）
- `pages/index.vue` — ファーストビュー CTA クリック計測と、ページ下部への `PaidPackInterestCard` 配置
- `pages/register.vue` / `pages/verify-email.vue` — 登録送信・メール認証完了イベントの発火
- Phase 1 で作成されるレビュー演習一覧・詳細・採点結果コンポーネント — `case_viewed`, `diff_file_switched`, `review_submitted`, `review_completed`, `signup_cta_clicked` の各ファネルイベントを発火させ、採点完了画面に `PaidPackInterestCard` を配置
- `.agents/rules/architecture.md` — ファネル標準イベント命名規約と UTM 保持方針を追記
- `.agents/rules/iac-vercel.md` — 新規追加した公開環境変数（`NUXT_PUBLIC_ZENN_BOOK_URL`, `NUXT_PUBLIC_WAITLIST_URL`）を管理対象リストへ追記

## 決定事項・注意点／落とし穴

| 決定・注意点 | 理由 |
| --- | --- |
| ファネルイベント名はスネークケースで固定し、型定義でスペルミスを防ぐ | 3ヶ月後の Go / Pivot / No-Go 判定時にイベント名の表記揺れで集計が壊れるのを防ぐため |
| 計測イベントにメールアドレス・ユーザー名・レビュー本文などの個人情報（PII）や機密情報を一切含めない | プライバシー保護および解析サービス側の規約違反防止のため。送信するのは `case_id`, `is_guest`, `score_bucket`, `utm_*`, `cta_location` 等の非 PII 属性のみ |
| 有料パック購入意向の受け皿は「Zenn 本販売リンク」および「外部事前登録フォーム（Tally / Google Forms 等）」とし、アプリ内 Stripe 課金（`ENABLE_BILLING=false`）は解放しない | `always.md` の「課金解放前に法務 4ページ整備必須」を遵守しつつ、最速で支払い意欲（WTP）と事前登録件数（Go 基準: 20件以上）を計測するため |
| `NUXT_PUBLIC_ZENN_BOOK_URL` / `NUXT_PUBLIC_WAITLIST_URL` が未設定の場合は該当 CTA を自動で非表示にする | 準備前のリンク切れやダミー URL 露出を防ぐため |
| UTM パラメータは初回ランディング時に `sessionStorage` へ保存し、後続の演習完了・登録・購入意向 CTA クリックイベントにも自動付与する | SPA 遷移でクエリ文字列が消えると、どの X 投稿 / Zenn 記事から購入意向が生まれたか帰属分析できなくなるため |

## ルール更新ポイント

- `.agents/rules/architecture.md`（追記）: ファネルイベントの標準命名・UTM 付与・非 PII 制約を追記する。
- `.agents/rules/iac-vercel.md`（追記）: 「管理対象の主要環境変数」に `NUXT_PUBLIC_ZENN_BOOK_URL` および `NUXT_PUBLIC_WAITLIST_URL` を追記する。

## 進め方

- **実行主体**: メインエージェントがイベント型定義・UI 組み込み・環境変数同期を一貫して実施する。
- **TODO化**: (1) `useAnalytics.ts` のファネルイベント型定義＋UTM 保持実装と `test/unit/composables/useAnalytics.test.ts` 拡充、(2) `PaidPackInterestCard.vue` 作成と環境変数（`nuxt.config.ts` / `.env.example` / `iac/__main__.py`）同期、(3) トップ・演習画面・登録画面へのイベント発火組み込みとルール更新、の 3項目で進める。
