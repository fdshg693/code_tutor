# 🌟 アプリケーション機能・画面仕様マップ (`DOCS/features/`)

本ディレクトリでは、**「CodeTutor（SQL / プログラミング学習プラットフォーム）」** において、ユーザーおよび管理者が利用できる**全機能・提供価値・各画面（ページ）の仕様**を責務・ユースケースごとに分類して説明します。

---

## 🎯 CodeTutor の提供価値と全体像

CodeTutor は、ブラウザ上ですぐに手を動かして実践的なデータベーススキル（SQL）とプログラミング思考を習得できる対話型学習プラットフォームです。

- **サーバーレスな即時実行**: クライアントサイド SQL エンジン（AlaSQL）により、環境構築なしでクエリの実行と自動採点を即座に体験可能。
- **AI によるパーソナライズ指導**: つまずいた時のリアルタイムヒント提示、クエリ添削、オリジナル問題の自動生成を OpenAI が支援。
- **安全なコード実験場**: セキュアサンドボックスによる JavaScript プレイグラウンドを内包。
- **学習を継続させる仕組み**: 進捗追跡、ジャンル別達成率、息抜きの脳トレゲーム・クイズを提供。

---

## 🧭 画面・機能一覧マッピング表

| ドキュメント | 関連URL / ルート | 主な機能・できること | 認証要否 |
| :--- | :--- | :--- | :--- |
| **[SQL問題学習・実行・自動採点](./sql-learning.md)** | `/`<br>`/sql/:id`<br>`/sql/random`<br>`/sql/allTables` | ・問題一覧の閲覧・検索・難易度/完了/ブックマーク/要復習フィルタ<br>・ブラウザ内 SQL 即時実行 & 自動正誤判定<br>・実行問題 & 分析問題（パフォーマンス/デッドロック）<br>・AI ヒント & クエリ添削<br>・ランダム演習モード<br>・演習用 DB スキーマ・サンプルデータ確認 | 不要<br>*(進捗保存はログイン推奨)* |
| **[弱点克服 & ブックマーク復習](./sql-review.md)** | `/sql/review` | ・ブックマーク問題一覧 & ワンクリック保存<br>・不正解問題・弱点の自動追跡 & 克服判定<br>・弱点克服シャッフル演習 & ブックマーク集中特訓 | 不要<br>*(同期はログイン推奨)* |
| **[SQL構文リファレンス解説](./sql-explanation.md)** | `/sql/explanation`<br>`/sql/explanation/:sqlKeyword` | ・構文・キーワード別リファレンス一覧<br>・実例クエリの解説 & シンタックスハイライト<br>・解説画面内でのサンプル SQL 即時実行・結果表示 | 不要 |
| **[AI SQL問題ジェネレーター](./ai-generation.md)** | `/sql/generator` | ・難易度/ジャンル/テーマ指定による AI 問題自動生成<br>・生成された問題のその場での実行・解答（練習モード） | 不要 |
| **[セキュアJSプレイグラウンド](./js-playground.md)** | `/playground` | ・ブラウザ上での JavaScript コード記述・実行<br>・`console.log()` リアルタイム表示<br>・多層防御サンドボックスによる安全な実験 | 不要 |
| **[ミニゲーム & 脳トレラウンジ](./brain-training-games.md)** | `/quiz` | ・💡 4択トリビアクイズ（連勝数・正解率統計）<br>・⚡ スピード暗算トレーニング<br>・✊ じゃんけん勝負（CPU対戦）<br>・🤖 AI クイズ（テーマ自動生成） | 不要 |
| **[ユーザー認証・学習進捗管理](./user-profile-progress.md)** | `/profile`<br>`/login`<br>`/register` | ・ユーザー新規登録 & ログイン<br>・総合達成率・クリア数・ブックマーク/要復習サマリー<br>・ジャンル別・難易度別進捗グラフ<br>・復習・ブックマーク管理タブ（クリア履歴 / ブックマーク / 要復習） & 特訓導線<br>・学習進捗・ブックマーク・弱点の一括リセット | **必要**<br>(`/profile`) |
| **[サブスクリプション & AI利用枠](./subscription-billing.md)** | `/subscription` | ・Free プラン / Basic プランの比較と契約<br>・当月の AI 利用量・残枠・リセット日メーター<br>・Stripe Checkout 連携決済<br>・Stripe カスタマーポータル連携（支払い方法変更・解約） | ログイン推奨 |
| **[管理者ダッシュボード](./admin-dashboard.md)** | `/admin` | ・システム全体のユーザー数・管理者数統計<br>・ユーザー一覧の検索・照会<br>・新規ユーザー作成（管理者フラグ設定可）<br>・ユーザー情報編集・権限変更・アカウント削除 | **管理者必須** |

---

## 📚 責務別機能ドキュメント一覧

1. **[1. SQL問題学習・実行・自動採点 (`sql-learning.md`)](./sql-learning.md)**
   - トップポータル、問題エディタ、AlaSQL実行、自動採点ロジック、AIアシスタント連携、ランダム出題、テーブル一覧
2. **[2. 弱点克服 & ブックマーク復習 (`sql-review.md`)](./sql-review.md)**
   - 不正解・弱点自動追跡、ブックマーク保存、復習ダッシュボード、集中特訓演習
3. **[3. SQL構文リファレンス解説 (`sql-explanation.md`)](./sql-explanation.md)**
   - キーワード別リファレンス、構文説明、実行可能なサンプルクエリ
4. **[4. AI SQL問題ジェネレーター (`ai-generation.md`)](./ai-generation.md)**
   - AI による問題動的生成、即時演習
5. **[5. セキュア JavaScript プレイグラウンド (`js-playground.md`)](./js-playground.md)**
   - iframe + WebWorker 隔離環境での JS 実行・ログ出力
6. **[6. ミニゲーム & 脳トレラウンジ (`brain-training-games.md`)](./brain-training-games.md)**
   - トリビアクイズ、スピード暗算、じゃんけん、AIクイズ
7. **[7. ユーザー認証・プロフィール・学習進捗管理 (`user-profile-progress.md`)](./user-profile-progress.md)**
   - 認証フロー、進捗グラフ、復習・ブックマーク管理タブ（クリア履歴 / ブックマーク / 要復習）、進捗リセット
8. **[8. サブスクリプション & AI利用枠管理 (`subscription-billing.md`)](./subscription-billing.md)**
   - プラン体系、AIクォータ管理、Stripe Checkout & ポータル
9. **[9. 管理者ダッシュボード (`admin-dashboard.md`)](./admin-dashboard.md)**
   - ユーザー管理、ロール変更、アカウントCRUD

---

## 🔗 技術設計・ルールとの関連

- システム全体の設計・データフロー: [システム概要 (`../architecture/overview.md`)](../architecture/overview.md)
- AlaSQL 実行基盤の詳細: [SQL学習エンジン設計 (`../architecture/sql-learning-engine.md`)](../architecture/sql-learning-engine.md)
- セキュリティ・サンドボックス: [セキュア JS サンドボックス (`../auth-security/sandbox-execution.md`)](../auth-security/sandbox-execution.md)
- 認証・認可の仕組み: [ユーザー認証・認可仕様 (`../auth-security/authentication.md`)](../auth-security/authentication.md)
