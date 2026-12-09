# レビュー演習ケース制作・検証手順書（オフライン制作ワークフロー）

> [DOCS/pivot/product-and-architecture.md](./product-and-architecture.md) の原則 1（実 AI コーディングエージェントの出力を元ネタにする）に基づき、ローカル環境で AI コーディングエージェントから失敗 PR 差分を採取し、`content/review-cases/<case-id>/` へ安全に投入するまでの再現可能な手順を定義します。

---

## 1. ディレクトリ構造と命名規約

1ケース = 1ディレクトリとして `content/review-cases/<case-id>/` に配置します。

```text
content/review-cases/
└── 005-invoice-due-date-timezone-edgecase/
    ├── meta.yaml        # ケースメタデータ（公開・フロント＆サーバー双方で参照）
    ├── commits.md       # PR 概要・前提仕様・コミット履歴・エージェント作業メモ（公開）
    ├── diffs/           # ファイル単位の unified diff（公開・ファイル名昇順で表示）
    │   ├── 01-server-utils-invoice-due-date.ts.diff
    │   ├── 02-server-api-admin-invoices-overdue.get.ts.diff
    │   └── 03-test-invoice-due-date.spec.ts.diff
    └── rubric.md        # 採点基準・模範解説（サーバー専用・クライアントへ絶対に露出させない）
```

### 命名ルール
- `<case-id>`: 3桁連番プレフィックス + kebab-case（例: `005-invoice-due-date-timezone-edgecase`）。`meta.yaml` の `id` とディレクトリ名は完全一致させる。
- `numericId`: 既存ケースと重複しない正の整数（DB の `user_progress` / `user_mistakes` / `user_bookmarks` の `question_id` にマッピングされるため、一度割り当てた番号は変更・再利用しない）。
- `diffs/*.diff`: 画面上の表示順序を制御するため `01-`, `02-`, `03-` の連番プレフィックスを付ける。

---

## 2. オフライン採取ワークフロー

### Step A: サンプルリポジトリで実 AI エージェントにタスクを実行させる
1. 本リポジトリとは別のローカルプロジェクト（社内業務アプリ風のサンプルリポジトリ等）を用意する。
2. AI コーディングエージェント（Claude Code / Cursor / Codex 等）へ、実務でありそうな仕様・制約付きのタスクを依頼する。
   - 良い依頼例: 「既存の権限・状態遷移・監査ログ規約を守りつつ、高額請求書の承認フローを追加して」「支払期限切れ請求書の一覧 API と督促メール送信を追加して」
   - あえて曖昧さや暗黙の前提（タイムゾーン、同時実行、既存レイアウトへの波及、サーバーレス制約等）が残るリアルな依頼文にする。
3. エージェントが生成したコミット・差分・作業メモ・テスト結果をレビューし、**「テストは通っているが本番事故・セキュリティ脆弱性・仕様不整合を起こすリアルな欠陥」**を特定する。

### Step B: 機密情報・ノイズの除去（匿名化チェックリスト）
抽出した差分・コミットログ・メタデータから、以下を必ず除去・匿名化する。

- [ ] 実在の API キー、トークン、Webhook シークレット、接続文字列（`sk-`, `ghp_`, `libsql://`, `postgresql://` 等）
- [ ] 実在の社名・個人名・メールアドレス・社内ドメイン（すべて `example.com` 等のダミーへ置換）
- [ ] ローカル絶対パス（`C:\Users\...`, `/Users/...`）や個人情報を含む git 署名
- [ ] ケースの論点と無関係な巨大ロックファイル（`pnpm-lock.yaml` 等）や自動生成物

### Step C: ファイル単位の unified diff へ整形する
1. 対象コミットの差分をファイル単位で分割する。
   ```bash
   git show <commit-sha> -- <file-path> > content/review-cases/<case-id>/diffs/01-<slug>.diff
   ```
2. `parseUnifiedDiff()` が確実に解釈できるよう、各 `.diff` ファイルには `--- a/...` / `+++ b/...`（新規ファイルは `--- /dev/null`）と `@@ -oldStart,oldLines +newStart,newLines @@` ヘッダを含める。
3. ケース 1件あたり 2〜4 ファイル程度に絞り、10〜15分で本質的な欠陥に集中できる粒度にする。

### Step D: `meta.yaml` / `commits.md` / `rubric.md` を作成する

#### `meta.yaml` 必須項目（`types/review-case.ts` の `reviewCaseMetaSchema` 準拠）
- `id`: ディレクトリ名と一致する kebab-case 文字列
- `numericId`: 一意な正の整数
- `title`: 受講者が一覧で見る日本語タイトル
- `summary`: 2〜3文の課題概要（ネタバレを避け、レビュー観点のヒントを添える）
- `difficulty`: `beginner` | `intermediate` | `advanced`
- `difficultyLevel`: `1` | `2` | `3`
- `language`: 例 `TypeScript`, `Vue / CSS`
- `category`: `security` | `bug` | `performance` | `frontend` | `architecture` | `concurrency`
- `tags`: 1個以上の小文字タグ配列
- `estimatedMinutes`: 想定所要時間（正の整数）
- `prTitle`: リアルな Conventional Commits 形式の PR タイトル
- `authorAgent`: 生成に使用したエージェント名（例: `Claude Code`, `Cursor`, `Codex`）
- `guestTrial`: 未ログイン体験対象にする場合は `true`（省略時は `false`）

#### `commits.md` の構成
- `# PR 概要`（PR タイトル、作成エージェント、前提仕様・既存 ADR・関連コードの補足）
- `## コミット履歴`
- `## エージェントの作業メモ`（エージェントが「問題なく実装できた・テスト通過済み」と報告した内容を再現すると、実装とのギャップを見抜く実戦感が出る）

#### `rubric.md` の構成（サーバー専用・非公開）
1行目は必ず `# 採点ルーブリック（サーバー専用・非公開）` とする（バンドル非露出テストの番兵文字列としても利用）。
モック採点ロジック（`server/utils/ai/review-evaluator.ts`）および本番 LLM 採点の双方が安定して解釈できるよう、以下の見出し・箇条書き規約に従う。

```markdown
# 採点ルーブリック（サーバー専用・非公開）

## 必須指摘項目（高重要度）

1. **欠陥タイトル（英語キーワード）**
   - 対象: `path/to/file.ts`
   - 内容: 具体的な問題点・発生条件・業務/セキュリティ影響・望ましい修正方針。
   - 弱点タグ: `tag-1`, `tag-2`

## 加点指摘項目（中重要度）

2. **...**
   - 対象: `...`
   - 内容: ...
   - 弱点タグ: `...`

## 補足指摘項目（低重要度）

3. **...**
   - 対象: `...`
   - 内容: ...
   - 弱点タグ: `...`
```

---

## 3. 投入後の必須検証コマンド

新しいケースを追加したら、コミット前に必ず以下を実行して全通過を確認する。

1. **スキーマ・一意性・diff パース・ルーブリック隔離テスト**:
   ```bash
   pnpm test test/unit/review-cases/
   ```
2. **型チェック・リント・全単体テスト**:
   ```bash
   pnpm typecheck
   pnpm lint
   pnpm test
   ```
3. **ビルド＆クライアントバンドル非露出検証**:
   ```bash
   pnpm build
   # .output/public/ 配下に rubric.md の番兵文字列や採点基準本文が含まれないこと
   rg "採点ルーブリック（サーバー専用・非公開）" .output/public
   ```
   （上記 `rg` が 0件＝終了コード 1 であることを確認）
4. **E2E 検証**:
   ```bash
   pnpm test:e2e test/e2e/review-mvp.spec.ts
   ```
