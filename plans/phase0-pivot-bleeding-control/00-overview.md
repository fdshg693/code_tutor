---
type: Plan
status: implementing-in-progress
---

## 実装ステータス

- [x] [01-remove-auth-backdoor-and-iac-env.md](01-remove-auth-backdoor-and-iac-env.md) — テスト用ログインバックドア除去＋IaC/環境変数テンプレート補完
- [x] [02-retire-legacy-domain-assets.md](02-retire-legacy-domain-assets.md) — SQL・脳トレ・生成系など不要ドメイン資産の撤去と残存画面の整合化
- [ ] [03-harden-ai-client-and-quota.md](03-harden-ai-client-and-quota.md) — AIモデルID正規化・入力長制限・検証＆API成功後のアトミックなクォータ消費
- [ ] [04-pause-billing-and-sync-docs.md](04-pause-billing-and-sync-docs.md) — アプリ内Stripe課金一時停止・誇大コピー除去・法務前提整理＋ルール/ドキュメント同期

# Phase 0: ピボット前の商用・セキュリティ止血＆土台整理 実装プラン - 概要

> [DOCS/pivot/roadmap-and-validation.md](../../DOCS/pivot/roadmap-and-validation.md) の Phase 0（Week 1 / 5〜8時間）および [DOCS/pivot/product-and-architecture.md](../../DOCS/pivot/product-and-architecture.md) の必須修正要件を実行するプラン。Phase 1（コードレビュー演習 MVP 構築）へ安全に着手できる状態まで土台を整理する。

## 要件

- `server/api/login.post.ts` のテスト用バックドア（`1@gmail.com` / `1234`）および UI・テスト内の前提を即時撤去する。
- SQL ドメイン・脳トレ/クイズ・プレイグラウンド・アプリ内問題生成（`alasql`、`/sql/*`、`/quiz`、`/playground`、`/api/generate-question`、`/api/ai-quiz` 等）を撤去し、ビルド・テストが通るクリーンな基盤にする。
- `iac/__main__.py`・`Pulumi.*.yaml`・`.env.example` の欠落環境変数（メール配信・アプリ URL・Stripe Price ID 等）を補完する。
- AI モデル ID を `gpt-6-luna` に統一（他モデルは一切使用しない）し、サーバー側入力文字数制限と「検証・API 成功後のアトミックなクォータ消費」へ改修する。
- 初期検証フェーズ中はアプリ内 Stripe 課金を一時停止（テスト決済表記・誇大コピーを除去し、課金解放前に法務 4ページを整備する前提を明文化）し、`.agents/rules/*.md` と `DOCS/` を実態に同期する。

## 実装ステップ

1. [01-remove-auth-backdoor-and-iac-env.md](01-remove-auth-backdoor-and-iac-env.md) — バックドア即時削除と IaC/環境変数補完（最優先の止血）
2. [02-retire-legacy-domain-assets.md](02-retire-legacy-domain-assets.md) — 不要ドメイン資産の一括撤去とトップ/プロフィール/ヘッダー・ビルドスクリプト整理
3. [03-harden-ai-client-and-quota.md](03-harden-ai-client-and-quota.md) — AI モデル正規化・入力長バリデーション・DB アトミッククォータ消費改修
4. [04-pause-billing-and-sync-docs.md](04-pause-billing-and-sync-docs.md) — アプリ内課金一時停止・コピー刷新・法務 4ページ前提整理＋ルール/ドキュメント同期

## 主要な決定事項

| 決定 | 理由 |
| --- | --- |
| Phase 0 の 5項目を 1プランフォルダ・4ステップに集約する | 共通ファイル（`nuxt.config.ts`、`pages/index.vue`、`AppHeader.vue`、`.agents/rules/` 等）への変更が連続するため、1フォルダ内で依存順に管理した方が競合と二重管理を防げる |
| JS 多層防御サンドボックス（`public/sandbox.html`, `useSecureJavaScriptExecution.ts`, `SecureJavaScriptEditor.vue`）は削除せず保留する | `product-and-architecture.md` の仕分け方針どおり、`/playground` ルートのみ撤去し、将来の JS バグ再現用途に流用余地を残す |
| Stripe の DB・Webhook 基盤は削除せず、機能フラグ（デフォルト無効）と UI 整理で課金を一時停止する | Phase 3（収益化解放）で単発買い切りパック課金へ転用する前提のため、課金受付のみを安全に遮断して基盤を温存する |
| AI モデルは `gpt-6-luna` に完全統一し、他モデル（`gpt-5.6-luna`, `gpt-4o-mini` 等）の参照・フォールバックを一切使用しない | ユーザー方針として利用モデルを `gpt-6-luna` 1本に固定するため（Step 1 実行中に初版の `gpt-4o-mini` 方針から変更） |
| クォータ消費は「事前上限チェック（非消費）」と「API 正常完了後の条件付き単一 UPDATE（アトミック消費）」に分離する | バリデーション失敗・API エラー・モック応答時の誤消費を防ぎ、SQLite / Turso 両方で同時リクエストのレースコンディションを防ぐため |

