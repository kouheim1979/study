// Waveforms drawn from the real audio. The model voice is green, the learner's voice red.
import { h } from './util.js';

const PER_SEC = 20;
let bundled = null;
const cache = new Map();

function loadBundled() {
  if (!bundled) bundled = fetch('samples/peaks.json?v=11').then(r => (r.ok ? r.json() : {})).catch(() => ({}));
  return bundled;
}

/** Measure an audio URL (object URLs of recordings and the learner's own lessons). */
export function measure(url) {
  if (!cache.has(url)) {
    cache.set(url, (async () => {
      const buf = await (await fetch(url)).arrayBuffer();
      const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const ctx = new Ctx(1, 1, 44100);
      const audio = await new Promise((ok, ng) => { const p = ctx.decodeAudioData(buf, ok, ng); if (p && p.catch) p.catch(ng); });
      const x = audio.getChannelData(0), n = Math.floor(audio.sampleRate / PER_SEC), out = [];
      for (let i = 0; i < x.length; i += n) {
        let s = 0, k = 0;
        for (let j = i; j < Math.min(x.length, i + n); j += 4) { s += x[j] * x[j]; k++; }
        out.push(Math.sqrt(s / k));
      }
      const max = Math.max(0.004, ...out); // keeps a silent recording flat
      return out.map(v => Math.round(99 * (v / max) ** 0.7));
    })().catch(() => null));
  }
  return cache.get(url);
}

/** Outline of a lesson track, or null when it cannot be known yet. */
export async function lessonPeaks(lesson, repeat = false) {
  if (lesson.kind === 'sample') return (await loadBundled())[lesson.id + (repeat ? '-repeat' : '')] || null;
  const key = `ss-peaks-${lesson.id}-${Math.round((lesson.duration || 0) * 100)}`;
  try { const s = JSON.parse(localStorage.getItem(key)); if (s) return s; } catch (_) { /* not stored */ }
  if (!lesson.audioUrl) return null;
  const p = await measure(lesson.audioUrl);
  try { if (p) localStorage.setItem(key, JSON.stringify(p)); } catch (_) { /* storage full */ }
  return p;
}

export const slicePeaks = (peaks, from, to) => (peaks ? peaks.slice(Math.max(0, Math.floor(from * PER_SEC)), Math.ceil(to * PER_SEC)) : null);

/** A bar outline. Colour comes from CSS; `wave.setProgress(0..1)` moves the played part. */
export function waveform(cls, peaks, bars) {
  const el = h(`div.wave${cls ? '.' + cls : ''}`, { 'aria-hidden': 'true' });
  el.setProgress = p => el.style.setProperty('--p', `${(Math.max(0, Math.min(1, p || 0)) * 100).toFixed(2)}%`);
  el.setPeaks = list => {
    const n = bars, src = list && list.length ? list : null;
    let rects = '';
    for (let i = 0; i < n; i++) {
      let v = 0;
      if (src) {
        const a = Math.floor((i / n) * src.length), b = Math.max(a + 1, Math.floor(((i + 1) / n) * src.length));
        for (let j = a; j < b && j < src.length; j++) v = Math.max(v, src[j]);
      }
      const hgt = Math.max(5, v);
      rects += `<rect x='${i * 10 + 2}' y='${((100 - hgt) / 2).toFixed(1)}' width='6' height='${hgt}' rx='3' ry='2'/>`;
    }
    const url = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${n * 10} 100' preserveAspectRatio='none'>${rects}</svg>`)}")`;
    el.style.webkitMaskImage = url;
    el.style.maskImage = url;
  };
  el.setPeaks(peaks);
  return el;
}
/** Bars at an even pitch for the given width. */
export const barsFor = (width, pitch = 5) => Math.max(16, Math.round(width / pitch));

/** Tap or drag anywhere on `area` to move the range input (iOS only drags its thumb). */
export function scrub(area, input) {
  let on = false;
  const move = e => {
    const r = area.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    input.value = +input.min + f * (input.max - input.min);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const end = () => { if (!on) return; on = false; input.dispatchEvent(new Event('change', { bubbles: true })); };
  area.addEventListener('pointerdown', e => {
    if (input.disabled) return;
    on = true;
    try { area.setPointerCapture(e.pointerId); } catch (_) { /* old browser */ }
    move(e);
  });
  area.addEventListener('pointermove', e => { if (on) move(e); });
  area.addEventListener('pointerup', end);
  area.addEventListener('pointercancel', end);
}
