'use strict';
/* 地図・通学の起点・絞り込み・CSV */
const U = '未確認', dateChecked = '2026-12-06';
let origin = null, atlasView = 'list', activeCampus = '', map = null, layer = null, startMark = null, ring = null, pickMode = false, prevSig = '', tilesError = false, openName = '';
{ const o = load('k27-origin-3', null); if (o && Number.isFinite(o.lat) && Number.isFinite(o.lon) && o.name) origin = o; }

const coord = s => Number.isFinite(s?.lat) && Number.isFinite(s?.lon) && Math.abs(s.lat) <= 85 && Math.abs(s.lon) <= 180;
function km(s) {
  if (!origin || !coord(s)) return null;
  const rad = Math.PI / 180, phi = (s.lat - origin.lat) * rad, lam = (s.lon - origin.lon) * rad;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(Math.sin(phi / 2) ** 2 + Math.cos(origin.lat * rad) * Math.cos(s.lat * rad) * Math.sin(lam / 2) ** 2)));
}
const kmText = v => v == null ? '—' : v.toFixed(1) + ' km';
const numIn = id => { const v = $(id)?.value.trim(); return v ? Number(v.normalize('NFKC')) : null; };

function matchAtlas(r) {
  const s = campuses[r[0]], a = $('area').value, rad = Number($('radius').value);
  if (a && s.area !== a) return false;
  if (rad && origin && (km(s) == null || km(s) > rad)) return false;
  return [['devMin', score(r), 1], ['devMax', score(r), -1], ['capMin', r[3], 1], ['score1', points(r, 1), -1], ['score2', points(r, 2), -1]]
    .every(([id, v, dir]) => { const t = numIn(id); return t == null || !Number.isFinite(t) || (v != null && (v - t) * dir >= 0); });
}

function destination(s) { return s.formal + ' 神奈川県' + s.address; }
function gURL(action, s, mode) {
  const u = new URL('https://www.google.com/maps/' + action + '/');
  u.searchParams.set('api', '1');
  if (action === 'search') u.searchParams.set('query', destination(s));
  else { if (origin) u.searchParams.set('origin', origin.lat + ',' + origin.lon); u.searchParams.set('destination', destination(s)); u.searchParams.set('travelmode', mode); }
  return u.href;
}

/* 通学の起点 */
function originText() {
  $('originLine').hidden = !origin;
  if (origin) $('originLine').textContent = '起点：' + origin.name + '（各校までの直線距離。実際の通学経路の長さとは違います）';
  $('clearOrigin').hidden = !origin;
  $('radius').disabled = !origin;
  $('radiusHint').hidden = !!origin;
  const opt = $('sortSel').querySelector('option[value="km:1"]'); if (opt) opt.disabled = !origin;
}
function setOrigin(o) {
  origin = o; pickMode = false;
  $('originMsg').textContent = store('k27-origin-3', o) ? '起点をこの端末に保存しました。' : '起点を変えました（保存はできませんでした）。';
  if (!showExt.includes('km')) { showExt.push('km'); store('k27-cols-v2', showExt); syncColBoxes(); }
  originText(); drawOrigin(); render();
}
function clearOrigin() {
  origin = null; try { localStorage.removeItem('k27-origin-3'); } catch {}
  $('radius').value = ''; $('originMsg').textContent = '起点を消しました。';
  if (sortKey === 'km') { sortKey = 'dev'; sortDir = -1; }
  originText(); drawOrigin(); render();
}
function drawOrigin() {
  if (!map) return;
  startMark?.remove(); ring?.remove(); startMark = ring = null;
  if (!origin) return;
  startMark = L.circleMarker([origin.lat, origin.lon], {radius: 8, color: '#1d1f21', weight: 2, fillColor: '#fff', fillOpacity: 1}).addTo(map).bindTooltip(mk('span', '起点：' + origin.name));
  const radius = Number($('radius').value);
  if (radius) ring = L.circle([origin.lat, origin.lon], {radius: radius * 1000, weight: 1.5, color: '#c42b22', dashArray: '6 6', fillOpacity: 0.03, interactive: false}).addTo(map);
}
function pickAt(lat, lon) { setOrigin({lat, lon, name: '地図で指定した地点'}); $('pick').setAttribute('aria-pressed', 'false'); }
async function searchOrigin() {
  const q = $('originName').value.trim().normalize('NFKC'), p = $('geoResults');
  p.replaceChildren();
  if (!q) { $('originName').focus(); return; }
  const key = q.replace(/駅$/, '');
  const hits = stationsGeo.filter(x => x[0].replace(/駅$/, '').includes(key))
    .sort((a, b) => Number(b[0].replace(/駅$/, '') === key) - Number(a[0].replace(/駅$/, '') === key) || a[0].length - b[0].length);
  if (hits.length) {
    for (const [name, line, lat, lon] of hits.slice(0, 12)) {
      const b = add(p, 'button', name + '（' + line + '）', 'btn'); b.type = 'button';
      b.onclick = () => { setOrigin({name, lat, lon}); p.replaceChildren(); };
    }
    return;
  }
  add(p, 'small', '駅名に見つからないので、住所として国土地理院で検索しています…');
  try {
    const res = await fetch('https://msearch.gsi.go.jp/address-search/AddressSearch?q=' + encodeURIComponent(q), {signal: AbortSignal.timeout(8000)});
    if (!res.ok) throw Error();
    const arr = await res.json();
    p.replaceChildren();
    for (const e of arr.slice(0, 10)) {
      const [lon, lat] = e.geometry.coordinates, n = e.properties.title;
      if (!coord({lat, lon})) continue;
      const b = add(p, 'button', n, 'btn'); b.type = 'button';
      b.onclick = () => { setOrigin({name: n, lat, lon}); p.replaceChildren(); };
    }
    if (!p.childElementCount) throw Error();
  } catch { p.replaceChildren(); add(p, 'small', '候補が見つかりませんでした。駅名を短くするか、「地図で指定」を使ってください。'); }
}

