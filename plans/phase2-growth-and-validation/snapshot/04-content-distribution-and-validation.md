---
type: Plan Step
status: ready
---

# Step 4: X / Zenn 発信（5〜10本）テンプレート整備と 3ヶ月検証運用の開始

> [00-overview.md](00-overview.md) の Step 4。Step 1〜3 および Phase 1 の実ケース 5〜10件が本番デプロイされた後に実施する。

## やること

X / Zenn で「実際に AI コーディングエージェントが出した本番事故寸前の PR 差分（ブラウザでレビュー体験リンク付き）」を 5〜10本発信するための記事・投稿テンプレート、UTM リンク規約、公開前チェックリスト、および公開 3ヶ月時点の Go / Pivot / No-Go 定量判断ゲート用集計フォーマットをドキュメント化し、初期検証運用を開始する。

## 読むべきファイル・実行推奨Grep

**ロードマップ・市場根拠・判断基準を確認するため（優先度: 高）**

- 読む: `DOCS/pivot/roadmap-and-validation.md` — Phase 2 チェック項目と 3ヶ月後の Go / Pivot / No-Go 定量基準
- 読む: `DOCS/pivot/README.md` — 運営前提（週 5〜10時間・ハンドル名発信）、市場一次データ、損益分岐ライン

**計測パラメータ・体験 URL 仕様を確認するため（優先度: 中）**

- 読む: `composables/useAnalytics.ts`（Step 3 更新済み） — 確定したイベント名と UTM パラメータ命名規則
- 読む: `server/routes/robots.txt.ts` / `server/routes/sitemap.xml.ts` — 公開対象 URL と OGP 設定の整合確認

## 触るファイル

### 新規

- `DOCS/pivot/distribution-and-validation-ops.md` — X / Zenn 記事テンプレート（5〜10本分のテーマ管理表含む）、UTM リンク生成規約、公開前スモークチェックリスト（OGP プレビュー・未ログイン閲覧・イベント発火確認）、週次〜3ヶ月目の KPI 記録表および Go / Pivot / No-Go 判定シート

### 変更

- `DOCS/pivot/roadmap-and-validation.md` — Phase 2 の完了項目チェックボックス更新と、`distribution-and-validation-ops.md` への参照リンク追記

## 決定事項・注意点／落とし穴

| 決定・注意点 | 理由 |
| --- | --- |
| 記事・投稿の体験リンクには必ず統一フォーマットの UTM パラメータ（例: `utm_source=zenn\|x`, `utm_medium=social\|article`, `utm_campaign=phase2_launch`, `utm_content=<case-id>`）を付与する | どのチャネル・どのテーマ（セキュリティ / 競合 / エッジケース等）が最も流入・完了率・購入意向が高いかを 3ヶ月後の Pivot 判断に活かすため |
| X / Zenn 公開前に必ず OGP カード表示・シークレットウィンドウでの未ログイン差分閲覧・解析イベント発火の 3点を確認する | 公開直後の初回トラフィックが最も大きいため、OGP 崩れやログイン壁による機会損失を防ぐ |
| 発信する 5〜10本は「机上の一般論」ではなく、Phase 1 で実際に AI エージェントが出力した失敗 PR 差分と直結させる | `DOCS/pivot/product-and-architecture.md` の差別化コア（リアルな AI 失敗 PR のブラウザ体験）を訴求の軸に据えるため |
| 3ヶ月後の判断ゲート（Go: 月間流入 1,000人以上 ＆ 月商 ¥10,000以上 or 購入意向 20件以上 / Pivot / No-Go）を感情で先延ばしせず、記録表に定量実績を残して機械的に判定する | 副業の有限な時間（週 5〜10時間）を売れない機能開発へ溶かさないための撤退・方向転換ガードレールを維持するため |

## ルール更新ポイント

- ルールファイル（`.agents/rules/*.md`）の変更は不要（運用・検証ドキュメントは `DOCS/pivot/` 配下に集約するため）。

## 進め方

- **実行主体**: メインエージェントが `DOCS/pivot/distribution-and-validation-ops.md` と `DOCS/pivot/roadmap-and-validation.md` の整備を行う。実際の X / Zenn 投稿および週次計測の継続はユーザーが運用する。
- **TODO化**: (1) `DOCS/pivot/distribution-and-validation-ops.md` 作成（記事テンプレート・5〜10本リスト・UTM 規約・公開前チェックリスト・KPI 集計シート）、(2) 本番 URL での OGP・未ログイン体験・イベント発火スモーク確認、(3) `DOCS/pivot/roadmap-and-validation.md` のステータス同期、の 3項目で進める。
