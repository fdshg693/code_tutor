# プロダクト設計・既存資産の仕分け・技術要件

> [DOCS/pivot/README.md](./README.md) の最終決定に基づき、ピボット後のプロダクト設計要件、既存資産の流用・廃止方針、および商用化に向けた必須修正事項を定義します。

---

## 1. コア設計原則（確定要件）

### 原則 1: 問題生成のアプリ完全切り離し（リアル性の担保）
- アプリ内の動的生成機能（`/api/generate-question`, `/api/ai-quiz` 等）は**廃止**する。
- 机上で問題を作成すると不自然さや品質のブレが生じやすいため、**ローカル環境等で実際に AI コーディングエージェント（Claude Code / Cursor / Codex 等）へ実務タスクを指示した実アウトプット**を元ネタにする。
- アプリ本体は動的生成を行わず、**「リアルな PR 差分の閲覧 → レビューコメント記述 → AI 構造化採点 → 弱点タグ復習」**に専念する。

### 原則 2: 非単一 JSON のマルチファイル／Git 差分データ設計
- 問題素材は「複数ファイル／フォルダ構造」や「直前数コミットの Git 差分（PR diff）」になるため、**全問題を 1つの巨大 JSON に押し込める設計は採用しない**。
- **1ケース = 1ディレクトリ**としてファイル単位・ディレクトリ単位で細かく分離して管理し、UI 上で GitHub PR の「Files changed」のように**ユーザーが各ファイルの差分を都度切り替えながらチェックできる体験**をコアとする。
- Vercel サーバーレス環境の制約（`fs.readFileSync` / `path.join(process.cwd(), ...)` 禁止）は、`import.meta.glob(..., { eager: true, query: '?raw' })`（またはビルド前スクリプトによる静的モジュール生成）で維持する。

### 原則 3: AI 構造化採点と弱点復習ループ
- ユーザー記述のレビュー指摘を OpenAI Response API の構造化出力（JSON Schema）で採点し、既存の `progress` / `mistakes` / `bookmarks` テーブルへ連動させて弱点カテゴリの復習ループを回す。

---

## 2. コンテンツ制作ワークフロー＆データ構造案

### オフライン制作ワークフロー（アプリ外）
1. ローカルのリポジトリ（またはサンプルアプリ）に対し、実際の AI コーディングエージェントへ実務タスクを指示し、複数ファイル・複数コミットの変更を出力させる。
2. 実際に発生したリアルな欠陥（仕様の解釈違い、エッジケース漏れ、DB 競合・N+1、認証・認可漏れ、XSS/SQLi、既存設計との不整合など）を抽出し、不要な機密・ノイズを整形して **1ケース = 1ディレクトリ** に保存する。
3. 模範指摘ポイント（必須指摘・加点指摘・誤検知しやすい罠）を採点基準（`rubric.md`）として併置する。

### ディレクトリ構造案（細部は実装プランで確定）

```text
content/review-cases/
└── 001-auth-session-race/
    ├── meta.yaml              # タイトル、難易度、言語、タグ（security/concurrency等）、前提仕様サマリー
    ├── commits.md             # 直前コミット履歴・PR説明文（AIエージェントの作業背景）
    ├── diffs/                 # ファイル単位の差分（または変更前後ファイル群）
    │   ├── 01-server-api-login.ts.diff
    │   ├── 02-server-utils-session.ts.diff
    │   └── 03-tests-login.spec.ts.diff
    └── rubric.md              # 採点基準（必須指摘項目・重要度・模範レビュー解説）※サーバー側のみ参照
```

### UI・バンドル要件
- **PR レビュー UI**: 左（または上部）にファイルツリー／変更ファイル一覧、右にシンタックスハイライト付きのファイル単位差分ビューを配置し、ファイルを切り替えながら差分確認・レビュー指摘記述ができる構成にする。
- **機密分離（バンドル境界）**:
  - クライアント表示用（`meta.yaml`, `commits.md`, `diffs/*`）はフロント側または公開 API 経由で提供。
  - 採点基準（`rubric.md`）はクライアントへ露出させず、`server/` 側の静的バンドル（`import.meta.glob` 等）のみで読み込む。

---

## 3. AI 構造化採点仕様とコスト・安全ガード

### 構造化出力（OpenAI Response API / JSON Schema）
現行の「空文字以外で即正解」となる分析採点の抜け穴を廃止し、以下の構造化レスポンスで厳密に採点する。

| フィールド | 型・仕様 | 用途 |
| :--- | :--- | :--- |
| `score` | `number`（0〜100、`>= 70` で合格） | 合格判定・進捗記録 |
| `matchedIssues` | `Array`（指摘できた欠陥リスト） | 正解フィードバック表示 |
| `missedIssues` | `Array`（見逃した欠陥と解説） | 学習・模範レビュー解説表示 |
| `weaknessTags` | `string[]`（欠陥カテゴリタグ） | `mistakes` テーブルへの弱点記録・復習抽出 |

