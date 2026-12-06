// dist/ の静的ページを、データから作る部分だけ更新します。
//   node tools/build.mjs
// ・全ページの見出し部とフッター（<!-- part:header --> 〜 <!-- /part -->）をそろえる
// ・verification.csv から通学（北山田発）の列を外し、verification.html の確認状況を作る
// ・ratio.html と guide.html の数字（<!-- data:名前 --> 〜 <!-- /data -->）を作る
import {readFileSync, writeFileSync} from 'node:fs';
import vm from 'node:vm';

const dist = new URL('../dist/', import.meta.url);
const read = f => readFileSync(new URL(f, dist), 'utf8');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(['verified.js', 'data.js', 'campus.js'].map(read).join(';\n') + ';this.verified=verified;this.data=data;this.campuses=campuses;this.historySource=historySource', ctx);
const {verified, data, campuses, historySource} = ctx;
const rid = r => r[0] + '|' + r[1];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const name = r => esc(r[0] + (r[1] === '－' ? '' : '（' + r[1] + '）'));
const f2 = x => x.toFixed(2);
const yen = n => n.toLocaleString('ja-JP');

/* 見出し部とフッター */
const NAV = [['./', '早見表', 'index.html'], ['guide.html', '計算のしくみ'], ['ratio.html', '倍率の読み方'], ['about.html', 'サイトについて']];
const header = page => `<!-- part:header -->
<header class="mast">
  <div class="wrap">
    <a class="brand" href="./" aria-label="神奈川 公立高校 早見表 トップ">
      <svg viewBox="0 0 22 28" aria-hidden="true"><ellipse cx="11" cy="14" rx="9.6" ry="12.6" style="fill:none;stroke:var(--print);stroke-width:1.6"/><ellipse cx="11" cy="14" rx="6.3" ry="9.1" style="fill:var(--graphite)"/></svg>
      <b>神奈川 公立高校 早見表</b><span>2027年春入試</span>
    </a>
    <nav aria-label="サイト内">
${NAV.map(([href, t, file]) => `      <a href="${href}"${(file || href) === page ? ' aria-current="page"' : ''}>${t}</a>`).join('\n')}
    </nav>
  </div>
</header>
<!-- /part -->`;
const footer = `<!-- part:footer -->
<footer class="foot">
  <div class="wrap">
    <nav aria-label="フッター">
      <a href="./">早見表</a><a href="guide.html">計算のしくみ</a><a href="ratio.html">倍率の読み方</a><a href="verification.html">データの確認状況</a><a href="about.html">このサイトについて</a><a href="privacy.html">プライバシーポリシー</a>
    </nav>
    <p>このサイトは個人が運営する非公式の早見表です。神奈川県・各高校・学習塾とは関係ありません。数字は目安で、合格を保証するものではありません。出願の前に、県と各高校が公表する資料で確認してください。</p>
    <p>出典：神奈川県「令和8年度 公立中学校等卒業予定者の進路希望の状況」（2026年10月20日現在）、令和9年度入学者選抜の選考基準 ほか。データ確認日：2026年12月6日。</p>
  </div>
</footer>
<!-- /part -->`;
function put(html, key, body, kind = 'data') {
  const re = new RegExp(`<!-- ${kind}:${key} -->[\\s\\S]*?<!-- /${kind === 'part' ? 'part' : 'data'} -->`);
  if (!re.test(html)) throw Error('marker missing: ' + kind + ':' + key);
  return html.replace(re, kind === 'part' ? body : `<!-- data:${key} -->\n${body}\n<!-- /data -->`);
}
const pages = ['index.html', 'guide.html', 'ratio.html', 'about.html', 'privacy.html', 'verification.html'];
const out = {};
for (const p of pages) out[p] = put(put(read(p), 'header', header(p), 'part'), 'footer', footer, 'part');

/* データの確認状況：通学（北山田発）の列を外す */
const DROP = ['通学経路・時間', '乗換回数', '通学定期（全区間）', '鉄道・バス・徒歩・待ちの時間内訳', '区間別合算を除く鉄道定期の運賃資料'];
const csvText = read('verification.csv').replace(/^﻿/, '');
const parse = line => line.split(',');
const lines = csvText.trim().split(/\r?\n/).map(parse);
const keep = lines[0].map((h, i) => DROP.includes(h) ? -1 : i).filter(i => i >= 0);
const table = lines.map(row => keep.map(i => row[i]));
writeFileSync(new URL('verification.csv', dist), '﻿' + table.map(r => r.join(',')).join('\r\n') + '\r\n');
const [head, ...rows] = table;
const checkCols = head.map((h, i) => i).filter(i => rows.every(r => r[i] === '確認済み' || r[i] === '未確認'));
const audit = [`<table class="num-table"><thead><tr><th scope="col">項目</th><th scope="col" class="num">確認済み</th><th scope="col" class="num">未確認</th></tr></thead><tbody>`];
for (const i of checkCols) {
  const miss = rows.filter(r => r[i] === '未確認');
  audit.push(`<tr><td>${esc(head[i])}</td><td class="num">${rows.length - miss.length}校</td><td class="num">${miss.length}校</td></tr>`);
}
audit.push('</tbody></table>');
for (const i of checkCols) {
  const miss = rows.filter(r => r[i] === '未確認');
  if (!miss.length) continue;
  audit.push(`<details><summary>${esc(head[i])}：未確認の${miss.length}校</summary><p>${miss.map(r => esc(r[0])).join('、')}</p></details>`);
}
out['verification.html'] = put(out['verification.html'], 'audit', audit.join('\n'));
out['verification.html'] = put(out['verification.html'], 'audit-count', `<p>入試データ ${data.length}件（学校・コース別）、実際の学校 ${rows.length}校。確認日：2026年12月6日。</p>`);

