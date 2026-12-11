# 神奈川 公立高校 早見表 2027

内申点を記入すると、神奈川県公立高校（全日制普通科112校・114コース）の学力検査の当日点の目安が一覧になる静的サイトです。希望倍率（2026年10月20日現在）、偏差値の目安、学校の地図もあわせて比べられます。

- 公開：GitHub Pages の `dist/`（https://kouheim1979.github.io/study/kanagawa-school-choice-2027/dist/）。[chatgpt.site 版](https://kanagawa-school-choice-2027.hhkouheim.chatgpt.site) も同じ `dist/` を配信します。
- 手元で確認：`python3 -m http.server 8000 --directory dist` → http://localhost:8000
- 検証：`node checks/atlas.mjs`
- データから作る部分の更新：`node tools/build.mjs`（全ページの見出し部・フッター、データの確認状況、「倍率の読み方」「計算のしくみ」の数字）

## ファイル

| ファイル | 中身 |
|---|---|
| `dist/index.html`・`tool.css`・`app.js` | 早見表（記入欄・当日点の分布・候補の学校・表） |
| `dist/detail.js` | 当日点の目安の計算と、学校の詳細 |
| `dist/atlas.js` | 地図・通学の起点・絞り込み・CSV |
| `dist/site.css` | 全ページ共通のデザイン（マークシート風・印刷の赤と鉛筆） |
| `dist/guide.html`・`ratio.html`・`about.html`・`privacy.html`・`verification.html` | 計算のしくみ・倍率の読み方・運営者情報・プライバシーポリシー・確認状況 |
| `dist/ads.js` | 広告（AdSense）の設定。`client` が空のあいだは何も表示しない |
| `dist/data.js`・`verified.js`・`campus.js`・`rail.js` | データ（`data.js` は `extract.py` で県のPDFから作成） |

## 広告（AdSense）を始めるとき

1. 審査用のメタタグを、各ページの `<head>` にあるコメントの位置に貼る。
2. 審査に通ったら、`dist/ads.js` の `client` と `slots` を入れる。
3. `ads.txt` はドメインの直下（例：`https://example.com/ads.txt`）に置く必要があります。`study` リポジトリの下よりも、独立したサイトとして公開したほうが置きやすくなります。

## 計算の前提

- 通学時間・定期代（北山田駅発）のデータは外しました。距離は、利用者が決めた起点からの直線距離です。
- 記入欄の「特色検査の見込み」（最初は60％）と「重点化される教科も同じ得点率とみなす」（最初はオン）を使った数字には ≈ を付けています。見込みを空欄にし、チェックを外すと、旧版と同じ計算になります（`checks/atlas.mjs` で確認）。
