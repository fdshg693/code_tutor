# 📝 弱点克服 & ブックマーク復習機能 (`DOCS/features/sql-review.md`)

本ドキュメントでは、CodeTutor の **「弱点克服（不正解・苦手問題の自動追跡）およびブックマーク復習機能」** について説明します。

---

## 📌 対象ページ・ルート

| 画面名 | URL パス | 概要 |
| :--- | :--- | :--- |
| **復習ダッシュボード & 特訓** | `/sql/review` | ブックマーク一覧、要復習（未克服）一覧、克服済み一覧、シャッフル集中特訓演習 |
| **問題一覧（ポータル）** | `/` | フィルタでの「⭐ ブックマークのみ」「⚠️ 苦手・要復習のみ」の絞り込み表示 |
| **問題演習画面** | `/sql/:id` | ヘッダーでのワンクリックブックマークトグル、不正解・正解時の自動弱点追跡 |
| **マイプロフィール** | `/profile` | ブックマーク数・要復習件数のサマリー、復習タブ一覧（クリア履歴 / ブックマーク / 要復習）、まとめて特訓起動導線 |

---

## 🚀 主要機能詳細

### 1. 弱点・不正解の自動追跡 & 克服サイクル

ユーザーが SQL 問題を解く過程でつまずいた箇所を自動的に記録し、克服まで導く反復学習サイクルを提供します。

```mermaid
graph LR
    A[SQL問題解答] -->|正解確認| B{正誤判定}
    B -->|❌ 不正解 / エラー| C[user_mistakes に記録<br>mistake_count +1, is_resolved: false]
    B -->|✅ 正解| D[進捗保存 &<br>is_resolved: true に更新]
    C --> E[復習画面 /sql/review で特訓]
    E --> A
```

- **自動記録**:
  - 演習画面で「正解を確認する」を実行し、結果が不一致（不正解）または構文エラーとなった場合に自動的に `user_mistakes` に記録（失敗回数カウントアップ、最新失敗日時）。
  - 問題カードやヘッダーに「⚠️ 要復習」バッジが表示されます。
- **自動克服判定**:
  - 不正解だった問題に再度取り組み正解すると、自動的に「克服済み（`is_resolved: true`）」にステータスが更新され、復習達成率が向上します。

---

### 2. ブックマーク機能 (お気に入り・ストック)

気になる問題や良問、後で解き直したい課題をワンクリックでストックできます。

- **どこからでもワンクリック登録**:
  - 問題カード（`QuestionCard.vue`）の右上「⭐」アイコン。
  - 問題詳細画面（`/sql/:id`）のヘッダーにある「⭐ ブックマーク」ボタン。
- **即時反映 & オフライン対応**:
  - ゲスト利用時はブラウザ Cookie に保存され、ログイン時にサーバー DB（`user_bookmarks`）へ自動同期されます。

---

### 3. 復習ダッシュボード & 集中特訓モード (`/sql/review`)

復習に特化した専用ダッシュボードと演習ワークスペースを提供します。

#### ① 統計サマリー
- **📌 ブックマーク総数**
- **⚠️ 要復習（未克服）問題数**
- **✅ 克服済み問題数**
- **🎯 弱点克服率（%）**

#### ② タブ切り替え表示
- **⚠️ 要復習・苦手問題タブ**: 現在未克服の問題カード一覧。
- **📌 ブックマークタブ**: 保存されたお気に入り問題一覧。
- **✅ 克服済みタブ**: 過去に間違えたが正解できた問題一覧。

#### ③ 集中特訓モード (Practice Workspace)
- **弱点克服シャッフル特訓 (`/sql/review?mode=mistakes`)**: 未克服の弱点問題の中からシャッフル出題し、`SqlWorkspace` 上で画面遷移なしで連続解答・自動採点できるモード。
- **ブックマーク集中特訓 (`/sql/review?mode=bookmarks`)**: ブックマークした問題のみを連続して解くモード。
- **クエリパラメータ即時起動**: `/profile` の「まとめて特訓する」ボタン等から `?mode=mistakes` / `?mode=bookmarks` 付きで遷移すると、対象モードの集中特訓を自動開始します。
- **特訓完走クリア演出**: 対象キューの全問をクリアすると完了バナーと今回のクリア問数を表示し、達成感を可視化します。

