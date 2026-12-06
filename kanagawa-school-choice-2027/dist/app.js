'use strict';
/* 早見表：記入欄・分布・表 */
const scores = {"鶴見|－": 54, "港北|－": 57, "岸根|－": 52, "横浜翠嵐|－": 72, "城郷|－": 49, "神奈川総合|個性化コース": 66, "神奈川総合|国際文化コース": 64, "新羽|－": 43, "東|－": 59, "川和|－": 67, "市ケ尾|－": 61, "霧が丘|－": 48, "白山|－": 41, "荏田|－": 50, "新栄|－": 44, "元石川|－": 55, "希望ケ丘|－": 65, "二俣川|－": 45, "横浜緑園|－": 43, "松陽|－": 57, "横浜瀬谷|－": 52, "横浜平沼|－": 63, "光陵|－": 64, "保土ケ谷|－": 42, "上矢部|－": 43, "舞岡|－": 47, "桜丘|－": 61, "戸塚|一般コース": 58, "横浜清陵|－": 51, "横浜栄|－": 56, "柏陽|－": 69, "金井|－": 50, "横浜南陵|－": 46, "横浜緑ケ丘|－": 68, "横浜立野|－": 48, "横浜氷取沢|－": 51, "金沢|－": 62, "川崎|－": 47, "新城|－": 63, "住吉|－": 53, "大師|－": 38, "幸|－": 46, "橘|－": 57, "多摩|－": 67, "生田東|－": 43, "生田|－": 57, "川崎北|－": 45, "百合丘|－": 46, "菅|－": 39, "麻生|－": 47, "高津|－": 51, "上溝|－": 50, "相模原|－": 65, "上鶴間|－": 42, "麻溝台|－": 56, "相模原城山|－": 42, "上溝南|－": 52, "橋本|－": 50, "相模田名|－": 43, "相模原弥栄|－": 59, "津久井|－": 37, "横須賀|－": 64, "横須賀大津|－": 54, "追浜|－": 59, "津久井浜|－": 47, "逗子葉山|－": 45, "三浦初声|－": 41, "鎌倉|－": 64, "七里ガ浜|－": 58, "大船|－": 56, "湘南|－": 71, "藤沢西|－": 55, "湘南台|－": 54, "鶴嶺|－": 52, "茅ケ崎|－": 50, "茅ケ崎北陵|－": 61, "茅ケ崎西浜|－": 43, "寒川|－": 37, "平塚江南|－": 62, "高浜|－": 43, "平塚湘風|－": 39, "大磯|－": 52, "二宮|－": 40, "秦野|－": 55, "秦野曽屋|－": 44, "伊志田|－": 52, "伊勢原|－": 47, "小田原|－": 64, "西湘|－": 52, "厚木|－": 67, "厚木王子|－": 52, "厚木清南|－": 40, "厚木北|－": 43, "厚木西|－": 47, "海老名|－": 61, "有馬|－": 48, "愛川|－": 37, "大和|－": 65, "大和南|－": 42, "大和西|－": 52, "座間|－": 58, "綾瀬|－": 44, "綾瀬西|－": 39};
const ratio = r => r[2] / r[3];
const norm = s => s.normalize('NFKC').replace(/[ケヶが]/g, 'ケ').replace(/高校|高等学校|\s/g, '');
const score = r => deviation(r).value;
const ORDER = new Map(data.map((r, i) => [rid(r), i]));
const FAV = 'k2027-favs', PROFILE = 'k27-profile-v2', EXAMPLE = {grade: 100, att: 20, special: 60};

let selected = new Set(Array.isArray(load(FAV, null)) ? load(FAV, []) : []);
let compare = false, shown = [], sortKey = 'dev', sortDir = -1, band = null, distStage = 1, example = false;

