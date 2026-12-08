---
type: Plan Step
status: implementing-done
---

# Step 3: AI モデル ID 正規化・入力長制限・検証＆API 成功後のアトミックなクォータ消費

## やること

- AI モデルを `'gpt-6-luna'` に全箇所で完全統一し、旧 `'gpt-5.6-luna'` や他モデル（`gpt-4o-mini`, `gpt-4o` 等）の参照・フォールバックを一切排除する。
- サーバー側に入力文字数上限バリデーションを導入し、長文入力による原価超過を防ぐ。
- AI 利用枠（クォータ）の消費を「入力バリデーション通過 → 上限の事前確認（非消費） → OpenAI API 正常完了（実 API 成功） → DB での条件付き単一 `UPDATE` によるアトミック消費」へ改修し、失敗・モック時の誤消費と同時実行レースコンディションを解消する。

## 読むべきファイル・実行推奨Grep

**現行 AI クライアントとモデル参照を把握するため（優先度: 高）**

- 読む: `server/utils/ai/client.ts`, `nuxt.config.ts` — モデル解決順序、Response API 呼び出しと Chat Completions フォールバック構造、モック応答判定を確認
- Grep: `gpt-5\.6-luna|gpt-4o` — 設定・テスト・IaC・ドキュメントに残る旧モデル・他モデル ID を全件抽出

**現行クォータ消費と DB アダプター構造を把握するため（優先度: 高）**

- 読む: `server/utils/ai/quota.ts`, `server/api/openai.post.ts` — 現行の「バリデーション前・API 呼び出し前消費」と非アトミック更新の実態を確認
- 読む: `server/utils/db/interfaces.ts`, `server/utils/db/base-adapter.ts` — `updateUser` の実装と、`BaseDatabaseAdapter` の `execute` / `queryOne` を使った条件付き単一 `UPDATE` 追加の設計を確認
- 読む: `server/utils/db/sqlite-adapter.ts`, `server/utils/db/turso-adapter.ts` — SQLite / LibSQL 両方での `rowsAffected` 挙動とプレースホルダ互換性を確認

**既存テストの検証観点を把握するため（優先度: 中）**

- 読む: `test/unit/server/ai-client.test.ts`, `test/unit/server/ai-quota.test.ts`, `test/unit/server/api/openai-api.test.ts`, `test/integration/openai-api-integration.test.ts`, `test/unit/server/services-and-guards.test.ts` — 既存モック構造（`IDatabaseAdapter` モック含む）と更新・追加すべきテストケースを確認

## 触るファイル

### 新規

- `server/utils/ai/validation.ts` — AI エンドポイント共通の入力文字数上限定数（例: ユーザー入力最大 2,000文字、コード/コンテキスト補助フィールド上限）および入力長バリデーション関数（超過時は `400 Bad Request` の `createError` を生成）

### 変更

- `nuxt.config.ts` — `runtimeConfig.openaiModel` のデフォルト値を `'gpt-6-luna'` に変更
- `server/utils/ai/types.ts` — `AIResponse`（および必要に応じて内部呼び出し結果型）に `usedMock?: boolean` 等の実 API 実行有無メタ情報を追加
- `server/utils/ai/client.ts` — モデルを `'gpt-6-luna'` に統一（他モデルへのフォールバックを一切使わない）。実 API 呼び出しが行われたか／モック応答だったかを呼び出し元へ返せる形（`usedMock` 伝播または専用ヘルパー）に整理し、Response API 優先方針を維持
- `server/utils/ai/services.ts` — `client.ts` からの `usedMock` 情報を `AIResponse` に載せて `server/api/openai.post.ts` へ伝播し、実 API 失敗時は `error` を返してモックへのサイレント握りつぶしを防止
- `server/utils/db/interfaces.ts` — `IUserRepository` にアトミックなクォータ消費メソッド（例: `consumeAiQuotaAtomically`）を追加
- `server/utils/db/base-adapter.ts` — 条件付き単一 `UPDATE`（リセット時刻経過時のカウント初期化と上限未満チェックを 1 SQL で実行し `rowsAffected` で成否判定）を実装
- `server/utils/ai/quota.ts` — 事前上限チェック専用関数（例: `assertAiQuotaAvailable`、消費せず 429 判定のみ）と、API 成功後に DB アトミック更新を行う関数（例: `consumeAiQuotaAfterSuccess`）へ分離。429 エラーメッセージ内の旧サブスク文言（`Basicプラン（¥300/月）` 等）も Phase 0 方針に整合させる
- `server/api/openai.post.ts` — 処理順を「①認証 → ②入力文字数バリデーション → ③クォータ上限事前チェック → ④AI サービス実行 → ⑤実 API 正常完了時のみ（`!result.error && !result.usedMock`）アトミック消費」に変更（バリデーションエラー・API エラー・モック応答時は消費しない）
- `iac/__main__.py`, `iac/Pulumi.prod.yaml`, `iac/Pulumi.dev.yaml`, `iac/README.md`, `.env.example`, `README.md` — 残存する旧モデル・他モデル表記を `gpt-6-luna` へ統一（Step 1 で未更新の箇所を漏れなく反映）
- `test/unit/server/ai-client.test.ts`, `test/unit/server/ai-quota.test.ts`, `test/unit/server/api/openai-api.test.ts`, `test/integration/openai-api-integration.test.ts`, `test/unit/server/services-and-guards.test.ts` — モデル `gpt-6-luna` 固定検証、入力文字数超過時の 400 かつ非消費、API 失敗・モック時の非消費、同時上限超過時のアトミック拒否テストを追加・更新し、`services-and-guards.test.ts` の `IDatabaseAdapter` モックへ新メソッドを反映

