---
type: Plan Step
status: implementing-done
---

# Step 4: アプリ内 Stripe 課金一時停止・誇大コピー除去・法務前提整理＋ルール/ドキュメント同期

## やること

- 初期検証フェーズ中はアプリ内 Stripe 課金を一時停止（テスト決済表記・`'price_basic'` ハードコード・誇大コピーを除去し、API 側にも機能フラグガードを設置）し、課金解放前に法務 4ページを整備する前提を UI・設定・フッター構成へ明文化する。
- Step 1〜4 で実施した削除・変更に合わせて、`.agents/rules/*.md` および `DOCS/` 配下の該当仕様書・ロードマップをすべて実態に同期し、Phase 0 の完了確認（lint・typecheck・test・build）を行う。

## 読むべきファイル・実行推奨Grep

**課金 UI・API・コピーの残存箇所を把握するため（優先度: 高）**

- 読む: `pages/subscription.vue` — テスト決済表記、`'price_basic'` ハードコード、購入ボタン、AI クォータメーター表示を確認
- 読む: `server/api/stripe/create-checkout-session.post.ts`, `server/api/stripe/create-portal-session.post.ts`, `server/api/stripe/subscription-status.get.ts` — 機能フラグによる課金一時停止ガードの挿入位置と既存テストへの影響を確認
- 読む: `layouts/default.vue`, `components/ui/AppHeader.vue`, `pages/index.vue` — `/subscription` への導線リンク、誇大コピー（「無制限のAI」等）、フッター構造を確認
- Grep: `無制限|テスト決済|price_basic|¥300|/subscription` — 誇大コピーや旧サブスク表記の取りこぼしを確認

**ルール・ドキュメントの同期対象を把握するため（優先度: 中）**

- 読む: `.agents/rules/always.md`, `.agents/rules/auth.md`, `.agents/rules/ai-service.md`, `.agents/rules/sql-quiz.md`, `.agents/rules/json-data.md`, `.agents/rules/pages-routing.md`, `.agents/rules/iac-vercel.md`, `.agents/rules/testing.md`, `.agents/rules/architecture.md`, `.agents/rules/security-sandbox.md` — Phase 0 変更で陳腐化する記述・`globs`（削除された `pages/playground.vue` 等）を特定
- 読む: `DOCS/README.md`, `DOCS/ai/openai-response-api.md`, `DOCS/features/user-profile-progress.md`, `DOCS/auth-security/subscription.md`, `DOCS/features/subscription-billing.md`, `DOCS/features/README.md`, `DOCS/pivot/roadmap-and-validation.md`, `README.md` — 旧サブスク（¥300/月・無制限・SQL問題）・旧モデル・テストアカウント記述の更新箇所を確認
- 読む: `test/unit/server/api/stripe/stripe-api.test.ts` — 課金一時停止ガード導入に伴うテスト更新箇所を確認

## 触るファイル

### 変更

- `nuxt.config.ts` — 課金機能の一時停止フラグ `runtimeConfig.enableBilling`（`process.env.ENABLE_BILLING === 'true'`、デフォルト `false`）および必要に応じ `runtimeConfig.public.enableBilling` を追加
- `server/api/stripe/create-checkout-session.post.ts`, `server/api/stripe/create-portal-session.post.ts` — `enableBilling` が無効な場合は `503 Service Unavailable`（準備中メッセージ）を返して課金・ポータル生成を遮断（なお `Origin` ヘッダ依存の `runtimeConfig.appUrl` 化は Phase 3 収益化解放スコープで実施し、本ステップでは遮断ガードのみに絞る）
- `pages/subscription.vue` — テスト決済注意書き、`'price_basic'` 呼び出し、月額 ¥300 サブスク購入ボタン・誇大コピーを削除し、「初期検証フェーズのためアプリ内課金は一時停止中（法務 4ページ整備・買い切りパック設計完了後に開放予定）」の案内画面＋ログインユーザーの AI 利用枠表示のみに整理
- `components/ui/AppHeader.vue` — ユーザーメニューおよびモバイルメニューの `/subscription` リンクを一時非表示（または課金フラグ連動）にし、未開放課金への誤導線をなくす
- `layouts/default.vue` — フッターに法務 4ページ（特定商取引法に基づく表記・利用規約・プライバシーポリシー・お問い合わせ）の設置枠を前提としたレイアウト整理を実施（リンク切れは設置せず、Phase 3 の課金解放前に追加する旨を明確化）
- `test/unit/server/api/stripe/stripe-api.test.ts` — `enableBilling: false`（デフォルト）時の 503 遮断テストと、`enableBilling: true` 時の既存正常系テストを両立させる
- `.agents/rules/always.md`, `.agents/rules/auth.md`, `.agents/rules/ai-service.md`, `.agents/rules/json-data.md`, `.agents/rules/pages-routing.md`, `.agents/rules/iac-vercel.md`, `.agents/rules/testing.md`, `.agents/rules/architecture.md`, `.agents/rules/security-sandbox.md` — Phase 0 後の実装実態（バックドア撤去、SQL/Quiz/Playground 撤去、AI モデル・入力長・アトミッククォータ規約、IaC 環境変数、課金一時停止フラグ、`globs` 更新）へ同期更新
- `DOCS/README.md`, `DOCS/ai/openai-response-api.md`, `DOCS/features/user-profile-progress.md`, `DOCS/auth-security/subscription.md`, `DOCS/features/subscription-billing.md`, `DOCS/features/README.md`, `DOCS/pivot/roadmap-and-validation.md`, `README.md` — 旧機能・旧サブスク表記・旧モデル・テストアカウント記述の更新および Phase 0 完了状態の反映