---

## 🔄 同期・API シーケンス

ゲスト利用時は Cookie（`user_bookmarks`, `user_mistakes`）に即時保存し、ログイン時にサーバー DB と双方向同期を行います。

```mermaid
sequenceDiagram
    participant U as ユーザー / UI
    participant C as Composable<br>(useUserBookmarks / useUserMistakes)
    participant Cookie as Browser Cookie
    participant API as Nitro API<br>(/api/user/bookmarks, /mistakes)
    participant DB as Database<br>(user_bookmarks, user_mistakes)

    Note over U,Cookie: ゲスト時（未ログイン）
    U->>C: ブックマーク操作 / 不正解・正解イベント
    C->>Cookie: ローカル状態へ即時永続化

    Note over U,DB: ログイン時・双方向同期
    U->>C: ログイン完了 (syncBookmarks / syncMistakes)
    C->>API: GET /api/user/bookmarks, /mistakes
    API->>DB: ユーザー別レコード取得
    DB-->>API: サーバー保存済みデータ
    API-->>C: JSON レスポンス
    C->>API: POST (未同期のローカル差分を送信)
    API->>DB: UPSERT / 克服ステータス更新
    C->>Cookie: 統合済み最新状態へ上書き同期
```

### API エンドポイント一覧

| メソッド | エンドポイント | 認証 | 概要 |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/user/bookmarks` | 必須 | ログインユーザーのブックマーク一覧を取得 |
| `POST` | `/api/user/bookmarks` | 必須 | ブックマークの追加・削除・トグル (`action: 'add' \| 'remove' \| 'toggle'`) |
| `GET` | `/api/user/mistakes` | 必須 | 弱点履歴一覧および統計情報 (`totalMistakes`, `unresolvedCount`, `resolvedCount`) を取得 |
| `POST` | `/api/user/mistakes` | 必須 | 不正解の記録 (`action: 'record'`) または克服更新 (`action: 'resolve'`) |
| `POST` | `/api/user/reset` | 必須 | 学習進捗・ブックマーク・弱点履歴を一括リセット |

---

## 💾 データモデル & バックエンド設計

### 1. `user_bookmarks` テーブル
| カラム | 型 | 説明 |
| :--- | :--- | :--- |
| `id` | INTEGER PK | 主キー |
| `user_id` | INTEGER | ユーザーID (FK) |
| `question_id` | INTEGER | 問題ID |
| `created_at` | TEXT | ブックマーク日時 |

### 2. `user_mistakes` テーブル
| カラム | 型 | 説明 |
| :--- | :--- | :--- |
| `id` | INTEGER PK | 主キー |
| `user_id` | INTEGER | ユーザーID (FK) |
| `question_id` | INTEGER | 問題ID |
| `mistake_count` | INTEGER | 不正解となった累計回数 |
| `last_failed_at` | TEXT | 最新の不正解日時 |
| `is_resolved` | BOOLEAN | 克服済みフラグ (0: 未克服, 1: 克服済み) |
| `resolved_at` | TEXT | 克服した日時 |
| `genre` | TEXT | ジャンル名 |
| `subgenre` | TEXT | サブジャンル名 |
| `level` | INTEGER | 難易度レベル |

---

## 🔗 関連ドキュメント・技術仕様

- [SQL問題学習機能 (`./sql-learning.md`)](./sql-learning.md)
- [ユーザー学習進捗管理 (`./user-profile-progress.md`)](./user-profile-progress.md)
- [データベース抽象化設計 (`../database/database-abstraction.md`)](../database/database-abstraction.md)
