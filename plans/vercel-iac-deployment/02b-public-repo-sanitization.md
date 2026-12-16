---
type: Plan Step
status: implementing-done
---

# Step 2b: 【エージェント主導】センシティブ情報・Git 履歴のクリーン化と GitHub リポジトリの Public 公開

> [00-overview.md](00-overview.md) の追加ステップ（Step 3 実行中に Private リポジトリでの Vercel GitHub App 連携が解消できなかったため差し込み）。

## やること

GitHub リポジトリ（`fdshg693/code_tutor`）を安全に Public 化するため、現行ツリーおよび Git 全履歴に含まれるセンシティブファイル（検証用 Cookie 群、ローカル管理者パスワードリセット用スクリプト、ゴミファイル、およびローカルパスフレーズ暗号化済みシークレットを含む `iac/Pulumi.dev.yaml`）を完全に除去し、`.gitignore` とテンプレート整備を行ったうえで、クリーンな履歴をリモートへ反映し GitHub リポジトリを Public に変更する。

## 読むべきファイル・実行推奨Grep

**機密・不要ファイルの漏れを防止するため（優先度: 高）**

- 読む: `.gitignore`, `iac/.gitignore` — Cookie ファイルや `Pulumi.*.yaml` の除外ルール確認
- 読む: `iac/Pulumi.dev.yaml`, `iac/Pulumi.prod.yaml` — ローカル実設定を退避しつつテンプレート（`*.example`）へ切り出す内容確認
- 実行: `git grep` / `git log --all --name-only` — API キー・トークン・秘密鍵・Cookie・DB ファイル・個人パスが現行ツリーおよび全履歴に残っていないことの検証

## 触るファイル

### 新規

- `iac/Pulumi.dev.yaml.example` — Git 管理する `dev` スタック用設定テンプレート（暗号化シークレットを含まない）
- `iac/Pulumi.prod.yaml.example` — Git 管理する `prod` スタック用設定テンプレート

### 変更

- `.gitignore` — `*cookies*.txt` の除外ルールを追加
- `iac/.gitignore` — `Pulumi.*.yaml`（`!Pulumi.*.yaml.example`）を除外し、ローカル暗号化設定が二度と Git に乗らないようにする
- `.agents/rules/iac-vercel.md` — `uv venv --seed` 必須の注記および Public リポジトリ運用時の `Pulumi.*.yaml` ローカル管理方針を追記
- `iac/README.md` — `uv venv --seed` および `Pulumi.*.yaml.example` からのコピー手順を追記

### 削除（現行ツリーおよび Git 全履歴から完全除去）

- `admin_cookies.txt`, `cookies.txt`, `test_admin_cookies.txt`, `test_cookies.txt`, `test_user_cookies.txt`
- `reset-admin-password.cjs`
- `3.x.x`
- `iac/Pulumi.dev.yaml`（Git 追跡・履歴からのみ除去し、ローカル作業用ファイルは退避→復元して Step 3 でそのまま利用継続する）

## 決定事項・注意点／落とし穴

| 決定・注意点 | 理由 |
| --- | --- |
| 現行コミットからの `git rm` だけでなく、Git 全履歴から対象ファイルを除去したうえで `git push --force` する | 過去コミット（`INIT` の Cookie 群や `ecff35d` の `iac/Pulumi.dev.yaml` 暗号文）にデータが残ったまま Public 化すると、GitHub 上で誰でも過去履歴を閲覧・オフライン解析できてしまうため |
| `iac/Pulumi.dev.yaml` はローカルに事前バックアップを取り、履歴書き換え後にローカルへ復元する | Step 2 で投入済みの Pulumi シークレット設定を消さず、そのまま Step 3 の `pulumi up` を再開できるようにするため |
| 履歴書き換え後、`git log --all --name-only` とパターン検索でセンシティブ情報がゼロであることを検証してから `gh repo edit --visibility public` を実行する | Public 化は一度行うと外部クローラやフォークに拾われる可能性があるため、公開前の検証を必須ゲートとする |
| `plans/vercel-iac-deployment/snapshot/` は編集しない | `plans/AGENTS.md` の不変条件により初版スナップショットは凍結維持するため |

## ルール更新ポイント

- `.agents/rules/iac-vercel.md`（本ステップで追記）:
  - `uv venv --seed iac/venv` を使用する旨（Pulumi が `python -m pip list` を実行するため）
  - Public リポジトリ運用時はローカルパスフレーズ暗号化を含む `iac/Pulumi.*.yaml` を `.gitignore` 対象とし、`*.example` テンプレートのみを Git 管理する旨

## 進め方

- **実行主体**: エージェント単独で完結させる（履歴クリーン化・検証・force push・`gh repo edit --visibility public` まで一貫実行）。
- **TODO化**: (1) プラン追記、(2) `.gitignore` / テンプレート / ルール整備、(3) ローカル `iac/Pulumi.dev.yaml` 退避 → Git 全履歴クリーン化 → ローカル復元、(4) 最終スキャン・force push・Public 化、(5) Step 2b 完了記録と Step 3 再開案内。
