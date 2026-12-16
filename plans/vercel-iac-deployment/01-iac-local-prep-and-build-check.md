---
type: Plan Step
status: implementing-done
---

# Step 1: 【エージェント主導】ローカル IaC 環境構築・設定テンプレート整備・DB 遅延ロード修正・ビルド事前検証

> [00-overview.md](00-overview.md) の Step 1。ユーザーによる外部サービス準備（Step 2）を待たずに先行実行できる。

## やること

`iac/` の Python 仮想環境（`iac/venv`）を `uv` で構築して依存パッケージをインストールし、`Pulumi.dev.yaml` / `Pulumi.prod.yaml` の空シークレット定義と `iac/README.md` のドキュメント差分を修正する。あわせて Vercel サーバーレス起動クラッシュを防ぐため `DATABASE_TYPE=turso` 時に `sqlite-adapter`（`better-sqlite3`）がロードされないよう修正し、`pnpm typecheck`・既存テスト・`NITRO_PRESET=vercel` 付き `pnpm build` が通ることを事前確認してコミット準備を整える。

## 読むべきファイル・実行推奨Grep

**Vercel サーバーレス起動時の DB ネイティブ依存リスクを確認するため（優先度: 高）**

- 読む: `server/utils/db/database-factory.ts` — トップレベルでの `sqlite-adapter` import と `database` インスタンス生成タイミングの確認
- 読む: `server/utils/db/sqlite-adapter.ts` — モジュール末尾の `export const sqliteAdapter = new SQLiteAdapter()` 即時実行と参照箇所の確認
- Grep: `sqliteAdapter|sqlite-adapter` — `sqliteAdapter` を直接 import しているテストやサーバーコードの有無を確認

**IaC 構成と設定テンプレートを確認するため（優先度: 高）**

- 読む: `iac/Pulumi.yaml` — プロジェクト名と `virtualenv: venv` 指定の確認
- 読む: `iac/requirements.txt` — `pulumi` / `pulumiverse-vercel` のバージョン制約確認
- 読む: `iac/__main__.py` — 実際に定義されている全環境変数キーとデフォルト値の正本確認
- 読む: `iac/Pulumi.dev.yaml`, `iac/Pulumi.prod.yaml` — 空の `secure: ""` 定義とコメント項目の確認
- 読む: `iac/README.md` — 不足している環境変数手順と仮想環境作成手順の確認

**規約・ビルド構成を確認するため（優先度: 中）**

- 読む: `.agents/rules/iac-vercel.md` — IaC 運用規約と管理対象環境変数リストの確認
- 読む: `.agents/rules/database.md` — DB アダプタ設計規約の確認
- 読む: `package.json` — `build` / `typecheck` / `test` スクリプトおよび `packageManager`（`pnpm@11.15.0`）の確認
- 読む: `iac/.gitignore` — `venv/` やローカルステートファイルが確実に除外されているか確認

## 触るファイル

### 新規

- （Git 追跡ファイルの新規作成はなし。Git 管理外として `iac/venv/` を作成）

### 変更

- `server/utils/db/database-factory.ts` — `DATABASE_TYPE=turso` 時に `sqlite-adapter` をロードしない遅延ロード／条件分岐へ変更（既存 `database` エクスポート互換は維持）
- `server/utils/db/sqlite-adapter.ts` — モジュールロード時の `new SQLiteAdapter()` 即時実行をやめ、ファクトリ経由で必要時のみ初期化する形へ変更
- `iac/Pulumi.dev.yaml` — 空の `vercel:apiToken: secure: ""` をコメント案内へ変更し、`posthog_key` / `posthog_host` / `zenn_book_url` / `waitlist_url` のコメント例を追記
- `iac/Pulumi.prod.yaml` — 同上
- `iac/README.md` — `uv venv` + `uv pip install -r requirements.txt` 手順、Windows PowerShell 用のコマンド例、Phase 2 追加環境変数（PostHog / Zenn / Waitlist）、初回デプロイ後の `APP_URL` 確定・再デプロイ手順、および `pnpm create:admin`（Turso 向け）手順を追記
- `.agents/rules/iac-vercel.md` — `iac/venv` の `uv` 構築、環境変数変更時の再デプロイ必須要件、およびサーバーレス環境で `better-sqlite3` をロードしない DB 初期化規約を追記

