---
type: Plan Step
status: implementing-done
---

# Step 2: 未ログイン（ゲスト）体験導線の実装

> [00-overview.md](00-overview.md) の Step 2。**Phase 1（レビュー演習一覧・詳細ページ・ケースローダー・AI 構造化採点 API）の完成後に着手する。**

## やること

X / Zenn などの外部リンクから流入した未ログインユーザーが、登録・メール認証の壁に阻まれず最初の 1〜2ケースの PR 差分閲覧・レビュー記述体験まで到達できる導線を実装し、AI 構造化採点・進捗保存・3ケース目以降のタイミングでシームレスに無料登録（メール認証後も含め元のケースへ復帰）へ誘導する。あわせて `login.vue` / `register.vue` に残存する旧 SQL 学習文言をコードレビュー演習向けに刷新する。

## 読むべきファイル・実行推奨Grep

**認証・ミドルウェアの既存動作を確認するため（優先度: 高）**

- 読む: `middleware/auth.global.ts` — 現行の保護ルート判定（`/profile`）と遷移ごとの `checkAuth()` 呼び出し仕様
- 読む: `plugins/auth.client.ts` — アプリ起動時の `checkAuth()` 呼び出し有無とミドルウェアとの重複状況
- 読む: `composables/useAuth.ts` — ログイン状態・登録・ログアウト後の遷移先制御
- 読む: `server/utils/auth/handler.ts` — `defineAuthEventHandler` と `defineOptionalAuthEventHandler` の使い分け

**登録・ログイン・メール認証の戻り導線を確認するため（優先度: 高）**

- 読む: `pages/login.vue` — ログイン成功時のリダイレクト先、`/register` への相互リンク、残存 SQL コピーの確認
- 読む: `pages/register.vue` — 新規登録フォーム、`/login` への相互リンク、残存 SQL コピーの確認
- 読む: `pages/verify-email.vue` — メール検証完了後の自動ログイン・遷移先
- 読む: `server/api/register.post.ts` / `server/api/auth/resend-verification.post.ts` / `server/utils/services/mail.service.ts` — 認証メール内リンクの生成ロジックと `redirect` パラメータ引き継ぎ可否
- 読む: `pages/index.vue` / `components/ui/AppHeader.vue` — 未ログイン時のファーストビュー CTA とナビゲーションリンク

**既存テストへの影響を確認するため（優先度: 高）**

- 読む: `test/unit/pages/index.test.ts` — `data-testid="home-phase1-notice"` などの既存アサート確認
- 読む: `test/unit/components/AppHeader.test.ts` — ナビリンク追加に伴う既存テスト影響確認
- 読む: `test/e2e/navigation.spec.ts` — トップページ表示・遷移の既存 E2E アサート確認

**Phase 1 成果物との接続点を確認するため（優先度: 高・着手時必須）**

- 読む: Phase 1 で作成されたケースローダー・レビュー演習一覧ページ・レビュー演習詳細ページ・採点 API
- Grep: `defineAuthEventHandler|navigateTo\('/login'\)` — 演習関連ルートや API に未ログインを弾くガードが入っていないか洗い出し

## 触るファイル

### 新規

- `utils/redirect.ts` — フロント・サーバー共用の同一オリジン相対 `redirect` パス検証（`sanitizeRedirectPath` / `buildAuthLinkWithRedirect`）
- `utils/review-cases/draft-storage.ts` — ケース ID 単位・TTL（24時間）付きの `localStorage` レビュー下書き保存・復元・一括削除ユーティリティ
- `components/review/GuestTrialBanner.vue` — 未ログイン体験中であることを示す軽量バナーと「無料登録して AI 採点を使う」CTA（`redirect` 付き）
- `test/unit/utils/redirect.test.ts` — オープンリダイレクト防止バリデーションのユニットテスト
- `test/unit/review-cases/draft-storage.test.ts` — レビュー下書き `localStorage` 保存・TTL 期限切れ・一括削除のユニットテスト
- `test/unit/server/auth-redirect.test.ts` — 登録・確認メール再送信 API の `redirect` クエリ引き継ぎ・不正値拒否テスト
- `test/e2e/guest-trial-and-seo.spec.ts` — 未ログインで体験ケースを閲覧・下書き入力できること、ログイン復帰後に下書き復元されること、体験対象外ケースで登録ゲートが表示されること、不正 `redirect` が無視されること、主要ページの SEO メタが出力されることの E2E テスト

### 変更