## 変更/新規ファイル一覧

（各ファイルの役割・読むべき既存ファイル・削除対象の詳細は各ステップを参照）

### 新規

- `server/utils/ai/validation.ts`（Step 3: AI リクエストの入力長・型バリデーション集約）

### 変更

- 認証・テスト: `server/api/login.post.ts`, `pages/login.vue`, `pages/register.vue`, `test/e2e/helpers.ts`, `test/integration/progress-recording.test.ts`
- IaC・環境設定: `iac/__main__.py`, `iac/Pulumi.prod.yaml`, `iac/Pulumi.dev.yaml`, `iac/README.md`, `.env.example`, `nuxt.config.ts`, `package.json`, `README.md`
- 画面・レイアウト: `pages/index.vue`, `pages/profile.vue`, `pages/subscription.vue`, `components/ui/AppHeader.vue`, `layouts/default.vue`, `composables/useUserProgress.ts`
- AI・DB・課金 API: `server/utils/ai/client.ts`, `server/utils/ai/quota.ts`, `server/utils/ai/services.ts`, `server/utils/ai/types.ts`, `server/api/openai.post.ts`, `server/utils/db/interfaces.ts`, `server/utils/db/base-adapter.ts`, `server/api/stripe/create-checkout-session.post.ts`, `server/api/stripe/create-portal-session.post.ts`
- テスト・ルール・ドキュメント: AI/Stripe/ページ/進捗/ガード系ユニット・統合・E2E テスト、`.agents/rules/*.md`、`DOCS/` 関連ドキュメント

### 削除（Step 2・Step 4 で実施）

- SQL / Quiz / Playground 関連のページ（`pages/sql/**`, `pages/quiz.vue`, `pages/playground.vue`）、API（`generate-question`, `ai-quiz`, `explanation`, `question-explanation`）、データ/スキーマ（`data/sql*.json`, `data/sqlExplanation/**`, `data/randomQuestions.json`, `data/index.ts`, `schemas/*.schema.json`, `scripts/generate-json-schemas.ts`）、コンポーネント/Composable/プラグイン（`alasql.client.ts`, `components/sql/**`, `components/random/**`, `components/ai/**`, `components/AiPromptModal.vue`, `components/UserMenu.vue`, `composables/useSql*` 等）、および対応する旧テスト・ルール（`.agents/rules/sql-quiz.md`）群

## ルール更新ポイント

本リポジトリのルール格納先は `.agents/rules/*.md`（および全体仕様書 `DOCS/`）。各ステップの最終仕上げとして Step 4 で一括同期する（個別ステップ内でも影響範囲を明記）。

- `.agents/rules/always.md`: SQL 学習プラットフォーム前提・`alasql`・`pnpm test:data` 記述をピボット後の土台構成へ更新
- `.agents/rules/auth.md`: テストバックドア前提の除去、正規登録・検証済みユーザーによるテスト前提を明記
- `.agents/rules/ai-service.md`: モデル `gpt-6-luna` 固定（他モデル一切不使用）、入力文字数上限、事前チェック＋API 成功後アトミック消費規約を追記
- `.agents/rules/sql-quiz.md`: SQL ドメイン撤去に伴い廃止（削除またはアーカイブ扱い）
- `.agents/rules/json-data.md` / `pages-routing.md` / `iac-vercel.md` / `testing.md` / `architecture.md` / `security-sandbox.md`: 削除されたルート・データ・テストと追加された IaC 環境変数・課金一時停止フラグを反映

## 進め方

- **TODO化**: 実装ステップ 1〜4 をそのまま順番に実行する（Step 2 の不要ドメイン撤去を Step 3 の AI 改修より先に終えることで、改修対象エンドポイントを最小化する）。各ステップの実行主体・TODO 粒度は各ステップファイルの「進め方」節に従う。
- **着手前手順**: プランレビュー完了後、実行着手前に `uv run plans/snapshot_plan.py plans/phase0-pivot-bleeding-control` で初版を `snapshot/` へ凍結する。
