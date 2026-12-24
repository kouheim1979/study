// Offline cache: app shell + bundled samples. Network-first for code, cache-first for audio.
const VERSION = 'ss-v11-design';
const PRECACHE = [
 "./",
 "index.html",
 "css/app.css?v=11",
 "manifest.webmanifest",
 "icon.svg",
 "icon-180.png","icon-512.png",
 "js/app.js?v=11",
 "js/util.js?v=11",
 "js/db.js?v=11",
 "js/lessons.js?v=11",
 "js/progress.js?v=11",
 "js/player.js?v=11",
 "js/recorder.js?v=11",
 "js/recordings.js?v=11",
 "js/compare.js?v=11",
 "js/settings.js?v=11",
 "js/views/lesson.js?v=11",
 "js/repeat-units.mjs?v=11",
 "samples/audio/s01-morning-routine-repeat.mp3?v=repeat-clauses-v1",
 "samples/audio/s02-kyoto-weekend-repeat.mp3?v=repeat-clauses-v1",
 "samples/audio/s03-working-from-home-repeat.mp3?v=repeat-clauses-v1",
 "samples/audio/s04-daily-walk-repeat.mp3?v=repeat-clauses-v1",
 "js/views/library.js?v=11",
 "js/views/editor.js?v=11",
 "js/views/recview.js?v=11",
 "js/views/review.js?v=11",
 "js/views/history.js?v=11",
 "js/waveform.js?v=11",
 "fonts/source-sans-3.woff",
 "samples/peaks.json?v=11",
 "samples/index.json?v=kokoro-native-v3",
 "samples/s01-morning-routine.json?v=kokoro-native-v3",
 "samples/audio/s01-morning-routine.mp3?v=kokoro-native-v3",
 "samples/audio/s01-morning-routine-words.mp3?v=kokoro-native-v3",
 "samples/s02-kyoto-weekend.json?v=kokoro-native-v3",
 "samples/audio/s02-kyoto-weekend.mp3?v=kokoro-native-v3",
 "samples/audio/s02-kyoto-weekend-words.mp3?v=kokoro-native-v3",
 "samples/s03-working-from-home.json?v=kokoro-native-v3",
 "samples/audio/s03-working-from-home.mp3?v=kokoro-native-v3",
 "samples/audio/s03-working-from-home-words.mp3?v=kokoro-native-v3",
 "samples/s04-daily-walk.json?v=kokoro-native-v3",
 "samples/audio/s04-daily-walk.mp3?v=kokoro-native-v3",
 "samples/audio/s04-daily-walk-words.mp3?v=kokoro-native-v3"
];
const PREFIX = 'ss-'; // other apps share this origin: only ever remove our own caches
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(PRECACHE.map(u => new Request(u, { cache: 'no-cache' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/** Safari asks for audio in byte ranges, so cached files must be answered with 206 parts. */
async function partial(res, header) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header || '');
  if (!m || (!m[1] && !m[2])) return res;
  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  const start = m[1] ? +m[1] : Math.max(0, size - +m[2]);
  const end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes',
    },
  });
}
async function audio(req) {
  const cache = await caches.open(VERSION);
  const range = req.headers.get('range');
  const hit = await cache.match(req.url);
  if (hit) return range ? partial(hit, range) : hit;
  const res = await fetch(req);
  if (res.status === 200) await cache.put(req.url, res.clone());
  return res;
}
async function code(req) {
  const cache = await caches.open(VERSION);
  try {
    const res = await fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' });
    if (res.ok) await cache.put(req.url, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req.url) || await cache.match(req.url, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') return cache.match('./');
    throw err;
  }
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(/\.(mp3|m4a)$/.test(new URL(req.url).pathname) ? audio(req) : code(req));
});