- `pages/index.vue` — 未ログイン時のファーストビュー主 CTA を「ログイン不要で無料ケースを体験する →」へ刷新し、体験ケースを優先表示
- `middleware/auth.global.ts` — 公開体験ルートで不要なログイン強制が起きないことを担保し、`plugins/auth.client.ts` との重複を踏まえて `hasCheckedAuth` でクライアント側 `checkAuth()` 呼び出し負荷を整理（保護ルート未ログイン時は `redirect` 付きで `/login` へ遷移）
- `pages/login.vue` / `pages/register.vue` / `pages/verify-email.vue` — 安全な同一オリジン `redirect` クエリをログイン↔登録の相互 `<NuxtLink>` および認証完了後遷移へ引き継ぎ、`login.vue` / `register.vue` の旧 SQL 学習文言をコードレビュー演習向けに更新
- `composables/useAuth.ts` / `server/api/register.post.ts` / `server/api/auth/resend-verification.post.ts` — 登録・再送信時に安全な相対 `redirect` パスをサーバー側で検証のうえ認証メール URL（`/verify-email?token=...&redirect=...`）へ引き継ぎ、ログアウト時にレビュー下書きを全削除
- `pages/reviews/index.vue` / `pages/reviews/[id].vue` — Phase 1 で設定済みの `meta.yaml` `guestTrial: true`（2ケース: `001-auth-session-race`, `005-invoice-due-date-timezone-edgecase`）を活用し、一覧に体験可/要登録バッジを表示、詳細で体験対象外ケースは登録ゲートを表示、体験ケースでのレビュー記述下書きは `localStorage`（TTL 24時間）で保存・復元・採点成功時削除を実装
- `test/unit/pages/index.test.ts` — ゲスト体験優先 CTA の検証アサートを追加
- `.agents/rules/pages-routing.md` — 公開体験ルートと保護ルートの境界、`redirect` クエリのオープンリダイレクト防止ルールを追記

## 計画との差分

- `content/review-cases/*/meta.yaml` の `guestTrial: true`（2ケース）、`components/ui/AppHeader.vue` の `/reviews` リンク、`pages/index.vue` の Phase 1 準備中アナウンス置き換えは Phase 1 実装時に反映済みだったため、Step 2 ではそれらを前提にゲスト体験ゲート・バナー・下書き復元・`redirect` 復帰導線を統合した。
- フロント・サーバー双方で同一のオープンリダイレクト検証および下書き管理を再利用するため、`utils/redirect.ts` と `utils/review-cases/draft-storage.ts` を切り出して単体テストを追加した。

## 決定事項・注意点／落とし穴

| 決定・注意点 | 理由 |
| --- | --- |
| ゲスト開放範囲は「最初の 1〜2ケースの PR 差分閲覧＋レビュー記述体験＋自己チェック」までとし、AI 構造化採点 API（`gpt-6-luna`）は認証済みユーザー限定を維持する | 未ログインへ AI 採点 API を開放するとボット・スクリプト連打による OpenAI 課金爆発リスクがある。無料登録を挟むことで既存クォータ管理（`quota.ts`）をそのまま活かせる |
| `rubric.md`（採点基準・模範回答）は未ログイン時も含めクライアントへ一切露出させない | `DOCS/pivot/product-and-architecture.md` のバンドル境界要件（サーバー側のみ参照）を厳守するため |
| 未ログイン中に記述したレビュー下書きは `sessionStorage` ではなく `localStorage`（ケース ID 単位・有効期限 TTL 付き、送信完了・ログアウト時に削除）へ退避する | 認証メールのリンクはメールクライアントから別タブで開かれるのが一般的であり、`sessionStorage` では別タブへ引き継がれず下書きが消失するため |
| `redirect` クエリはフロント側・サーバー側（登録/再送信 API）の双方で「先頭 `/` かつ `//` で始まらない同一オリジン相対パスのみ許可」と厳格検証し、認証メールリンクへ引き継ぐ | `//evil.example` や `https://evil.example` によるオープンリダイレクト脆弱性を防ぎつつ、別タブでのメール認証完了後も元の体験ケースへ確実に復帰させるため |
| `pages/login.vue` と `pages/register.vue` の相互リンク（登録↔ログイン切替）でも `redirect` クエリを維持する | ユーザーが登録画面からログイン画面へ切り替えた際に復帰先クエリが落ちるのを防ぐため |

## ルール更新ポイント

- `.agents/rules/pages-routing.md`（追記）: 公開体験ルート（未ログイン許可範囲）と認証保護ルートの境界、および `redirect` パラメータのフロント・サーバー双方での相対パス検証規約を追記する。

## 進め方

- **実行主体**: メインエージェントが Phase 1 実装ファイルを確認してパスを確定させたうえで実装する。既存テスト修正と新規 E2E テスト実行まで一貫して完了させる。
- **TODO化**: (1) ケースのゲスト体験フラグと演習画面・`GuestTrialBanner`・`localStorage` 下書き復元実装、(2) `pages/index.vue`・`AppHeader.vue` の体験優先 CTA 刷新と `redirect` 復帰導線（メールリンク引き継ぎ・相互リンク維持・旧 SQL 文言更新・オープンリダイレクト対策）、(3) 既存ユニット/E2E テスト更新・新規 E2E テスト・ルール更新、の 3項目で進める。