/* 表の列 */
const COLS = [
  {key: 'name', v: r => r[0], dir: 1},
  {key: 'p1', v: r => points(r, 1), dir: 1},
  {key: 'p2', v: r => points(r, 2), dir: 1},
  {key: 'dev', v: r => score(r), dir: -1},
  {key: 'ratio', v: r => ratio(r), dir: -1},
  {key: 'hope', v: r => r[2], dir: -1},
  {key: 'cap', v: r => r[3], dir: -1},
  {key: 'area', v: r => campuses[r[0]].area || null, dir: 1},
  {key: 'station', v: r => campuses[r[0]].station || null, dir: 1},
  {key: 'km', v: r => km(campuses[r[0]]), dir: 1},
  {key: 'order', v: r => ORDER.get(rid(r)), dir: 1},
];
function cmp(a, b) {
  const c = COLS.find(x => x.key === sortKey), x = c.v(a), y = c.v(b), o = ORDER.get(rid(a)) - ORDER.get(rid(b));
  if (x == null || y == null) return x == null && y == null ? o : x == null ? 1 : -1;
  return (typeof x === 'string' ? x.localeCompare(y, 'ja') : x - y) * sortDir || o;
}

/* 当日点の分布（500点満点にそろえて数える） */
const BANDS = [[0, 250, '250点以下'], [251, 300, '251〜300点'], [301, 350, '301〜350点'], [351, 400, '351〜400点'], [401, 450, '401〜450点'], [451, 500, '451〜500点'], [501, Infinity, '500点でも届かない']];
const on500 = c => Math.ceil(c.p * 500 / c.raw);
function matchBand(r) {
  if (!band) return true;
  const c = calc(r, band.stage);
  return c.p != null && on500(c) >= BANDS[band.i][0] && on500(c) <= BANDS[band.i][1];
}
function drawDist() {
  const box = $('bars'), cnt = BANDS.map(() => 0), rest = {special: 0, extra: 0, input: 0, na: 0};
  for (const r of data) { const c = calc(r, distStage); if (c.p != null) cnt[BANDS.findIndex(([lo, hi]) => on500(c) >= lo && on500(c) <= hi)]++; else rest[c.kind]++; }
  const max = Math.max(1, ...cnt);
  box.replaceChildren();
  BANDS.forEach(([, , t], i) => {
    const b = add(box, 'button', null, 'bar' + (i === BANDS.length - 1 ? ' over' : '') + (cnt[i] ? '' : ' zero'));
    b.type = 'button';
    b.setAttribute('aria-pressed', band && band.stage === distStage && band.i === i ? 'true' : 'false');
    b.setAttribute('aria-label', t + '：' + cnt[i] + '件。押すと早見表をこの範囲に絞ります');
    add(b, 'span', t, 'lbl');
    add(add(b, 'span', null, 'trk'), 'span', null, 'fil').style.width = (cnt[i] / max * 100) + '%';
    const n = add(b, 'span', String(cnt[i]), 'cnt'); add(n, 'small', '件');
    b.disabled = !cnt[i];
    b.onclick = () => { band = band && band.stage === distStage && band.i === i ? null : {stage: distStage, i}; drawDist(); render(); if (band) $('hayami').scrollIntoView({block: 'start'}); };
  });
  const p = $('distRest');
  p.replaceChildren();
  if (rest.input) { p.textContent = (distStage === 1 ? '内申点' : '態度点') + 'を記入すると、ここに分布が出ます。'; return; }
  if (rest.special) {
    p.append('特色検査の見込みが空欄のため、' + rest.special + '件はまだ数えていません。');
    const b = add(p, 'button', '見込みを記入する'); b.type = 'button'; b.onclick = () => { $('special').focus(); };
    p.append(' ');
  }
  if (rest.extra) p.append('重点化の条件が必要な学校が' + rest.extra + '件あります。');
  if (rest.na) p.append('新校と学力検査のない学校の' + rest.na + '件は対象外です。');
}