/* 希望倍率のページ */
const ratio = r => r[2] / r[3];
const H = data.reduce((a, r) => a + r[2], 0), C = data.reduce((a, r) => a + r[3], 0);
const sorted = [...data].sort((a, b) => ratio(b) - ratio(a));
const median = (a => (a[Math.floor((a.length - 1) / 2)] + a[Math.ceil((a.length - 1) / 2)]) / 2)(data.map(ratio).sort((a, b) => a - b));
const under1 = data.filter(r => ratio(r) < 1).length;
const BINS = [[0, .8, '0.8倍未満'], [.8, 1, '0.8〜1.0倍'], [1, 1.2, '1.0〜1.2倍'], [1.2, 1.4, '1.2〜1.4倍'], [1.4, 1.6, '1.4〜1.6倍'], [1.6, 2, '1.6〜2.0倍'], [2, 99, '2.0倍以上']];
const counts = BINS.map(([lo, hi]) => data.filter(r => ratio(r) >= lo && ratio(r) < hi).length), cmax = Math.max(...counts);
out['ratio.html'] = put(out['ratio.html'], 'summary', `<p>このサイトが対象にしている全日制普通科114コースでは、希望者が<b>${yen(H)}人</b>、募集定員が<b>${yen(C)}人</b>で、全体の希望倍率は<b>${f2(H / C)}倍</b>です。コースごとの真ん中の値（中央値）は${f2(median)}倍で、希望者が定員より少ない（1倍未満）コースが${under1}あります。</p>`);
out['ratio.html'] = put(out['ratio.html'], 'hist', `<div class="rbars" role="img" aria-label="希望倍率ごとのコース数">\n${BINS.map(([, , t], i) => `<div><span>${t}</span><span class="t"><i style="width:${(counts[i] / cmax * 100).toFixed(1)}%"></i></span><b>${counts[i]}</b></div>`).join('\n')}\n</div>`);
const prev = r => verified[rid(r)].h.h?.[1];
const trow = r => `<tr><td>${name(r)}</td><td class="num">${yen(r[2])}</td><td class="num">${yen(r[3])}</td><td class="num"><b>${f2(ratio(r))}</b></td><td class="num">${prev(r) == null ? '—' : f2(prev(r))}</td></tr>`;
const thead = '<thead><tr><th scope="col">学校</th><th scope="col" class="num">希望者</th><th scope="col" class="num">定員</th><th scope="col" class="num">希望倍率</th><th scope="col" class="num">前年の確定倍率</th></tr></thead>';
out['ratio.html'] = put(out['ratio.html'], 'top', `<div class="scroll"><table>${thead}<tbody>\n${sorted.slice(0, 15).map(trow).join('\n')}\n</tbody></table></div>`);
out['ratio.html'] = put(out['ratio.html'], 'low', `<div class="scroll"><table>${thead}<tbody>\n${sorted.slice(-10).reverse().map(trow).join('\n')}\n</tbody></table></div>`);
const pairs = data.filter(r => prev(r) != null);
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
const corr = (() => { const x = pairs.map(ratio), y = pairs.map(prev), mx = mean(x), my = mean(y); let a = 0, b = 0, c = 0; x.forEach((v, i) => { a += (v - mx) * (y[i] - my); b += (v - mx) ** 2; c += (y[i] - my) ** 2; }); return a / Math.sqrt(b * c); })();
const hi = pairs.filter(r => prev(r) >= 1.4), lo = pairs.filter(r => prev(r) < 1);
out['ratio.html'] = put(out['ratio.html'], 'compare', `<p>前年（2026年度入試）の志願変更後の倍率が分かる${pairs.length}コースで比べると、両者の相関係数は${corr.toFixed(2)}で、前年に人気だったコースは今年の希望でも人気です。ただし散らばり方は違い、希望倍率の標準偏差は${sd(pairs.map(ratio)).toFixed(2)}、前年の確定倍率は${sd(pairs.map(prev)).toFixed(2)}と、希望倍率のほうが約${(sd(pairs.map(ratio)) / sd(pairs.map(prev))).toFixed(1)}倍広がっています。</p>
<ul>
<li>前年の確定倍率が1.4倍以上だった${hi.length}コースのうち、${hi.filter(r => ratio(r) > prev(r)).length}コースで希望倍率がそれを上回っています（平均 ${f2(mean(hi.map(prev)))}倍 → ${f2(mean(hi.map(ratio)))}倍）。</li>
<li>前年の確定倍率が1倍未満だった${lo.length}コースのうち、${lo.filter(r => ratio(r) < prev(r)).length}コースで希望倍率がそれを下回っています（平均 ${f2(mean(lo.map(prev)))}倍 → ${f2(mean(lo.map(ratio)))}倍）。</li>
</ul>`);
const diffs = [...pairs].sort((a, b) => (ratio(b) - prev(b)) - (ratio(a) - prev(a)));
const drow = r => `<tr><td>${name(r)}</td><td class="num">${f2(prev(r))}</td><td class="num"><b>${f2(ratio(r))}</b></td><td class="num">${(ratio(r) - prev(r) >= 0 ? '+' : '−') + f2(Math.abs(ratio(r) - prev(r)))}</td></tr>`;
const dhead = '<thead><tr><th scope="col">学校</th><th scope="col" class="num">前年の確定倍率</th><th scope="col" class="num">今年の希望倍率</th><th scope="col" class="num">差</th></tr></thead>';
out['ratio.html'] = put(out['ratio.html'], 'up', `<div class="scroll"><table>${dhead}<tbody>\n${diffs.slice(0, 10).map(drow).join('\n')}\n</tbody></table></div>`);
out['ratio.html'] = put(out['ratio.html'], 'down', `<div class="scroll"><table>${dhead}<tbody>\n${diffs.slice(-10).reverse().map(drow).join('\n')}\n</tbody></table></div>`);
out['ratio.html'] = put(out['ratio.html'], 'history-link', `<a href="${esc(historySource)}" target="_blank" rel="noopener noreferrer">県の倍率資料（PDF）</a>`);

