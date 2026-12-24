// Small DOM / data helpers shared by all views.
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** h('div.card#x', {onclick, class, dataset, ...}, ...children) */
export function h(tag, attrs, ...children) {
  if (attrs == null || typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs)) {
    if (attrs != null) children.unshift(attrs);
    attrs = {};
  }
  const m = tag.match(/^([a-z0-9-]+)?((?:[.#][\w-]+)*)$/i);
  const node = document.createElement(m[1] || 'div');
  for (const part of (m[2] || '').match(/[.#][\w-]+/g) || []) {
    if (part[0] === '.') node.classList.add(part.slice(1)); else node.id = part.slice(1);
  }
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (k === 'class') String(v).split(/\s+/).filter(Boolean).forEach(c => node.classList.add(c));
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
    else if (k === 'html') node.innerHTML = v;
    else if (k in node && typeof v !== 'string') node[k] = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  append(node, children);
  return node;
}
function append(node, children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    if (c instanceof Node) { node.append(c); continue; }
    // Leading media symbols in buttons become icons: phones may draw the characters as emoji.
    const g = node.tagName === 'BUTTON' && /^([▶⏸■●✕]) ?([^]*)$/.exec(String(c));
    if (g) node.append(icon(GLYPHS[g[1]]), g[2]); else node.append(String(c));
  }
}

const GLYPHS = { '▶': 'play', '⏸': 'pause', '■': 'stop', '●': 'rec', '✕': 'close' };
/** Replace a button's label, with the same symbol handling as h(). */
export function setLabel(node, text) { node.replaceChildren(); append(node, [text]); }

export function fmtTime(sec, digits = 0) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  const ss = digits ? s.toFixed(digits).padStart(3 + digits, '0') : String(Math.floor(s)).padStart(2, '0');
  return `${m}:${ss}`;
}
export function fmtDuration(sec) {
  sec = Math.round(sec || 0);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h) return `${h}時間${m}分`;
  if (m) return `${m}分${s ? s + '秒' : ''}`;
  return `${s}秒`;
}
export function fmtDate(ts, withTime = true) {
  const d = new Date(ts);
  const p = n => String(n).padStart(2, '0');
  const date = `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())}`;
  return withTime ? `${date} ${p(d.getHours())}:${p(d.getMinutes())}` : date;
}
export function todayKey(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export const uid = (prefix = '') =>
  prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function blobToBase64(blob) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] || '');
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });
}
export function base64ToBlob(b64, type = 'application/octet-stream') {
  const bin = atob(b64);
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return new Blob([buf], { type });
}
export function extForMime(mime = '') {
  if (mime.includes('mp4') || mime.includes('m4a') || mime.includes('aac')) return 'm4a';
  if (mime.includes('webm')) return 'webm';
  if (mime.includes('ogg')) return 'ogg';
  if (mime.includes('mpeg') || mime.includes('mp3')) return 'mp3';
  if (mime.includes('wav')) return 'wav';
  return 'audio';
}
export function safeName(s) {
  return String(s || 'file').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 60);
}

/** Save or share a file. On iPhone the share sheet lets the user save to Files / AirDrop / mail. */
export async function saveFile(blob, filename, { preferShare = false } = {}) {
  const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
  if (preferShare && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return 'shared'; }
    catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
  }
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: filename, style: { display: 'none' } });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 4000);
  return 'downloaded';
}

export function pickFile(accept) {
  return new Promise(res => {
    const input = h('input', { type: 'file', accept, style: { display: 'none' } });
    input.addEventListener('change', () => { res(input.files[0] || null); input.remove(); });
    document.body.append(input);
    input.click();
  });
}
export function readText(file) { return file.text(); }

let toastTimer;
export function toast(msg, ms = 2600) {
  let t = $('#toast');
  if (!t) { t = h('div#toast', { role: 'status', 'aria-live': 'polite' }); document.body.append(t); }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

export function confirmDialog(message, okLabel = 'OK') {
  return new Promise(res => {
    const before = document.activeElement;
    const close = v => { document.removeEventListener('keydown', onKey); dlg.remove(); if (before && before.focus) before.focus(); res(v); };
    const onKey = e => { if (e.key === 'Escape') close(false); };
    document.addEventListener('keydown', onKey);
    const dlg = h('div.modal', { role: 'dialog', 'aria-modal': 'true' },
      h('div.modal-box',
        h('p', message),
        h('div.row.end',
          h('button.btn', { onclick: () => close(false) }, 'キャンセル'),
          h('button.btn.primary', { onclick: () => close(true) }, okLabel))));
    document.body.append(dlg);
    dlg.querySelector('button').focus();
  });
}

// Keep the screen on during hands-free practice (ignored where unsupported).
let wake = null, wakeWanted = false;
export async function keepAwake(on) {
  wakeWanted = on;
  try {
    if (on && !wake && navigator.wakeLock) {
      const w = await navigator.wakeLock.request('screen');
      if (!wakeWanted || wake) { w.release(); return; }
      wake = w;
      w.addEventListener('release', () => { if (wake === w) wake = null; });
    } else if (!on && wake) { const w = wake; wake = null; await w.release(); }
  } catch (_) { /* unsupported or denied */ }
}

const ICONS = {
  play: '<path class="f" d="M8 5.6v12.8a.9.9 0 0 0 1.4.75l9.6-6.4a.9.9 0 0 0 0-1.5L9.4 4.85A.9.9 0 0 0 8 5.6z"/>',
  pause: '<rect class="f" x="6.5" y="5" width="4" height="14" rx="1.2"/><rect class="f" x="13.5" y="5" width="4" height="14" rx="1.2"/>',
  stop: '<rect class="f" x="6" y="6" width="12" height="12" rx="2"/>',
  rec: '<circle class="f" cx="12" cy="12" r="5.5"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  star: '<path d="M12 4l2.45 5.1 5.55.75-4.05 3.9 1 5.55L12 16.6l-4.95 2.7 1-5.55L4 9.85l5.55-.75z"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 21H20v-3"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
  chart: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  prev: '<path d="M7 5v14M18 6l-8 6 8 6z"/>',
  next: '<path d="M17 5v14M6 6l8 6-8 6z"/>',
  loop: '<path d="M17 2.5l3 3-3 3M4 11V9.5a4 4 0 0 1 4-4h12M7 21.5l-3-3 3-3M20 13v1.5a4 4 0 0 1-4 4H4"/>',
  flag: '<path d="M6 21V4h12l-3 4.5L18 13H6"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
};
export function icon(name) {
  return h('span.ic', { 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>` });
}

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const sleep = ms => new Promise(r => setTimeout(r, ms));
