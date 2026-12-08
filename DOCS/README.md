# 📚 プロジェクト技術ドキュメント (`DOCS/`)

本ディレクトリには、本アプリケーション（実践型コードレビュー演習プラットフォーム）の技術仕様、詳細設計、アーキテクチャ、および運用手順をまとめたドキュメントが格納されています。

> [!NOTE]
> **Phase 0 整理済み**: 旧 SQL 学習・脳トレクイズ・JS プレイグラウンド・アプリ内問題生成機能は撤去済みです（セキュア JS サンドボックス基盤および Stripe DB/Webhook 基盤は将来の転用資産として保持し、アプリ内課金は初期検証フェーズ中は `ENABLE_BILLING=false` で一時停止中）。ピボット方針は [`DOCS/pivot/README.md`](./pivot/README.md) を参照してください。

---

## 🎯 DOCS と `.agents/rules` の役割分担

| ディレクトリ | 主な対象 | 役割・特徴 | 粒度・メンテナンス方針 |
| :--- | :--- | :--- | :--- |
| **`.agents/rules/`** | AI / 開発者 | コード記述時・変更時の**必須規約・制約・禁止事項** | 20〜30行程度の箇条書きでコンパクトに保ち、トークン消費とオーバーヘッドを最小化する。 |
| **`DOCS/`** | 開発者 / AI | システムの**詳細設計・シーケンス図・SDK連携・セキュリティモデル・運用手順** | 実装の背景やデータフローを体系化。過度なコード行単位の詳細（メンテ負荷増）を避け、概念・インターフェース・設計意図に焦点を当てる。 |

---

## 📋 ディレクトリ構成 & ドキュメントマップ

```
DOCS/
├── README.md                              # 📚 ドキュメント目次・保守方針（本ファイル）
├── features/                              # 🌟 アプリケーション機能・画面仕様（何ができるか）
│   ├── README.md                          # 機能一覧・画面マップ・ユースケース概要
│   ├── sql-learning.md                    # [Phase 0 撤去済] 旧SQL問題学習仕様（参考アーカイブ）
│   ├── sql-explanation.md                 # [Phase 0 撤去済] 旧SQL構文リファレンス仕様（参考アーカイブ）
│   ├── ai-generation.md                   # [Phase 0 撤去済] 旧AI SQL問題ジェネレーター仕様（参考アーカイブ）
│   ├── js-playground.md                   # [Phase 0 撤去済] 旧JSプレイグラウンド仕様（サンドボックス基盤のみ保留）
│   ├── brain-training-games.md            # [Phase 0 撤去済] 旧ミニゲーム・脳トレ仕様（参考アーカイブ）
│   ├── user-profile-progress.md           # ユーザー認証・プロフィール・学習進捗管理 (/profile , /login , /register)
│   ├── subscription-billing.md            # 課金一時停止案内 & AI利用枠管理 (/subscription)
│   └── admin-dashboard.md                 # 管理者ダッシュボード・ユーザー管理 (/admin)
├── architecture/                          # 🏗️ システム全体の設計・コアエンジン
│   ├── overview.md                        # システム概要・技術スタック・全体データフロー
│   └── sql-learning-engine.md             # SQL学習エンジン（AlaSQL実行、採点、進捗管理）
├── auth-security/                         # 🔐 認証・認可・セキュリティ
│   ├── authentication.md                  # ユーザー認証・認可（Session Cookie, bcrypt, Guard）
│   ├── sandbox-execution.md               # セキュアJS実行環境（iframe + WebWorker, CSP）
│   └── subscription.md                    # Stripeサブスクリプション決済（現状仕様・課題）
├── database/                              # 💾 データベース・データ管理
│   ├── database-abstraction.md            # DB抽象化設計（Factory, Adapter, SQLite/Turso切替）
│   ├── turso-integration.md               # Turso SDK連携・Vercelサーバーレス運用
│   └── json-bundling-policy.md            # 静的JSONのビルド時バンドル方針 (import.meta.glob)
├── ai/                                    # 🤖 AI連携機能
│   └── openai-response-api.md             # OpenAI Response API設計・プロンプト防御・モック
├── routing/                               # 🧭 画面設計・ルーティング
│   └── pages-routing-guide.md             # Nuxt 3 ページ構成・ルーティング規約
├── pivot/                                 # 🔄 ピボット最終方針・概要プラン
│   ├── README.md                          # 最終決定、運営前提、市場根拠、収益モデル・ユニットエコノミクス
│   ├── product-and-architecture.md        # コア設計原則、データ構造、AI採点、既存資産仕分け、必須修正リスト
│   └── roadmap-and-validation.md          # Phase 0〜2 実行計画、3ヶ月判断ゲート、後続実装プラン構成
├── strategy/                              # 🎯 事業戦略・意思決定
│   └── monetization-and-pivot-review.md   # 現状診断・収益性評価・P1ドメイン転換ピボット意思決定レポート
└── testing/                               # 🧪 テスト戦略
    └── test-development-guide.md          # Vitest/Playwright テスト開発ガイド
```

---

## 📖 カテゴリ別ドキュメント一覧

### 🌟 1. アプリケーション機能・画面仕様
- **[機能仕様マップ (`features/README.md`)](./features/README.md)**
  - アプリケーション全体像、画面一覧マッピング表、主要ユースケース。
- **[ユーザー認証・プロフィール・学習進捗 (`features/user-profile-progress.md`)](./features/user-profile-progress.md)**
  - ユーザー登録/メール検証/ログイン、学習進捗サマリー、クリア履歴・ブックマーク・要復習管理、進捗リセット。