## 決定事項・注意点／落とし穴

| 決定・注意点 | 理由 |
| --- | --- |
| `DATABASE_TYPE=turso` 時は `sqlite-adapter` / `better-sqlite3` をロードしないよう修正し、既存の単体・統合テスト（`pnpm test`）がすべて通ることを確認する | 現行のトップレベル `import { sqliteAdapter }` + `new SQLiteAdapter()` のままだと、Vercel コールドスタート時に不要なネイティブバイナリ読み込みと `/tmp/users.db` 作成が走り、全 API が起動クラッシュするリスクがあるため |
| `iac/venv` は `uv venv iac/venv` と `uv pip install --python iac/venv/Scripts/python.exe -r iac/requirements.txt` で構築する | `ALWAYS.md` の Python は `uv` 必須というルールと、`Pulumi.yaml` の `virtualenv: venv` 指定を両立させるため |
| `Pulumi.dev.yaml` / `Pulumi.prod.yaml` から空の `vercel:apiToken: secure: ""` を取り除く | 空文字の暗号化ブロックを残すと `pulumi stack init` / `pulumi preview` 時に復号エラーとなるため |
| ビルド事前確認は通常の `pnpm build` だけでなく、`NITRO_PRESET=vercel` を指定した Vercel 向けビルド（PowerShell: `$env:NITRO_PRESET="vercel"; pnpm build`）で `.vercel/output` 生成まで確認する | 通常の `pnpm build` は `node-server` プリセットになるため、Vercel 固有のバンドルエラーを事前に検出するには `NITRO_PRESET=vercel` が必要なため |
| Step 1 の変更（DB 修正・`Pulumi.*.yaml`・`iac/README.md`・ルール更新）は Step 2 の GitHub push 前にコミットしておく | Step 1 の修正が `main` にコミットされていないと、Vercel 側の初回ビルドに反映されないため |

## ルール更新ポイント

- `.agents/rules/iac-vercel.md`（追記）: (1) 仮想環境は `uv` で `iac/venv` を構築すること、(2) `nuxt.config.ts` のビルド時評価により環境変数（特に `APP_URL` や `runtimeConfig` 参照値）変更時は原則再デプロイが必要であること、(3) Vercel 実行時に `better-sqlite3` がロードされないよう `DATABASE_TYPE=turso` で SQLite アダプタを即時初期化しないこと、を追記する。

## 進め方

- **実行主体**: メインエージェントが単独で実施する。
- **TODO化**: (1) `database-factory.ts` / `sqlite-adapter.ts` の遅延ロード修正と `pnpm test` 通過確認、(2) `iac/venv` 作成・依存インストールと `python -c "import pulumi, pulumiverse_vercel"` 確認、(3) `Pulumi.dev.yaml` / `Pulumi.prod.yaml` / `iac/README.md` / `.agents/rules/iac-vercel.md` の更新、(4) `pnpm typecheck` および `NITRO_PRESET=vercel` での `pnpm build` 通過確認とコミット準備、の 4項目で進める。

## 計画との差分

- `test/integration/` の既存テスト 2件が `sqliteAdapter` を直接 import していたため、`sqlite-adapter.ts` にはモジュールロード時に即時初期化しない遅延初期化プロキシとして `sqliteAdapter` エクスポート互換を維持した（`database-factory.ts` からは動的 `import('./sqlite-adapter')` のみ参照）。
- `pnpm typecheck` では今回の変更と無関係な既存ファイル（`components/ProgressChart.vue`・`composables/useUserMistakes.ts`・`nuxt.config.ts`・既存テスト等）および `sqlite-adapter.ts` 2行目の既存型エラーが残存しているが、今回変更した `database-factory.ts` の新規エラーはなく、`pnpm test --run`（39ファイル / 280テスト）および `NITRO_PRESET=vercel` での `pnpm build`（`.vercel/output` 生成）は正常に完了した。
