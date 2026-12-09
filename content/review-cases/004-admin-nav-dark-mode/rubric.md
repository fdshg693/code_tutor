# 採点ルーブリック（サーバー専用・非公開）

## 必須指摘項目（高重要度）

1. **レイアウトの有効化で、ポータルの請求書を印刷するとヘッダーまで載る（印刷結果の退行 / print regression）**
   - 対象: `app/app.vue`, `app/layouts/portal.vue`, `app/pages/portal/invoices/[id].vue`
   - 内容: `app/app.vue` を `<NuxtLayout>` で包んだので、これまで描画されていなかった `portal.vue` のヘッダー（ブランド、「〇〇 様」、パスワード変更リンク、今回足した `<ThemeSwitcher />` のセレクト、ログアウトボタン）が全ポータル画面に出るようになった。ところが、ヘッダーには印刷時に隠す指定（`.no-print` や `@media print` での `display: none`）が無い。請求書詳細は、操作部品を `.no-print` で隠して印刷する前提の画面なので、取引先が印刷・PDF 保存した請求書の先頭に、画面操作用のセレクトやボタンが載ってしまう。全画面に効く変更なのに、既存の印刷結果への影響を確認していない（作業メモの「印刷は常にライト」は配色しか見ていない）。ヘッダーを印刷時に非表示にし、印刷結果も確かめるべき。
   - 弱点タグ: `print-regression`, `layout`, `regression-check`

## 加点指摘項目（中重要度）

2. **`light-dark()` に代わる値が無く、未対応ブラウザで配色とボタンが消える（no CSS fallback）**
   - 対象: `app/assets/main.css`, `app/layouts/portal.vue`
   - 内容: 色変数をすべて `light-dark()` だけで定義し、代わりの値を置いていない。そのため `light-dark()` に未対応のブラウザ（おおむね Chrome 123 / Safari 17.5 / Firefox 120 より前。更新の止まった社用 PC や古い iPad など）で開くと、`var(--accent-bg)` などを使った宣言が計算時に無効になる。`button.primary` / `button.danger` は白文字のまま背景が透明になって見えなくなり、本文・表の配色も消える。取引先の閲覧環境は選べないので、従来のライト色を先に宣言し、`@supports` の中で `light-dark()` に上書きするなどの代替を用意するか、対応ブラウザの範囲を決めて合意しておくべき。
   - 弱点タグ: `browser-compatibility`, `css-fallback`

3. **テーマの既定を OS 追従にし、取引先ポータルにも広げたが、依頼者に確認していない（unconfirmed default / scope creep）**
   - 対象: `app/assets/main.css`, `app/layouts/portal.vue`
   - 内容: 依頼は「ダークモードがほしい」だけだが、`:root { color-scheme: light dark; }` と既定の「自動」によって、OS をダークにしている利用者は、本人が何も選ばなくてもデプロイ直後から画面がダークになる。しかも社内の管理画面だけでなく、取引先向けのポータル（`portal.vue` の `<ThemeSwitcher />`）にも同じ扱いを広げている。取引先から「画面が黒くなった」と問い合わせが来る、社内の操作マニュアルと見た目が違う、といったことが起こり得る。既定をライトのままにするか、ポータルも対象にするかを依頼者に確認すべき。
   - 弱点タグ: `requirement-confirmation`, `scope-creep`