/* 表 */
function cellPt(td, r, i) {
  const c = calc(r, i);
  if (c.p != null) { td.append(ptNode(r, i)); return; }
  if (c.kind === 'special') { const b = add(td, 'button', '特色の見込みを記入', 'ask'); b.type = 'button'; b.onclick = () => { $('special').focus(); $('special').scrollIntoView({block: 'center'}); }; return; }
  if (c.kind === 'extra') { const b = add(td, 'button', '条件を入力', 'ask'); b.type = 'button'; b.onclick = () => details(r, i); return; }
  add(td, 'span', c.msg, 'msg');
}
function toggleFav(n) { selected.has(n) ? selected.delete(n) : selected.add(n); store(FAV, [...selected]); render(); }
/* 候補の学校（☆を付けた学校）を記入欄の横に並べる */
function drawCands() {
  const box = $('cands'), rows = data.filter(r => selected.has(r[0])).sort((a, b) => (score(b) ?? -1) - (score(a) ?? -1));
  box.replaceChildren();
  const h = add(box, 'h3', '候補の学校');
  if (!rows.length) { add(box, 'p', '早見表の ☆ を押すと、候補の学校がここに並び、点数を変えるたびに目安が更新されます。', 'cand-empty'); return; }
  add(h, 'small', rows.length + '件');
  const t = add(add(box, 'div', null, 'scroll'), 'table', null, 'cand'), hr = t.createTHead().insertRow();
  for (const x of ['学校', '第1次', '第2次', '偏差値', '倍率']) add(hr, 'th', x).scope = 'col';
  const tb = t.createTBody();
  for (const r of rows) {
    const tr = tb.insertRow(), n = tr.insertCell(), b = add(n, 'button', r[0] + (r[1] === '－' ? '' : '（' + r[1].replace('コース', '') + '）'), 'sname');
    b.type = 'button'; b.onclick = () => details(r);
    for (const i of [1, 2]) { const c = calc(r, i), td = tr.insertCell(); if (c.p != null) td.append(ptNode(r, i)); else add(td, 'span', c.msg, 'msg'); }
    tr.insertCell().textContent = score(r) ?? '—';
    tr.insertCell().textContent = ratio(r).toFixed(2);
  }
}
function render() {
  const q = norm($('q').value);
  shown = data.filter(r => norm(r[0]).includes(q) && (!compare || selected.has(r[0])) && matchAtlas(r) && matchBand(r));
  shown.sort(cmp);
  for (const th of document.querySelectorAll('.hy th[data-key]')) {
    const k = th.dataset.key, onKey = k === sortKey;
    th.setAttribute('aria-sort', onKey ? (sortDir === 1 ? 'ascending' : 'descending') : 'none');
    th.querySelector('button').dataset.mark = onKey ? (sortDir === 1 ? '▲' : '▼') : '';
  }
  $('sortSel').value = sortKey + ':' + sortDir;
  if ($('sortSel').value !== sortKey + ':' + sortDir) $('sortSel').value = 'custom';
  const tb = $('rows');
  tb.replaceChildren();
  for (const r of shown) {
    const tr = tb.insertRow(), s = campuses[r[0]];
    tr.dataset.school = r[0];
    if (activeCampus === r[0]) tr.className = 'chosen';
    const nc = tr.insertCell(); nc.className = 'c-name';
    const st = add(nc, 'button', selected.has(r[0]) ? '★' : '☆', 'star');
    st.type = 'button'; st.setAttribute('aria-pressed', selected.has(r[0])); st.setAttribute('aria-label', r[0] + 'を候補に' + (selected.has(r[0]) ? '入れています' : '入れる'));
    st.onclick = () => toggleFav(r[0]);
    const nm = add(nc, 'button', r[0], 'sname'); nm.type = 'button';
    nm.onclick = () => { selectCampus(r[0]); details(r); };
    if (r[1] !== '－') add(nc, 'span', r[1], 'course');
    add(nc, 'span', s.area, 'aream');
    const dv = deviation(r), dvTxt = (dv.value ?? '対象外') + (dv.label.includes('別基準') ? '※' : '');
    add(nc, 'span', '偏差値 ' + dvTxt, 'dvm num');
    for (const i of [1, 2]) { const td = tr.insertCell(); td.className = 'c-p' + i; td.dataset.l = '第' + i + '次'; cellPt(td, r, i); }
    const d = tr.insertCell(); d.className = 'c-dev dv'; d.dataset.l = '偏差値'; d.textContent = dv.value ?? '対象外'; if (dv.label.includes('別基準')) add(d, 'sup', '※');
    const ra = tr.insertCell(); ra.className = 'c-ratio'; ra.dataset.l = '希望倍率'; add(ra, 'b', ratio(r).toFixed(2));
    const ho = tr.insertCell(); ho.className = 'c-hope num'; ho.dataset.l = '希望者'; ho.textContent = r[2].toLocaleString('ja-JP');
    const ca = tr.insertCell(); ca.className = 'c-cap num'; ca.dataset.l = '定員'; ca.textContent = r[3].toLocaleString('ja-JP');
    for (const [k, t] of EXT) {
      const td = tr.insertCell(); td.className = 'c-ext' + (k === 'km' ? ' num' : ''); td.dataset.l = t; td.dataset.k = k; td.hidden = !showExt.includes(k);
      td.textContent = k === 'km' ? kmText(km(s)) : (k === 'area' ? s.area : s.station) || U;
    }
  }
  if (!shown.length) { const td = tb.insertRow().insertCell(); td.colSpan = 10; td.className = 'empty'; td.textContent = '条件に合う学校がありません。絞り込みや検索の言葉を外してみてください。'; }
  $('status').textContent = shown.length === data.length ? '全' + data.length + '件（学校・コース別）' : data.length + '件中 ' + shown.length + '件を表示';
  const chips = $('chips');
  chips.replaceChildren();
  if (band) { const c = add(chips, 'span', '第' + band.stage + '次の当日点が ' + BANDS[band.i][2] + ' の学校', 'chip'); const x = add(c, 'button', '解除'); x.type = 'button'; x.onclick = () => { band = null; drawDist(); render(); }; }
  if (compare) { const c = add(chips, 'span', '★ 候補だけ表示中', 'chip'); const x = add(c, 'button', '解除'); x.type = 'button'; x.onclick = () => { compare = false; $('mode').setAttribute('aria-pressed', 'false'); render(); }; }
  drawCands();
  refreshAtlas();
}

