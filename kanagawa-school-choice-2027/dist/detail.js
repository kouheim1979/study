'use strict';
/* 共通の小道具（atlas.js・app.js からも使う） */
const $ = id => document.getElementById(id);
function mk(tag, text, cls) { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
function add(p, tag, text, cls) { return p.appendChild(mk(tag, text, cls)); }
function linkTo(p, text, url) { if (!url || !/^https?:\/\//i.test(url)) return null; const a = add(p, 'a', text); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }
function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
function load(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } }

/* 出典 */
const criteria = 'https://www.pref.kanagawa.jp/documents/63368/01_kyoutsu_zennichi.pdf';
const nav = 'https://www.ko-jukennavi.net/nyushi/hensachi/kanagawa/';
const surveyPdf = 'https://www.pref.kanagawa.jp/documents/138347/jr_high_course_hope_r08.pdf#page=25';
const refs = {s126: [2026, '85748'], s125: [2025, '82638'], s225: [2025, '82646'], s224: [2024, '76787'], parta: [2025, '82659'], partb: [2025, '82672']};
const rid = r => r[0] + '|' + r[1], rec = r => verified[rid(r)];
function deviation(r) { return rec(r).dev || {value: scores[rid(r)] ?? null, label: '市進・2027年春入試（80％の目安）', source: nav}; }

/* 記入欄の値（app.js が更新する）と、学校ごとの追加条件 */
let profile = {grade: null, att: null, special: null, equal: true};
let assumptions = load('k27-assumptions', {}) || {};

function ref(r, i) {
  const d = rec(r), c = d.c;
  if (c.creative || !d.h.h) return null;
  for (const k of (i === 1 ? ['s126', 's125', 'parta'] : ['s225', 's224', 'partb'])) {
    const b = d.b[k];
    if (!b) continue;
    if (!k.startsWith('part') && b.max !== 1000 + c.special[i - 1] * 100) continue;
    return {...b, k, year: refs[k][0], source: 'https://kanagaku.com/archives/' + refs[k][1]};
  }
  return null;
}
function fields(r, i) {
  const c = rec(r).c, b = ref(r, i);
  if (!b) return [];
  const a = [], em = c.emphasis[i - 1], n = r[0];
  if (em.includes('[調]')) a.push(['record' + i, (i === 1 ? '内申' : '態度') + 'の重点化後の得点率（％）', 100, '県の指定どおりに加重した得点 ÷ 加重後の満点 × 100']);
  if (em.includes('[学]')) {
    const factor = ({金沢: .7, 横須賀大津: .2, 大船: 1, 東: .5, 有馬: 1, 上溝: 2, 神奈川総合: 1})[n];
    if (factor === undefined) throw Error('missing factor ' + n);
    a.push(['bonus' + i, '学力検査の重点化で加わる見込み点', 100 * factor, '例：英語が1.5倍なら、英語の予想点の0.5倍。複数教科は加わる分の合計。']);
  }
  if (c.special[i - 1] && !b.subtotal) a.push(['special' + i, '特色検査の見込み得点率（％）', 100, '予想する特色検査の得点 ÷ 満点 × 100。空欄なら記入欄の見込みを使います。']);
  return a;
}
function maxRaw(c) { return c.subjects === '英国数' ? 300 : c.subjects.includes('から１教科') ? 400 : 500; }

/* 当日点の目安：参考S値に届く学力検査の素点を逆算する
   特色検査や重点化の値が学校ごとに無いときは、記入欄の仮定（特色の見込み・均等とみなす）で計算して approx を立てる。
   重点化を「均等」とみなすと、加点と満点の増え方が同じ割合になるので、重点化なしの計算と同じ結果になる。 */
function calc(r, i) {
  const d = rec(r), c = d.c;
  if (c.creative) return {msg: '学力検査なし', kind: 'na'};
  if (!d.h.h) return {msg: '新校・実績なし', kind: 'na'};
  const b = ref(r, i);
  if (!b) return {msg: '比較資料なし', kind: 'na'};
  const base = i === 1 ? profile.grade : profile.att;
  if (base == null) return {msg: i === 1 ? '内申を記入' : '態度を記入', kind: 'input'};
  const vals = assumptions[rid(r)] || {};
  const num = k => { const x = vals[k]; return x == null || x === '' || !Number.isFinite(+x) ? null : +x; };
  let approx = false, pct = base * 100 / (i === 1 ? 135 : 27), bm = 0, bv = 0, sv = 0;
  for (const [k, , max] of fields(r, i)) {
    const x = num(k), ok = x != null && x >= 0 && x <= max;
    if (k.startsWith('record')) { if (ok) pct = x; else if (profile.equal) approx = true; else return {msg: '追加条件を入力', kind: 'extra'}; }
    else if (k.startsWith('bonus')) { if (ok) { bm = max; bv = x; } else if (profile.equal) approx = true; else return {msg: '追加条件を入力', kind: 'extra'}; }
    else if (ok) sv = x;
    else if (profile.special != null) { sv = profile.special; approx = true; }
    else return {msg: '特色の見込みを記入', kind: 'special'};
  }
  const w = c.w, raw = maxRaw(c);
  const p = Math.max(0, Math.ceil((b.value - pct * (i === 1 ? w[0] : w[3]) - sv * c.special[i - 1]) * (raw + bm) / (100 * (i === 1 ? w[1] : w[2])) - bv - 1e-9));
  return {p, raw, approx, kind: 'ok', msg: (approx ? '≈' : '') + (p > raw ? raw + '点超' : p + '点' + (raw !== 500 ? '／' + raw : ''))};
}
function points(r, i) { return calc(r, i).p ?? null; }
function label(r, i) { return calc(r, i).msg; }

/* 表の「当日点」セル・ダイアログの数字 */
function ptNode(r, i) {
  const c = calc(r, i), s = mk('span', null, 'pt' + (c.p > c.raw ? ' over' : ''));
  if (c.approx) s.append(mk('span', '≈', 'ap'));
  s.append(String(c.p > c.raw ? c.raw : c.p));
  s.append(mk('i', c.p > c.raw ? '点超' : '点' + (c.raw !== 500 ? '／' + c.raw : '')));
  return s;
}

/* 学校の詳細 */
function details(r, stage) {
  const d = rec(r), c = d.c, s = campuses[r[0]], box = $('detail'), dlg = $('school');
  box.replaceChildren();
  const h = add(box, 'h2', r[0] + '高校' + (r[1] === '－' ? '' : '　' + r[1]));
  h.id = 'dlgTitle';
  add(box, 'p', [s?.formal, s?.area].filter(Boolean).join('　'), 'sub');

  const kp = add(box, 'dl', null, 'kpis');
  const kpi = (t, fill) => { const w = add(kp, 'div'); add(w, 'dt', t); const dd = add(w, 'dd'); fill(dd); return dd; };
  const fillPt = i => dd => { const cc = calc(r, i); if (cc.p != null) dd.append(ptNode(r, i)); else dd.append(mk('span', cc.msg, 'msg')); };
  const k1 = kpi('第1次の当日点', fillPt(1)), k2 = kpi('第2次の当日点', fillPt(2));
  const dv = deviation(r);
  kpi('偏差値', dd => { dd.textContent = dv.value ?? '対象外'; if (dv.label.includes('別基準')) add(dd, 'i', ' ※'); });
  kpi('希望倍率', dd => { dd.textContent = ratio(r).toFixed(2); add(dd, 'i', '倍'); });
  const refresh = () => { for (const [dd, i] of [[k1, 1], [k2, 2]]) { dd.replaceChildren(); fillPt(i)(dd); } render(); drawDist(); };
  if (calc(r, 1).approx || calc(r, 2).approx) add(box, 'small', '≈ は、記入欄の「特色検査の見込み」や「重点化される教科も同じ得点率とみなす」を使って計算した数字です。下の欄に、この学校だけの見込みを入れると置き換わります。');

  /* 選考のしくみ */
  add(box, 'h3', '選考のしくみ（2027年度入試）');
  { const fl = add(box, 'dl', null, 'facts'); add(fl, 'dt', '学力検査'); add(fl, 'dd', c.creative ? '行わない' : c.subjects + '（' + maxRaw(c) + '点満点）'); add(fl, 'dt', '特色検査'); add(fl, 'dd', c.exam || 'なし'); }
  if (c.creative) add(box, 'p', 'クリエイティブスクールの普通科です。学力検査を行わないため、当日点の目安とS値の比較は対象外です。');
  else if (!d.h.h) add(box, 'p', '2027年度に開校する新しい学校のため、この学校としての過去の合格データがありません。当日点の目安は出していません。');
  else for (const i of [1, 2]) {
    const w = c.w, sp = c.special[i - 1];
    add(box, 'h4', i === 1 ? '第1次選考（募集人員の90％まで）' : '第2次選考（残りの10％）');
    const parts = i === 1 ? [['内申', w[0], 'a'], ['学力', w[1], 'b']] : [['学力', w[2], 'b'], ['態度', w[3], 'a']];
    if (sp) parts.push(['特色', sp, 'c']);
    const bar = add(box, 'div', null, 'split'), tot = parts.reduce((t, x) => t + x[1], 0);
    for (const [t, v, k] of parts) { const e = add(bar, 'span', t + ' ' + v, k); e.style.width = (v / tot * 100) + '%'; }
    add(box, 'p', parts.map(x => x[0] + x[1]).join('：') + '（合計 ' + (1000 + sp * 100) + '点満点）');
    if (c.emphasis[i - 1]) add(box, 'p', '重点化：' + c.emphasis[i - 1]);
    const b = ref(r, i);
    if (b) { const p = add(box, 'p', b.year + '年度の参考S値：' + b.value + '／' + b.max + (b.subtotal ? '（特色検査を除く参考値）' : '') + '　'); linkTo(p, '出典（民間の追跡調査）', b.source); }
    else add(box, 'p', '比べられる過去の資料がありません。');
    for (const [k, txt, max, help] of fields(r, i)) {
      const l = add(box, 'label', null, 'field'), id = 'f-' + k;
      l.htmlFor = id;
      add(l, 'span', txt + '（0〜' + max + '）');
      const e = add(l, 'input');
      Object.assign(e, {id, type: 'text', inputMode: 'decimal', value: assumptions[rid(r)]?.[k] ?? '', autocomplete: 'off'});
      e.dataset.stage = i;
      add(box, 'small', help);
      e.oninput = () => {
        const v = e.value.trim(), n = Number(v), bad = v !== '' && !(Number.isFinite(n) && n >= 0 && n <= max);
        e.setAttribute('aria-invalid', bad);
        (assumptions[rid(r)] ??= {})[k] = bad ? '' : v;
        store('k27-assumptions', assumptions);
        refresh();
      };
    }
  }
  linkTo(add(box, 'p', null, 'links'), '2027年度の県の選考基準（PDF）', criteria + '#page=' + c.page);

  /* 倍率 */
  add(box, 'h3', '倍率');
  const seq = d.h.h || d.h.formerH, rows = [['2027年 希望倍率（10月調査）', ratio(r), true], ...seq.map((v, j) => [(2025 + j) + '年度 志願変更後', v, false]).reverse()];
  if (d.h.note) add(box, 'p', d.h.note);
  if (!d.h.h) add(box, 'p', '参考：前身の' + d.h.former + '高校の倍率です（新校の実績ではありません）。');
  const hi = add(box, 'div', null, 'hist'), mx = Math.max(...rows.map(x => x[1]));
  for (const [t, v, now] of rows) { const row = add(hi, 'div', null, now ? 'now' : ''); add(row, 'span', t); const tr = add(row, 'span', null, 't'); add(tr, 'i').style.width = (v / mx * 100) + '%'; add(row, 'b', v.toFixed(2)); }
  add(box, 'small', '希望倍率は、2026年10月20日現在の希望者 ' + r[2] + '人 ÷ 募集定員 ' + r[3] + '人。実際の出願倍率ではありません。');
  const lk = add(box, 'p', null, 'links');
  linkTo(lk, '進路希望調査（県・PDF）', surveyPdf); linkTo(lk, '過去の倍率（県・PDF）', historySource); if (d.h.mergerSource) linkTo(lk, '県の再編案内', d.h.mergerSource);

  /* 場所と通学 */
  add(box, 'h3', '場所と通学');
  if (s) {
    const fl = add(box, 'dl', null, 'facts'), fact = (t, v) => { if (v == null || v === '') return; add(fl, 'dt', t); add(fl, 'dd', v); };
    fact('所在地', '〒' + s.zip + ' ' + s.address);
    fact('学校の案内', d.route);
    fact('利用駅', [s.station, s.lines && '（' + s.lines + '）'].filter(Boolean).join(''));
    fact('駅から徒歩', s.stationWalk);
    fact('その他の駅', s.others);
    fact('バス', [s.busLine, s.busStop && '「' + s.busStop + '」', s.busWalk && '下車徒歩' + s.busWalk].filter(Boolean).join(' '));
    fact('自転車通学', s.bike);
    fact('地図上の最寄り駅', s.nearest);
    if (origin) fact('起点から', origin.name + 'から直線 ' + kmText(km(s)));
    const ln = add(box, 'p', null, 'links');
    linkTo(ln, 'Googleマップで場所を見る', s.googleSource || gURL('search', s));
    linkTo(ln, '公共交通の経路', gURL('dir', s, 'transit'));
    linkTo(ln, '学校の公式サイト', d.url || s.url);
    linkTo(ln, '公式のアクセス案内', s.accessSource);
  }

  /* 出典 */
  add(box, 'h3', '出典と確認');
  add(box, 'p', '偏差値：' + (dv.value ?? '対象外') + '（' + dv.label + '）');
  const sl = add(box, 'p', null, 'links');
  linkTo(sl, '偏差値の資料', dv.source);
  if (s) for (const [u, t] of [[s.addrSource, '公式の住所'], [s.coordSource, '座標'], [s.checkSource, '位置の照合'], [s.railSource, '鉄道路線'], [s.bikeSource, '自転車通学'], [s.busSource, 'バス'], [s.busTimeSource, 'バスの時刻'], [s.walkSource, '徒歩'], [s.nearestSource, '駅の地理データ']]) linkTo(sl, t, u);
  add(box, 'small', '情報確認日：' + dateChecked + (s?.googleVerified ? '　Googleマップの地点と照合済み' : ''));
  add(box, 'p', '過去の参考S値は、県が公表した合格最低点ではありません。年度や配点が変わるため、目安は合格を保証しません。出願の前に、県と学校の資料で確認してください。', 'dnote');

  const fav = $('favBtn');
  const favText = () => { fav.textContent = selected.has(r[0]) ? '★ 候補から外す' : '☆ 候補に追加'; fav.setAttribute('aria-pressed', selected.has(r[0])); };
  favText();
  fav.onclick = () => { toggleFav(r[0]); favText(); };
  if (!dlg.open) dlg.showModal();
  box.scrollTop = 0; dlg.scrollTop = 0;
  if (stage) { const e = box.querySelector('input[data-stage="' + stage + '"]'); if (e) { e.focus({preventScroll: true}); e.scrollIntoView({block: 'center'}); } }
}
