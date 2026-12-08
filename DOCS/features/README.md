# 🌟 アプリケーション機能・画面仕様マップ (`DOCS/features/`)

本ディレクトリでは、**「CodeTutor（実践型コードレビュー演習プラットフォーム）」** において、ユーザーおよび管理者が利用できる機能・画面仕様を責務ごとに分類して説明します。

> [!NOTE]
> **Phase 0（ピボット前止血・土台整理）反映済み**: 旧 SQL 学習（`/sql/*`）・脳トレクイズ（`/quiz`）・JS プレイグラウンド（`/playground`）・アプリ内問題生成（`/api/generate-question`, `/api/ai-quiz`）は撤去済みです。Phase 1 で実践型コードレビュー演習 MVP を構築します。

---

## 🧭 現在の画面・機能一覧マッピング表

| ドキュメント | 関連URL / ルート | 主な機能・できること | 認証要否 |
| :--- | :--- | :--- | :--- |
| **トップページ** | `/` | ・実践型コードレビュー演習（Phase 1）公開準備案内<br>・ログイン状態カードおよびプロフィール／認証導線 | 不要 |
| **[ユーザー認証・学習進捗管理](./user-profile-progress.md)** | `/profile`<br>`/login`<br>`/register`<br>`/verify-email` | ・ユーザー新規登録・メール検証・ログイン<br>・進捗サマリー（クリア数・ブックマーク・要復習）<br>・学習履歴タブ表示・進捗リセット | **必要**<br>(`/profile`) |
| **[課金一時停止案内 & AI利用枠](./subscription-billing.md)** | `/subscription` | ・初期検証フェーズ中の課金一時停止案内と法務 4ページ整備前提の明示<br>・ログイン中ユーザーの当月 AI 利用量・残枠・リセット日メーター<br>*(課金機能は `ENABLE_BILLING=false` で遮断中)* | ログイン推奨 |
| **[管理者ダッシュボード](./admin-dashboard.md)** | `/admin` | ・システム全体のユーザー数・管理者数統計<br>・ユーザー一覧の検索・照会<br>・新規ユーザー作成・権限変更・アカウント削除 | **管理者必須** |

---

## 📦 Phase 0 で撤去済みの旧機能ドキュメント（アーカイブ）

以下のドキュメントは旧 SQL / 脳トレ / プレイグラウンド構成時の設計履歴として保管しています（該当ルート・API は撤去済み）：

- `sql-learning.md`, `sql-review.md`, `sql-explanation.md`, `ai-generation.md`, `js-playground.md`（サンドボックス基盤のみ保留）, `brain-training-games.md`

---

## 🔗 技術設計・ルールとの関連

- ピボット方針・ロードマップ: [DOCS/pivot/README.md](../pivot/README.md)
- システム全体の設計・データフロー: [システム概要 (`../architecture/overview.md`)](../architecture/overview.md)
- セキュリティ・サンドボックス（保留資産）: [セキュア JS サンドボックス (`../auth-security/sandbox-execution.md`)](../auth-security/sandbox-execution.md)
- 認証・認可の仕組み: [ユーザー認証・認可仕様 (`../auth-security/authentication.md`)](../auth-security/authentication.md)
