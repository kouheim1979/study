// Regressions fixed in the v10 renewal: layout, A–B leak, lost recordings, offline audio, safe restore.
//   BASE=http://127.0.0.1:8080/shadowing-studio/ node tests/renewal.e2e.cjs   (server must support byte ranges)
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const BASE = process.env.BASE || 'http://127.0.0.1:8080/shadowing-studio/';
const L = 'lesson/s01-morning-routine/';
(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 664 }, permissions: ['microphone'], hasTouch: true });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  const go = async (h, sel) => { await p.goto(BASE + '#/' + h); await p.waitForSelector(sel); };
  const pass = n => console.log('PASS ', n);
  try {
    for (const w of [320, 375, 390]) {
      await p.setViewportSize({ width: w, height: 664 });
      for (const [h, sel] of [['library', '.lesson-card'], ...[1, 2, 3, 4, 5, 6].map(n => [L + n, `.step.active[data-n="${n}"]`]), ['recordings', '.page'], ['review', '.page'], ['history', '.stats'], ['settings', '.about'], ['edit/new', '.form']]) {
        await go(h, sel);
        await p.waitForTimeout(80);
        const sw = await p.evaluate(() => document.documentElement.scrollWidth);
        assert.ok(sw <= w, `${h} overflows at ${w}px (${sw})`);
      }
    }
    pass('320 / 375 / 390px で横にはみ出さない');
    await p.setViewportSize({ width: 390, height: 664 });

    await go(L + 3, '.chunk');
    await p.evaluate(() => window.__app.lessonView.player.setAB(5, 7));
    await p.click('.step[data-n="4"]'); await p.waitForSelector('.repeat-unit');
    assert.equal(await p.evaluate(() => window.__app.lessonView.player.ab.on), false);
    await p.click('.step[data-n="5"]'); await p.waitForSelector('.levels');
    assert.deepEqual(await p.evaluate(() => { const a = window.__app.lessonView.player.ab; return [a.a, a.b, a.on]; }), [5, 7, true]);
    await p.evaluate(() => window.__app.lessonView.player.clearAB());
    pass('A–B区間は別音声のリピートに持ち込まれず、戻ると復元される');

    const box = await p.locator('.playerbar .seek-wrap').boundingBox();
    await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await p.waitForFunction(() => { const v = window.__app.lessonView.player; return Math.abs(v.time / v.duration - 0.5) < 0.02; });
    await p.evaluate(() => window.__app.lessonView.player.seek(0));
    pass('波形をタップした位置へ移動する');
    await p.click('button.btn.rec'); await p.waitForTimeout(900);
    assert.equal(await p.locator('.pb-row .rate').isDisabled(), true);
    assert.equal(await p.locator('.playerbar .btn.round').getAttribute('aria-label'), '録音を終了');
    await p.evaluate(() => { location.hash = '#/recordings'; });
    await p.waitForSelector('.rec-card');
    assert.equal(await p.locator('.rec-card').count(), 1);
    pass('録音中に画面を離れても録音が保存される');
    await go(L + 4, '.repeat-unit');
    await p.locator('.opts .check input').check();
    await p.click('button:has-text("リピーティング開始")');
    await p.waitForFunction(() => document.querySelector('.repeat-status').dataset.kind === 'you', null, { timeout: 15000 });
    await p.waitForFunction(() => /節2/.test(document.querySelector('.st-label').textContent), null, { timeout: 15000 });
    await p.evaluate(() => { location.hash = '#/recordings'; });
    await p.waitForFunction(() => document.querySelectorAll('.rec-card').length === 2, null, { timeout: 5000 });
    pass('リピーティング録音も途中で離れて保存される');

    // The stop control must stay on screen however far the list has scrolled.
    await go(L + 4, '.repeat-unit');
    await p.click('button:has-text("リピーティング開始")');
    await p.waitForSelector('.repeat-status[data-kind="model"]');
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(500);
    const stop = await p.locator('.repeat-status .btn').boundingBox();
    assert.ok(stop && stop.y >= 0 && stop.y + stop.height < 664, 'stop button stays visible');
    await p.click('.repeat-status .btn');
    assert.equal(await p.locator('.repeat-status').isVisible(), false);
    pass('リピート中の停止ボタンは常に画面内');

    await go(L + 5, '.levels');
    await p.evaluate(() => window.__app.lessonView.player.setAB(0.08, 1.2));
    await p.click('button:has-text("3周チャレンジ")');
    for (const v of ['full', 'hint', 'none']) await p.waitForSelector(`.levels button[data-v="${v}"][aria-pressed="true"]`, { timeout: 8000 });
    await p.waitForSelector('button:has-text("3周チャレンジ")', { timeout: 8000 });
    await p.waitForSelector('.step.done[data-n="5"]');
    pass('3周チャレンジ：英文あり→頭文字→なし');
    await p.evaluate(() => window.__app.lessonView.player.clearAB());
    await p.click('.levels button[data-v="full"]');

    await p.click('.chunk[data-cid="c2"] .cweak');
    await p.click('.weakbar .seg button:nth-child(2)');
    assert.equal(await p.locator('.chunk:visible').count(), 1);
    await p.click('button:has-text("苦手を3回ずつ")');
    await p.waitForFunction(() => { const v = window.__app.lessonView; return !v.player.paused && v.player.time > 1.1 && v.player.time < 2.8; });
    await p.click('.weakbar button:has-text("停止")');
    assert.equal(await p.evaluate(() => window.__app.lessonView.player.paused), true);
    await p.click('.step[data-n="3"]'); await p.waitForSelector('.chunk.is-weak');
    assert.equal(await p.locator('.chunk[data-cid="c2"] .cweak').getAttribute('aria-pressed'), 'true');
    pass('苦手の旗・絞り込み・反復');

    const broken = await p.evaluate(async () => {
      const h = await import(new URL('js/views/history.js?v=11', document.baseURI).href);
      const b = JSON.parse(await (await h.exportBackup()).text());
      b.data.blobs[0].data = '***';
      let msg = ''; try { await h.restoreBackup(JSON.stringify(b)); } catch (e) { msg = e.message; }
      return msg;
    });
    assert.match(broken, /変更していません/);
    await go('recordings', '.rec-card');
    assert.equal(await p.locator('.rec-card').count(), 2);
    pass('壊れたバックアップでは今のデータを消さない');

    const units = await p.evaluate(async () => {
      const g = await import(new URL('js/progress.js?v=11', document.baseURI).href);
      const now = new Date(2026, 11, 24, 9), d = {};
      for (let i = 1; i <= 20; i++) { const x = new Date(2026, 11, 24 - i, 12); d[`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`] = 60; }
      const at = +new Date(2026, 11, 20, 22);
      return [g.streakDays(d, now), g.reviewDueAt({ completions: [{ at }] }) === +new Date(2026, 11, 21), g.reviewDueAt({ completions: [{ at }, { at: at + 864e5 }] }) === +new Date(2026, 11, 24), g.reviewDueAt({ completions: [] })];
    });
    assert.deepEqual(units, [20, true, true, null]);
    pass('連続日数は14日を超えて数え、復習日は1日後・3日後と延びる');

    // Offline: another app's cache on the same origin survives, audio answers byte ranges from cache.
    // (the app registers its service worker only on https or localhost)
    const LOCAL = BASE.replace('127.0.0.1', 'localhost');
    const c2 = await browser.newContext({ viewport: { width: 390, height: 664 } });
    const q = await c2.newPage();
    q.on('pageerror', e => errors.push(e.message));
    await q.goto(LOCAL + 'icon.svg');
    await q.evaluate(async () => { await (await caches.open('other-app-v1')).put('/x', new Response('x')); await caches.open('ss-v9-old'); });
    await q.goto(LOCAL); await q.waitForSelector('.lesson-card');
    await q.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 20000 });
    await q.waitForTimeout(500);
    const keys = await q.evaluate(() => caches.keys());
    assert.ok(keys.includes('other-app-v1') && !keys.includes('ss-v9-old'), keys.join());
    await c2.setOffline(true);
    await q.reload(); await q.waitForSelector('.lesson-card');
    const part = await q.evaluate(async () => { const r = await fetch('samples/audio/s03-working-from-home.mp3?v=kokoro-native-v3', { headers: { Range: 'bytes=100-299' } }); return [r.status, (await r.arrayBuffer()).byteLength, r.headers.get('Content-Range').startsWith('bytes 100-299/')]; });
    assert.deepEqual(part, [206, 200, true]);
    await q.goto(LOCAL + '#/lesson/s03-working-from-home/5'); await q.waitForSelector('.levels');
    await q.click('.playerbar .btn.round');
    await q.waitForFunction(() => window.__app.lessonView.player.time > 0.4, null, { timeout: 8000 });
    pass('オフラインでも起動・再生でき、他アプリのキャッシュを消さない');
    assert.deepEqual(errors, []);
    pass('JavaScriptエラーなし');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