/* 地図（表示するときに初めて作る） */
const PIN = [[65, '#141517', '#fff'], [60, '#3b3d42', '#fff'], [55, '#5f6267', '#fff'], [50, '#8a8d92', '#fff'], [45, '#c3c5c9', '#141517'], [-Infinity, '#e6e7e9', '#141517']];
const pinColor = r => { const v = score(r); if (v == null) return ['#fff', '#55585d']; const p = PIN.find(x => v >= x[0]); return [p[1], p[2]]; };
function setupMap() {
  if (map || typeof L === 'undefined') return;
  map = L.map('map', {zoomControl: true, scrollWheelZoom: false, zoomAnimation: false, markerZoomAnimation: false}).setView([35.42, 139.42], 10);
  L.polyline(railway, {color: '#6b6e73', weight: 1.2, opacity: .6, interactive: false, attribution: '<a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html" target="_blank" rel="noopener">鉄道：国土数値情報（加工）</a>'}).addTo(map);
  const tiles = L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png', {minZoom: 5, maxZoom: 18, attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">出典：国土地理院（淡色地図）</a>'}).addTo(map);
  tiles.on('tileerror', () => { if (!tilesError) { tilesError = true; paint(false); } });
  layer = L.layerGroup().addTo(map);
  map.on('click', e => { if (pickMode) pickAt(e.latlng.lat, e.latlng.lng); });
  map.on('zoomend resize', () => paint(false));
  map.on('popupclose', () => { openName = ''; });
  drawOrigin();
}
function schoolGroups() { const g = new Map(); for (const r of shown) { if (!g.has(r[0])) g.set(r[0], []); g.get(r[0]).push(r); } return g; }
function paint(fit = false) {
  if (!map || atlasView === 'list') return;
  const groups = schoolGroups(), names = [...groups.keys()].filter(n => coord(campuses[n]));
  if (fit && names.length) map.fitBounds(L.latLngBounds(names.map(n => [campuses[n].lat, campuses[n].lon])), {padding: [30, 30], maxZoom: 14, animate: false});
  layer.clearLayers();
  const piles = new Map(), z = map.getZoom(), pin = $('pinType').value;
  for (const n of names) {
    const p = map.project([campuses[n].lat, campuses[n].lon], z), key = z >= 15 || activeCampus === n ? 's' + n : Math.floor(p.x / 56) + '_' + Math.floor(p.y / 44);
    if (!piles.has(key)) piles.set(key, []);
    piles.get(key).push(n);
  }
  for (const ns of piles.values()) {
    const n = ns[0], rs = groups.get(n), many = ns.length > 1;
    const lat = ns.reduce((a, k) => a + campuses[k].lat, 0) / ns.length, lon = ns.reduce((a, k) => a + campuses[k].lon, 0) / ns.length;
    const text = many ? String(ns.length) : ({name: n, dev: rs.map(x => score(x) ?? '—').join('/'), one: rs.map(x => (calc(x, 1).p != null ? calc(x, 1).p : '—')).join('/'), two: rs.map(x => (calc(x, 2).p != null ? calc(x, 2).p : '—')).join('/'), distance: kmText(km(campuses[n]))})[pin];
    const sp = mk('span', text);
    if (!many) { const [bg, fg] = pinColor(rs[0]); sp.style.background = bg; sp.style.color = fg; }
    L.marker([lat, lon], {title: many ? ns.join('・') : n, icon: L.divIcon({className: 'pin' + (many ? ' group' : '') + (n === activeCampus && !many ? ' on' : '') + (!many && selected.has(n) ? ' fav' : ''), html: sp, iconSize: null, iconAnchor: [12, 12]})})
      .addTo(layer).on('click', () => {
        if (pickMode) { pickAt(lat, lon); return; }
        if (many) { map.fitBounds(ns.map(k => [campuses[k].lat, campuses[k].lon]), {padding: [40, 40], maxZoom: 16}); return; }
        selectCampus(n); popup(n);
      });
  }
  $('mapstatus').textContent = '表示中 ' + groups.size + '校。数字だけの白い丸は、近くの学校のまとまりです。' + (tilesError ? '背景の地図を読み込めませんでした。場所は学校の詳細からGoogleマップで確認できます。' : '');
}
function infoBox(n) {
  const s = campuses[n], d = mk('div');
  add(d, 'span', n + '高校', 'pop-name');
  add(d, 'div', s.address, 'pop-row');
  add(d, 'div', '利用駅：' + (s.station || U) + (origin ? '　起点から直線 ' + kmText(km(s)) : ''), 'pop-row');
  for (const r of data.filter(x => x[0] === n)) {
    const c1 = calc(r, 1), c2 = calc(r, 2);
    add(d, 'div', (r[1] === '－' ? '普通科' : r[1]) + '　偏差値 ' + (score(r) ?? '—') + '　第1次 ' + c1.msg + '　第2次 ' + c2.msg, 'pop-row');
  }
  const b1 = add(d, 'button', '詳しく見る', 'btn'); b1.type = 'button'; b1.onclick = () => details(data.find(x => x[0] === n));
  const b2 = add(d, 'button', selected.has(n) ? '★ 候補から外す' : '☆ 候補に追加', 'btn'); b2.type = 'button';
  b2.onclick = () => { toggleFav(n); if (schoolGroups().has(n)) popup(n); else map.closePopup(); };
  return d;
}
function popup(n) { const s = campuses[n]; openName = n; L.popup({maxWidth: 320}).setLatLng([s.lat, s.lon]).setContent(infoBox(n)).openOn(map); }
function refreshAtlas() {
  const sig = [...schoolGroups().keys()].sort().join('|');
  if (map && atlasView !== 'list') {
    paint(sig !== prevSig);
    if (openName && map._popup && schoolGroups().has(openName)) map._popup.setContent(infoBox(openName));
    else if (openName && !schoolGroups().has(openName)) map.closePopup();
  }
  prevSig = sig;
}
function selectCampus(n) {
  activeCampus = n;
  for (const tr of document.querySelectorAll('#rows tr')) tr.classList.toggle('chosen', tr.dataset.school === n);
  if (map && atlasView !== 'list' && coord(campuses[n])) { map.setView([campuses[n].lat, campuses[n].lon], Math.max(map.getZoom(), 14)); paint(false); }
}
function setView(v) {
  atlasView = v;
  $('mapsection').hidden = v === 'list';
  $('listWrap').hidden = v === 'map';
  $('listBody').classList.toggle('both', v === 'both');
  for (const b of document.querySelectorAll('.views .btn')) b.setAttribute('aria-pressed', b.dataset.view === v);
  if (v !== 'list') { setupMap(); requestAnimationFrame(() => { map.invalidateSize(); paint(true); }); }
}