## 決定事項・注意点／落とし穴

| 決定 | 理由 |
| --- | --- |
| モデルは `gpt-6-luna` に完全固定し、他のモデルは一切使用しない（フォールバックモデルも持たない） | ユーザー方針として利用モデルを `gpt-6-luna` 1本に統一するため（Step 1 実行中に初版の `gpt-4o-mini` 方針から変更） |
| ユーザー入力文字数上限は Phase 1 のレビューコメント（最大 2,000文字）を見据えたサーバー側定数として `server/utils/ai/validation.ts` に切り出す | Phase 1 で追加する構造化採点 API でも同じガードを再利用でき、入力バリデーションの抜け漏れを防げるため |
| モック応答時（`OPENAI_API_KEY` 未設定時）はクォータを消費しない | `product-and-architecture.md` の「API 正常完了後に消費（失敗・モック時は消費しない）」要件に厳密準拠し、ローカル開発での誤消費も防ぐため |
| DB のアトミック消費は `BaseDatabaseAdapter` の単一 SQL `UPDATE ... WHERE id = ? AND (...) < ?` で実装する | SQLite (`better-sqlite3`) と Turso (`@libsql/client`) の両方で追加ドライバ機能に依存せず、行ロック相当の原子性と `rowsAffected` 判定を保証できるため |

- **落とし穴**: `callOpenAI` がエラー時に `mockResponse` へサイレントフォールバックすると、呼び出し元が「実 API 成功」と「エラーによるモックフォールバック」を区別できなくなる。実 API 実行時のエラーはモックへ握りつぶさずエラーとして伝播させるか、結果に `usedMock: boolean` を明示して誤消費を防ぐ。
- **落とし穴**: 事前チェック通過後に 2つの並行リクエストが同時に OpenAI API を叩き、2つ目の完了時点で上限に達していた場合、`consumeAiQuotaAtomically` は `rowsAffected === 0` となる。この境界ケースではクォータ超過（上限到達済み状態）として安全に扱い、カウントが `limit` を超えて増えないことを保証する。
- **落とし穴**: プロジェクト共通ルール（`.agents/rules/always.md`）により、`client.responses.create` を主経路として維持し、理由なく `chat.completions.create` 主体へ戻さないこと。

## ルール更新ポイント

- `.agents/rules/ai-service.md`: モデル `gpt-6-luna` 固定（他モデル一切不使用）、サーバー側入力長上限、事前チェック＋実 API 成功後のアトミック消費、モック/エラー時非消費の規約を Step 4 で反映する。

## 進め方

- **実行主体**: メインエージェント単独で実施（DB アダプター・クォータ・クライアント・エンドポイントが密結合のため一貫して改修する）。
- **TODO化**: 「①モデル ID 正規化＋`client.ts` 整理」「②入力長バリデーション導入＋`BaseDatabaseAdapter` アトミッククォータ実装＋`quota.ts` / `openai.post.ts` 改修」「③ユニット・統合テスト拡充と全テスト通過確認」の 3項目。