### 削除

- `components/UserMenu.vue` — 未使用かつ `/subscription` 導線が残存しているため削除（削除前に Grep で利用元ゼロを最終確認）
- `.agents/rules/sql-quiz.md` — SQL ドメイン完全撤去に伴い削除（参照リンクも `.agents/rules/always.md` から除去）

## 決定事項・注意点／落とし穴

| 決定 | 理由 |
| --- | --- |
| `pages/subscription.vue` や `server/api/stripe/*` を削除せず、`enableBilling` フラグ（デフォルト `false`）で停止する | Phase 3（収益化解放）で単発買い切りパック課金へ転用する資産であり、Webhook 冪等性や DB テスト基盤を壊さずに安全に受付だけ止められるため |
| 法務 4ページ本体は Phase 0 では作成せず、課金解放（Phase 3）の必須前提として明文化・フッター構造の受け皿整理に留める | `roadmap-and-validation.md` の「初期検証フェーズでは課金を一時停止し、課金解放前に法務 4ページを整備する前提で整理」に合わせ、MVP 公開前の過剰作業を防ぐため |
| `server/api/stripe/webhook.post.ts` は既存契約者のイベント整合性を壊さないよう削除しない（ただし新規課金は Checkout 遮断により発生しない） | 既存の `processed_stripe_events` テストと Phase 3 転用資産を維持するため |

- **落とし穴**: `stripe-api.test.ts` が `enableBilling` 未設定のモック `useRuntimeConfig()` を使っている場合、デフォルト `false` にすると既存の Checkout/Portal 成功テストが 503 で落ちる。テスト側で「デフォルト（無効）時は 503」「`enableBilling: true` 指定時は既存どおり成功」を明示的に検証するよう更新する。
- **落とし穴**: `.agents/rules/always.md` に残っている旧ルールファイル（`sql-quiz.md` 等）への参照パスや `pnpm test:data` の記述を放置すると、Phase 1 以降のエージェントが誤った前提で動作する。必ず全 `.agents/rules/*.md` の相互参照を Grep で確認する。

## ルール更新ポイント

本ステップ自体が Phase 0 全体のルール同期を担う。更新対象は以下のとおり（新規ルールファイルは不要、既存ファイルの更新・廃止のみ）：

- `.agents/rules/always.md`: プロジェクト概要・コアエンジン（`alasql` 削除）・主要コマンド・機能別ルール参照先を更新
- `.agents/rules/auth.md`: バックドア削除済み・正規認証前提を追記
- `.agents/rules/ai-service.md`: `gpt-6-luna` 固定（他モデル一切不使用）、入力文字数上限、検証・API 成功後アトミック消費、モック時非消費を追記
- `.agents/rules/iac-vercel.md`: `RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL`, `STRIPE_PRICE_BASIC_ID`, `ENABLE_BILLING` を追記
- `.agents/rules/json-data.md`, `.agents/rules/pages-routing.md`, `.agents/rules/testing.md`, `.agents/rules/architecture.md`, `.agents/rules/security-sandbox.md`: 撤去した SQL/Quiz/Playground 資産・`globs`（`pages/playground.vue`）と更新後のテスト・ビルド方針を反映
- `.agents/rules/sql-quiz.md`: 削除

## 進め方

- **実行主体**: メインエージェントが課金一時停止（API・UI・テスト）を実施。ルール・ドキュメントの差分洗い出しは必要に応じてサブエージェントへ委任してよい。
- **TODO化**: 「①`enableBilling` フラグ＋Stripe API 遮断＋`subscription.vue`/ヘッダー/フッター整理＋テスト更新」「②`.agents/rules/*.md`・`DOCS/` 一括同期」「③Phase 0 全体検証（`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`）」の 3項目。