/* CSV */
function downloadCSV(name, rows) {
  const csv = rows.map(row => row.map(v => '"' + String(v ?? '').replaceAll('"', '""') + '"').join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿', csv], {type: 'text/csv;charset=utf-8'}));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
const pairs = [['formal', '正式名'], ['zip', '郵便番号'], ['address', '住所'], ['area', '市区町村'], ['lat', '緯度'], ['lon', '経度'], ['station', '公式案内の利用駅'], ['lines', '鉄道路線'], ['stationWalk', '駅から徒歩'], ['others', 'その他の駅'], ['busStop', 'バス停'], ['busLine', 'バス路線'], ['busOperator', 'バス運行会社'], ['busWalk', 'バス停から徒歩'], ['bike', '自転車通学'], ['nearest', '地図上の最寄り駅'], ['nearestLine', '最寄り駅の路線']];
function csvFull() {
  downloadCSV('kanagawa-2027.csv', [
    ['学校', 'コース', '希望者数', '募集定員', '希望倍率', '偏差値（参考）', '偏差値の資料', '第1次 当日点の目安', '第2次 当日点の目安', ...pairs.map(x => x[1]), '起点', '起点からの直線距離km', '学校公式', 'Googleマップ', '住所の出典', '座標の出典', '交通の出典', '情報確認日'],
    ...shown.map(r => { const s = campuses[r[0]]; return [r[0], r[1], r[2], r[3], ratio(r).toFixed(2), score(r) ?? '対象外', deviation(r).source, label(r, 1), label(r, 2), ...pairs.map(([k]) => s[k] ?? U), origin?.name ?? '', km(s)?.toFixed(2) ?? '', rec(r).url || s.url, s.googleSource || gURL('search', s), s.addrSource, s.coordSource, s.accessSource, dateChecked]; })]);
}
function csvMap() {
  downloadCSV('kanagawa-schools-mymaps.csv', [['学校名', '住所', 'Latitude', 'Longitude', '利用駅', '学科・コース', '偏差値', '地図の出典'],
    ...[...schoolGroups()].map(([n, rs]) => { const s = campuses[n]; return [s.formal, s.address, s.lat, s.lon, s.station, rs.map(r => r[1] === '－' ? '普通科' : r[1]).join('／'), rs.map(r => score(r) ?? '').join('／'), s.coordSource]; })]);
}

/* 表示する列（地域・最寄り駅・起点からの距離） */
const EXT = [['area', '地域'], ['station', '利用駅'], ['km', '起点から']];
let showExt = load('k27-cols-v2', ['area']);
if (!Array.isArray(showExt)) showExt = ['area'];
function syncColBoxes() { for (const i of document.querySelectorAll('#colOpts input')) i.checked = showExt.includes(i.value); for (const th of document.querySelectorAll('th[data-ext]')) th.hidden = !showExt.includes(th.dataset.ext); }

function setupAtlas() {
  const areas = [...new Set(Object.values(campuses).map(s => s.area))].sort((a, b) => a.localeCompare(b, 'ja'));
  for (const a of areas) $('area').add(new Option(a, a));
  for (const id of ['area', 'radius', 'devMin', 'devMax', 'capMin', 'score1', 'score2']) $(id).addEventListener('input', () => { drawOrigin(); render(); });
  $('resetFilters').onclick = () => {
    $('q').value = '';
    for (const id of ['area', 'radius', 'devMin', 'devMax', 'capMin', 'score1', 'score2']) $(id).value = '';
    compare = false; $('mode').setAttribute('aria-pressed', 'false'); band = null; drawOrigin(); drawDist(); render();
  };
  for (const [k, t] of EXT) {
    const l = add($('colOpts'), 'label'), i = add(l, 'input');
    i.type = 'checkbox'; i.value = k; l.append(t);
    i.onchange = () => { showExt = i.checked ? [...new Set([...showExt, k])] : showExt.filter(v => v !== k); store('k27-cols-v2', showExt); syncColBoxes(); render(); };
  }
  syncColBoxes();
  $('csv').onclick = csvFull; $('mycsv').onclick = csvMap;
  $('geoSearch').onclick = searchOrigin;
  $('originName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); searchOrigin(); } });
  $('pick').onclick = () => { pickMode = true; $('pick').setAttribute('aria-pressed', 'true'); if (atlasView === 'list') setView('both'); $('originMsg').textContent = '地図の上で、起点にしたい場所を押してください。'; $('map').scrollIntoView({block: 'center'}); };
  $('clearOrigin').onclick = clearOrigin;
  for (const [v, t] of [['name', '学校名'], ['dev', '偏差値'], ['one', '第1次の当日点'], ['two', '第2次の当日点'], ['distance', '起点からの距離']]) $('pinType').add(new Option(t, v));
  $('pinType').onchange = () => paint(false);
  $('fitMap').onclick = () => paint(true);
  const wide = () => { const on = $('mapsection').classList.toggle('wideMap'); $('enlarge').textContent = on ? '全画面を終える' : '全画面'; requestAnimationFrame(() => { map.invalidateSize(); paint(true); }); };
  $('enlarge').onclick = wide;
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('mapsection').classList.contains('wideMap')) wide(); });
  for (const b of document.querySelectorAll('.views .btn')) b.onclick = () => setView(b.dataset.view);
  const legend = $('legend');
  ['65以上', '60〜64', '55〜59', '50〜54', '45〜49', '44以下'].forEach((t, i) => { const sp = add(legend, 'span'); add(sp, 'i').style.background = PIN[i][1]; sp.append(t); });
  { const sp = add(legend, 'span'); const ic = add(sp, 'i'); ic.style.background = '#fff'; sp.append('対象外'); }
  add(legend, 'span', '（偏差値。赤い縁は候補の学校）');
  originText();
}