### コスト・安全ガード（必須改修）
1. **モデル ID の正規化**: 現行のデフォルト `'gpt-5.6-luna'`（毎回 Response API 失敗→`gpt-4o-mini` へフォールバックする無駄な 2段階通信）を廃止し、実在する低コスト安定モデル（`gpt-4o-mini` / `gpt-4.1-mini` 等）へ明示固定する。
2. **入力文字数上限の厳格化**: ユーザーレビューコメント（例: 最大 2,000文字）を含む全リクエストフィールドにサーバー側で文字数バリデーションを課し、長文入力による原価超過を防ぐ。
3. **クォータ消費のタイミング修正とアトミック更新**:
   - 現行の「バリデーション前・API 呼び出し前消費（失敗・モック時ロールバックなし）＋非アトミック更新」を廃止する。
   - **入力バリデーション通過・OpenAI API 正常完了後にアトミックに消費**（エラー・タイムアウト時は消費しない）する設計へ改修する。

---

## 4. 既存資産の仕分け

| 区分 | 資産・機能 | 対象ファイル・テーブル例 | ピボット後の扱い |
| :--- | :--- | :--- | :--- |
| **流用（コア基盤）** | DB 抽象化層（Turso / SQLite 透過切替） | `server/utils/db/*`（7テーブル＋マイグレーション） | **そのまま流用**（問題 ID 体系をケース ID へ拡張） |
| **流用（コア基盤）** | 認証・メール認証（Session Cookie, bcrypt, Resend） | `server/utils/auth/*`, `server/utils/services/verification.service.ts`, `mail.service.ts`, `pages/login.vue`, `register.vue`, `verify-email.vue` | **流用**（下記セキュリティ修正を適用） |
| **流用（コア基盤）** | 進捗・誤答・ブックマーク基盤 | `server/api/user/*`（`progress`, `mistakes`, `bookmarks`）, `pages/profile.vue` | **そのまま流用**（弱点レビュー観点の復習ループへ転用） |
| **流用（コア基盤）** | Stripe 課金＆Webhook 冪等性 | `server/api/stripe/*`, `processed_stripe_events` テーブル | **流用**（月額サブスクから**単発買い切りパック課金**へ切替） |
| **流用・改修** | AI API 基盤・利用枠管理 | `server/utils/ai/client.ts`, `quota.ts`, `prompts.ts` | **改修して中核化**（構造化採点・モデル固定・入力制限・ロールバック対応） |
| **保留・任意活用** | JS 多層防御サンドボックス | `public/sandbox.html`, `composables/useSecureJavaScriptExecution.ts` | MVP では必須外（将来 JS バグ再現用として流用余地あり） |
| **廃止・削除** | SQL 実行エンジン・SQL 問題/解説・SQL 画面 | `alasql`, `composables/useSqlDb.ts`, `data/sql*.json`, `data/sqlExplanation/*`, `pages/sql/*` | **撤去**（SQL ドメインからの完全離脱） |
| **廃止・削除** | アプリ内問題生成・脳トレ・雑学・単体プレイグラウンド | `server/api/generate-question.post.ts`, `server/api/ai-quiz.post.ts`, `data/randomQuestions.json`, `pages/quiz.vue`, `pages/playground.vue` | **撤去**（生成はアプリ外分離、コンセプト分散ノイズ排除） |

---

## 5. 商用化・セキュリティ必須修正リスト

課金解放・本番公開に向けて、既存コードベースから解消が必須となる項目一覧。

### セキュリティ・認証（最優先・Phase 0 で止血）
- **`server/api/login.post.ts` のテスト用バックドア削除**: `1@gmail.com` / `1234` で認証済みユーザーを自動作成・ログインさせるレガシー処理を即時削除する。
- **認証セキュリティの底上げ**: パスワード最低文字数の引き上げ（現行 4文字）、パスワードリセット機能、ログイン試行レート制限、DB セッション TTL 失効クリーンアップ、およびサーバーレス環境で揮発しない再送制限（現行はインメモリ `Map`）の整備。
- **認証ミドルウェアの最適化**: `middleware/auth.global.ts` でクライアント遷移ごとに `checkAuth()` を毎回呼ぶ負荷を整理する。

### インフラ・IaC・課金設定
- **`iac/__main__.py`（および `Pulumi.prod.yaml` / `.env.example`）の欠落環境変数補完**:
  - 不足している `STRIPE_PRICE_*_ID`（買い切り用 Price ID）, `RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL` を追加する（現状のままでは本番メール認証・Stripe Checkout が動作しない）。
- **Stripe 決済の堅牢化**:
  - `pages/subscription.vue` のテスト決済表記および `'price_basic'` ハードコード、`pages/index.vue` の「無制限のAI」誇大コピーを削除・刷新する。
  - Checkout / Portal のリダイレクト URL を `Origin` ヘッダ依存から `runtimeConfig.appUrl` 参照へ変更する。
  - Webhook 冪等性チェック（`processed_stripe_events`）をトランザクション化し、プラン判定の `'basic'`/`'free'` ハードコードを買い切りパック権限制御へ再設計する。

### 法務・SEO・計測
- **法務 4ページの設置（アプリ内課金解放前の必須要件）**:
  - 特定商取引法に基づく表記（個人住所公開対策含む） / 利用規約 / プライバシーポリシー / お問い合わせ窓口を設置し、`layouts/default.vue` のフッターからリンクする。
- **SEO・OGP・アクセス解析の導入**:
  - `nuxt.config.ts` のグローバル `<title>` / `description` / `lang="ja"` / OGP 設定、各ページの `useHead()` 設定。
  - `public/robots.txt`, `sitemap.xml`, `favicon.ico`, OGP 画像（SNS シェア用カード）の整備。
  - アクセス解析（GA4 / PostHog 等）による流入・完了率・購入クリックのファネル計測導入。