/* 記入欄：数字を塗る列と、手書き風の数字枠。入力欄が本体で、塗る列はタップ用の別の入り口 */
const MARKS = {grade: {max: 135, digits: 3}, att: {max: 27, digits: 2}};
const SETTINGS = 'k27-settings-v1';
function marksFor(key) {
  const {max, digits} = MARKS[key], input = $(key), box = document.querySelector('.mark[data-key="' + key + '"]');
  const cells = [...box.querySelectorAll('.write span')], cols = [], wrap = box.querySelector('.bubbles');
  const digitsOf = () => { const v = input.value.replace(/\D/g, ''); return v ? [...v.padStart(digits, '0').slice(-digits)].map(Number) : Array(digits).fill(null); };
  for (let c = 0; c < digits; c++) {
    const col = add(wrap, 'div', null, 'col'), limit = c === 0 ? Math.floor(max / 10 ** (digits - 1)) : 9, btns = [];
    add(col, 'b', ['百', '十', '一'].slice(3 - digits)[c]);
    for (let d = 0; d <= 9; d++) {
      const b = add(col, 'button', null, 'bub' + (d > limit ? ' gap' : ''));
      b.type = 'button'; b.tabIndex = -1; b.dataset.d = d;
      b.onclick = () => {
        const cur = example ? Array(digits).fill(null) : digitsOf();
        if (example) leaveExample();
        cur[c] = cur[c] === d ? null : d;
        input.value = cur.every(x => x == null) ? '' : String(Number(cur.map(x => x ?? 0).join('')));
        sync(); changed();
      };
      btns.push(b);
    }
    cols.push(btns);
  }
  const sync = () => {
    const v = input.value, n = v === '' ? null : Number(v), bad = n != null && n > max;
    const s = v === '' ? '' : v.padStart(digits, ' ');
    cells.forEach((c, i) => { c.textContent = (s[i] || '').trim(); });
    const ds = v === '' ? Array(digits).fill(null) : [...v.padStart(digits, '0')].map(Number);
    cols.forEach((btns, i) => btns.forEach((b, d) => b.classList.toggle('on', ds[i] === d)));
    box.querySelector('.write').classList.toggle('bad', bad);
    input.setAttribute('aria-invalid', bad);
    profile[key] = n == null || bad ? null : n;
    $(key + '-err').hidden = !bad;
  };
  input.addEventListener('focus', () => { if (example) { leaveExample(); sync(); changed(); } });
  input.addEventListener('input', () => { input.value = input.value.normalize('NFKC').replace(/\D/g, '').slice(0, digits); sync(); changed(); });
  return sync;
}
const syncers = {};
const savedText = () => profile.grade == null && profile.att == null ? '内申点と態度点を記入してください。' : 'この端末にだけ保存しています（送信はしません）。';
function setExample(on) {
  example = on;
  $('profile').classList.toggle('example', on);
  $('stamp').hidden = !on; $('mine').hidden = !on; $('clear').hidden = on;
  $('saved').textContent = on ? '記入例（内申100・態度20）で表示しています。' : savedText();
}
function leaveExample(focusKey) {
  example = false;
  for (const k of Object.keys(MARKS)) { $(k).value = ''; syncers[k]?.(); }
  setExample(false);
  if (focusKey) $(focusKey).focus();
}
function changed() {
  if (!example) { store(PROFILE, {grade: profile.grade, att: profile.att}); $('saved').textContent = savedText(); }
  store(SETTINGS, {special: profile.special, equal: profile.equal});
  drawDist(); render();
}
function setupSheet() {
  const saved = load(PROFILE, null), old = load('k27-profile-v1', null), st = load(SETTINGS, null);
  const nOrNull = v => v === '' || v == null || !Number.isFinite(Number(v)) ? null : Number(v);
  if (saved) Object.assign(profile, {grade: nOrNull(saved.grade), att: nOrNull(saved.att)});
  else if (old && (old.grade || old.att)) Object.assign(profile, {grade: nOrNull(old.grade), att: nOrNull(old.att)});
  else { Object.assign(profile, {grade: EXAMPLE.grade, att: EXAMPLE.att}); example = true; }
  Object.assign(profile, st ? {special: nOrNull(st.special), equal: st.equal !== false} : {special: EXAMPLE.special, equal: true});
  $('grade').value = profile.grade ?? ''; $('att').value = profile.att ?? '';
  $('special').value = profile.special ?? ''; $('equal').checked = profile.equal;
  for (const k of Object.keys(MARKS)) { syncers[k] = marksFor(k); syncers[k](); }
  setExample(example);
  $('mine').onclick = () => leaveExample('grade');
  $('clear').onclick = () => { for (const k of Object.keys(MARKS)) { $(k).value = ''; syncers[k](); } changed(); $('grade').focus(); };
  $('special').addEventListener('input', () => {
    const e = $('special'), v = e.value.normalize('NFKC').trim(), n = Number(v), bad = v !== '' && !(Number.isFinite(n) && n >= 0 && n <= 100);
    e.setAttribute('aria-invalid', bad); $('special-err').hidden = !bad;
    profile.special = v === '' || bad ? null : n;
    changed();
  });
  $('equal').onchange = () => { profile.equal = $('equal').checked; changed(); };
  $('profile').addEventListener('submit', e => { e.preventDefault(); $('hayami').scrollIntoView({block: 'start'}); });
}

/* 並べ替え・検索・表示切り替え */
function setupList() {
  for (const th of document.querySelectorAll('.hy th[data-key]')) th.querySelector('button').onclick = () => {
    const k = th.dataset.key;
    if (k === sortKey) sortDir = -sortDir; else { sortKey = k; sortDir = COLS.find(c => c.key === k).dir; }
    render();
  };
  $('sortSel').onchange = () => { const [k, d] = $('sortSel').value.split(':'); sortKey = k; sortDir = Number(d); render(); };
  $('q').addEventListener('input', render);
  $('mode').onclick = () => { compare = !compare; $('mode').setAttribute('aria-pressed', compare); render(); };
  for (const b of document.querySelectorAll('.seg button')) b.onclick = () => {
    distStage = Number(b.dataset.stage);
    for (const x of document.querySelectorAll('.seg button')) x.setAttribute('aria-pressed', x === b);
    drawDist();
  };
  const dlg = $('school');
  $('dlgClose').onclick = () => dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
}

setupSheet();
setupAtlas();
setupList();
drawDist();
setView(window.matchMedia('(min-width:1100px)').matches ? 'both' : 'list');
render();