/* 計算のしくみ：岸根高校の例（県の選考基準と、民間の追跡調査の参考S値） */
const K = verified['岸根|－'], kc = K.c;
const a = 100 * 100 / 135, s1 = K.b.s126.value, b1 = (s1 - a * kc.w[0]) / kc.w[1], p1 = Math.ceil(b1 * 5 - 1e-9);
const c = 20 * 100 / 27, s2 = K.b.s225.value, b2 = (s2 - c * kc.w[3]) / kc.w[2], p2 = Math.ceil(b2 * 5 - 1e-9);
out['guide.html'] = put(out['guide.html'], 'example', `<p>例として、<b>内申点100点・態度点20点</b>の人が<b>岸根高校</b>を考える場合です。岸根高校の2027年度の比率は、第1次選考が内申${kc.w[0]}：学力${kc.w[1]}、第2次選考が学力${kc.w[2]}：態度${kc.w[3]}で、特色検査はありません。</p>
<h3>第1次選考</h3>
<ol>
<li>内申点を100点満点にそろえる：100 ÷ 135 × 100 ＝ ${a.toFixed(2)}</li>
<li>比率をかける：${a.toFixed(2)} × ${kc.w[0]} ＝ ${(a * kc.w[0]).toFixed(2)}</li>
<li>目標のS値（2026年度の第1次の参考S値 ${s1}）までの残り：${s1} − ${(a * kc.w[0]).toFixed(2)} ＝ ${(s1 - a * kc.w[0]).toFixed(2)}</li>
<li>学力検査の比率で割る：${(s1 - a * kc.w[0]).toFixed(2)} ÷ ${kc.w[1]} ＝ ${b1.toFixed(2)}（100点満点で）</li>
<li>500点満点に戻して切り上げる：${b1.toFixed(2)} × 5 ＝ ${(b1 * 5).toFixed(1)} → <b>${p1}点</b></li>
</ol>
<h3>第2次選考</h3>
<ol>
<li>態度点を100点満点にそろえる：20 ÷ 27 × 100 ＝ ${c.toFixed(2)}</li>
<li>比率をかける：${c.toFixed(2)} × ${kc.w[3]} ＝ ${(c * kc.w[3]).toFixed(2)}</li>
<li>目標のS値（2025年度の第2次の参考S値 ${s2}）までの残りを学力検査の比率で割る：（${s2} − ${(c * kc.w[3]).toFixed(2)}）÷ ${kc.w[2]} ＝ ${b2.toFixed(2)}</li>
<li>500点満点に戻して切り上げる：${b2.toFixed(2)} × 5 ＝ ${(b2 * 5).toFixed(1)} → <b>${p2}点</b></li>
</ol>
<p>早見表の「第1次の当日点 ${p1}点」「第2次の当日点 ${p2}点」は、この計算の結果です。</p>`);

for (const [p, html] of Object.entries(out)) writeFileSync(new URL(p, dist), html);
console.log('built', Object.keys(out).join(', '), '| csv columns', head.length, 'rows', rows.length);