- **[課金一時停止案内 & AI利用枠管理 (`features/subscription-billing.md`)](./features/subscription-billing.md)**
  - 初期検証フェーズ中の課金一時停止（`ENABLE_BILLING=false`）、法務 4ページ整備前提、AI利用枠メーター。
- **[管理者ダッシュボード (`features/admin-dashboard.md`)](./features/admin-dashboard.md)**
  - ユーザー一覧照会・検索、新規ユーザー作成、ロール変更、削除。
- *（Phase 0 で撤去済みの旧機能ドキュメント: `sql-learning.md`, `sql-explanation.md`, `ai-generation.md`, `js-playground.md`, `brain-training-games.md` は設計履歴としてアーカイブ保管）*

### 🏗️ 2. アーキテクチャ・設計
- **[システム概要 (`architecture/overview.md`)](./architecture/overview.md)**
  - Nuxt 3、AlaSQL、Turso/SQLite、OpenAI を組み合わせたシステム全体の構造図とデータフロー。
- **[SQL学習エンジン設計 (`architecture/sql-learning-engine.md`)](./architecture/sql-learning-engine.md)**
  - ブラウザ完結型の AlaSQL 実行基盤、テーブル隔離モデル、動的クエリ置換、正誤判定アルゴリズム、およびマルチユーザー対応性・スケーラビリティ設計。

### 🔐 3. 認証・セキュリティ
- **[ユーザー認証・認可仕様 (`auth-security/authentication.md`)](./auth-security/authentication.md)**
  - Cookie セッション管理、bcrypt ハッシュ化、API ガード関数、管理画面の連携。
- **[セキュア JavaScript サンドボックス (`auth-security/sandbox-execution.md`)](./auth-security/sandbox-execution.md)**
  - iframe + WebWorker による強隔離、CSP、Permissions-Policy、危険 API の無効化と多層防御。
- **[Stripe 課金基盤仕様 (`auth-security/subscription.md`)](./auth-security/subscription.md)**
  - 初期検証フェーズ中の課金一時停止フラグ（`ENABLE_BILLING=false`）、Checkout/Portal の 503 遮断、Webhook 冪等性、Phase 3 買い切りパック転用前提。

### 💾 4. データベース・データ管理
- **[データベース抽象化設計 (`database/database-abstraction.md`)](./database/database-abstraction.md)**
  - `DatabaseAdapter` インターフェース、`DatabaseFactory`、環境に応じた SQLite / Turso 自動切替。
- **[Turso SDK (libSQL) 統合ガイド (`database/turso-integration.md`)](./database/turso-integration.md)**
  - `@libsql/client` の利用法、Vercel サーバーレス運用の注意点、パラメータ化クエリとトランザクション。
- **[静的 JSON バンドル方針 (`database/json-bundling-policy.md`)](./database/json-bundling-policy.md)**
  - `import.meta.glob` によるビルド時バンドル、サーバーレス環境でのディスク I/O 排除。

### 🤖 5. AI 連携
- **[OpenAI Response API ガイド (`ai/openai-response-api.md`)](./ai/openai-response-api.md)**
  - Response API の特徴と構造化出力、プロンプトインジェクション対策、開発時モック対応。

### 🧭 6. ルーティング・画面設計
- **[Nuxt 3 ページ・ルーティング規約 (`routing/pages-routing-guide.md`)](./routing/pages-routing-guide.md)**
  - ファイルベースルーティングの規約、動的ルート、アクセス権限ミドルウェア、画面一覧。

### 🔄 7. ピボット最終方針・概要プラン
- **[ピボット最終決定・全体方針 (`pivot/README.md`)](./pivot/README.md)**
  - AI時代のコードレビュー演習へのドメイン転換最終決定、運営前提、市場根拠、買い切りパック／Zenn本連携の収益モデル・ユニットエコノミクス。
- **[プロダクト設計・既存資産の仕分け・技術要件 (`pivot/product-and-architecture.md`)](./pivot/product-and-architecture.md)**
  - 問題生成のアプリ外分離、非単一JSONマルチファイル／Git差分構造、AI構造化採点とコスト安全ガード、既存資産の流用・廃止一覧、商用・セキュリティ必須修正要件。
- **[これからの流れ・検証ロードマップ・実装プラン構成 (`pivot/roadmap-and-validation.md`)](./pivot/roadmap-and-validation.md)**
  - Phase 0〜2（3〜6週間 MVP）の実行計画、3ヶ月後の定量 Go / Pivot / No-Go 判断ゲート、後続 3実装プランの切り出し順序。

### 🎯 8. 事業戦略・意思決定
- **[事業戦略・収益化／ピボット意思決定レポート (`strategy/monetization-and-pivot-review.md`)](./strategy/monetization-and-pivot-review.md)**
  - 現状資産・弱点の内部監査、市場・競合ベンチマーク、P1（AI時代のコードレビュー演習）へのドメイン転換ピボット決定根拠、非単一JSONマルチファイル差分設計方針、最小コスト検証ロードマップ。

### 🧪 9. テスト戦略
- **[テスト開発総合ガイド (`testing/test-development-guide.md`)](./testing/test-development-guide.md)**
  - Vitest によるユニット/コンポーネントテスト、Playwright による E2E テストの作成・実行手順。

---

## 🛠️ ドキュメント保守・運用ルール

1. **命名規則の統一**:
   - サブディレクトリおよびファイル名はすべて **英小文字のケバブケース (`kebab-case.md`)** を使用します。
2. **粒度の維持（過度な詳細の排除）**:
   - 変更頻度の高いコードスニペットの全文掲載は避け、インターフェースや設計方針・シーケンス図を中心に記述します。
3. **ルールとの同期**:
   - アーキテクチャや規約の変更を行った際は、対応する `.agents/rules/*.md` と `DOCS/` 内の該当ドキュメントを同時に更新します。