---
type: Plan Step
status: implementing-done
---

# Step 1: テスト用ログインバックドア除去＋IaC/環境変数テンプレート補完

## やること

- `server/api/login.post.ts` に残存するテスト用バックドア（`1@gmail.com` / `1234` による認証バイパス・ユーザー自動作成）を即時削除し、ログイン・登録画面のテストアカウント案内およびバックドア依存テストを正規認証フローへ切り替える。
- `iac/__main__.py`（および `Pulumi.prod.yaml` / `Pulumi.dev.yaml` / `iac/README.md` / `.env.example`）に欠落している環境変数（`RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL`, `STRIPE_PRICE_BASIC_ID` 等）を補完し、本番デプロイ時にメール認証・リダイレクト設定が欠落しない状態にする。

## 読むべきファイル・実行推奨Grep

**バックドア削除と影響箇所を把握するため（優先度: 高）**

- 読む: `server/api/login.post.ts` — テスト用バックドア分岐と正規認証処理の境界を確認
- 読む: `pages/login.vue`, `pages/register.vue` — 画面下部のテスト用アカウント案内ブロックの位置と構造を確認
- Grep: `1@gmail\.com` — テスト・ヘルパー・ドキュメントに残るバックドア前提の全箇所を漏れなく抽出

**テストの修正方針を確認するため（優先度: 高）**

- 読む: `test/integration/progress-recording.test.ts` — バックドアユーザーに依存している箇所を確認
- 読む: `test/e2e/helpers.ts`, `test/e2e/authentication.spec.ts` — E2E ログインヘルパーの前提（シードユーザーまたは新規登録）を確認

**IaC と Nuxt runtimeConfig の環境変数対応を確認するため（優先度: 中）**

- 読む: `nuxt.config.ts` — `runtimeConfig` が参照している全 `process.env.*` の一覧を正本として確認
- 読む: `iac/__main__.py`, `iac/Pulumi.prod.yaml`, `iac/Pulumi.dev.yaml`, `iac/README.md` — 既存の `env_definitions` 記述規則（`is_secret`, `sensitive`, `targets`）と設定例を確認
- 読む: `.env.example` — 現行テンプレートの記載漏れ・説明文を確認

## 触るファイル

### 変更

- `server/api/login.post.ts` — `1@gmail.com` / `1234` のレガシーテストユーザー分岐を完全削除
- `pages/login.vue` — テスト用アカウント（`1@gmail.com` / `1234`）の表示ブロックを削除
- `pages/register.vue` — テスト用アカウント（`1@gmail.com` / `1234`）の表示ブロックを削除
- `test/integration/progress-recording.test.ts` — `requireAuthUser` の `vi.mock` 内にハードコードされた `email: '1@gmail.com'` を通常のテストメールアドレスへ差し替え
- `test/e2e/helpers.ts` — `1@gmail.com` / `1234` 固定ログインを廃し、テスト用ユーザー作成・正規ログイン方式へ修正
- `iac/__main__.py` — `env_definitions` に `RESEND_API_KEY`（secret）, `EMAIL_FROM`, `APP_URL`, `STRIPE_PRICE_BASIC_ID`（および将来の課金有効化フラグ `ENABLE_BILLING` 等）を追加
- `iac/Pulumi.prod.yaml`, `iac/Pulumi.dev.yaml` — 追加した非シークレット項目のコメント例・初期設定を追記
- `iac/README.md` — 追加した Pulumi config キーの設定手順を追記
- `.env.example` — `STRIPE_PRICE_BASIC_ID`・`ENABLE_BILLING` 等の欠落項目を補完し、実態に合わせて説明を整理

## 決定事項・注意点／落とし穴

| 決定 | 理由 |
| --- | --- |
| バックドア削除は環境変数による開発時限定復活なども行わず完全削除する | 認証バイパス経路の残存自体が重大なセキュリティリスクであり、開発時は正規登録または管理者作成スクリプトで代替できるため |
| `iac/__main__.py` の `OPENAI_MODEL` デフォルト変更は Step 3（AI 正規化）と連動させるか、本ステップで `gpt-6-luna` へ先行統一して差分を最小化する | Step 1 で `iac/__main__.py` を編集するため、ここで `gpt-6-luna` へ合わせておくと IaC ファイルを二度触らずに済む（ただしアプリ側の統一は Step 3 で完了させる） |
| `STRIPE_PRICE_BASIC_ID` は Phase 0 時点の `nuxt.config.ts` 欠落補完として追加し、将来の買い切りパック用 Price ID 移行（Phase 3）時に差し替える前提でコメントを明記する | `product-and-architecture.md` の欠落補完要件を満たしつつ、Phase 3 での買い切り課金設計との混同を避けるため |

- **落とし穴**: `test/e2e/` 内の他テストが `test/e2e/helpers.ts` のログイン関数を呼び出している場合、DB にメール検証済みユーザーが存在しないとログインが 403（未検証）で失敗する。`email_verified = true` でテストユーザーを用意する導線を必ず確認する。
- **落とし穴**: `iac/__main__.py` で `RESEND_API_KEY` を追加する際は `is_secret: True` / `sensitive: True` を必ず設定し、平文で Pulumi state や Vercel ログに出ないようにする。

## ルール更新ポイント

- `.agents/rules/auth.md`: テストバックドアは禁止・削除済みである旨を反映（Step 4 でまとめて同期、または本ステップ完了時に先行反映）
- `.agents/rules/iac-vercel.md`: 追加した必須環境変数（`RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL`, `STRIPE_PRICE_BASIC_ID`）を一覧へ反映

## 進め方

- **実行主体**: メインエージェント単独で実施（認証修正と IaC 補完は互いに独立しているため、1セッション内で順に完了させる）。
- **TODO化**: 「バックドア削除＋画面・テスト修正」「IaC・`.env.example` 環境変数補完」「単体・統合テスト実行による回帰確認」の 3項目。

## 計画との差分

- 初版では `OPENAI_MODEL` の統一先を `gpt-4o-mini` としていたが、ユーザー方針により `gpt-6-luna` へ統一（他モデルは一切使用しない）する形へ変更し、IaC・`.env.example` および後続ステップ（Step 3・Step 4）の記述を更新した。
