// Lesson practice screen: the six steps, shared player bar, display toggles, recording.
import { h, $$, fmtTime, toast, pickFile, saveFile, keepAwake, icon, setLabel } from '../util.js';
import { lessonPeaks, waveform, barsFor, scrub } from '../waveform.js';
import { Player } from '../player.js';
import { buildRepeatUnits, repeatRecordingMarks } from '../repeat-units.mjs';
import { micErrorMessage, Recorder } from '../recorder.js';
import { chunkAt, audioDuration, blobUrl } from '../lessons.js';
import { STEPS, getProgress, updateProgress, toggleFavorite, markStep, addStudyTime, addCompletion, setResume, toggleWeak } from '../progress.js';
import { saveRecording, listRecordings, recordingUrl, recordingFileName, recordingBlob, reviewsFor, MODE_LABEL } from '../recordings.js';
import { createCompare } from '../compare.js';
import { settings, setSetting } from '../settings.js';

const RATES = [0.5, 0.6, 0.7, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5];
const RATINGS = ['ほとんど聞き取れない', '3割くらい', '半分くらい', 'ほぼ全部'];

// [one-line instruction, how-to details]
const STEP_GUIDE = {
  1: ['英文を見ながら、音声を最初から最後まで通して聞きます。', '意味がすべて分からなくても大丈夫です。2〜3回聞いてもかまいません。力試しをしたいときは「英文を隠す」を押してから聞きましょう。英文をタップすると、その部分だけ聞けます。'],
  2: ['知らない単語と、発音があいまいな単語を確認します。', '「単語」で単独の発音、「文中で聞く」で実際の文の中での聞こえ方を比べましょう。'],
  3: ['意味のかたまりごとに、英語の語順のまま意味をとります。', '英文をタップするとその部分を再生、くり返しボタンでA–Bリピートします。「和訳」をオフにすると、タップするまで訳を隠せます。聞き取りにくい所は旗を付けると、あとで「苦手だけ」を練習できます。'],
  4: ['短く聞いて、すぐに同じ部分を声に出します。', 'お手本のあとに声を出す時間が入り、自動で次へ進みます。途中から始めるときは、その行の「ここから」を押します。'],
  5: ['お手本を聞きながら、少し遅れて声を重ねます。', '「3周チャレンジ」は、英文あり → 頭文字だけ → 英文なし、と自動で難しくなります。録音すると、お手本と自分の声を聞き比べられます。録音中はイヤホンを使うと、お手本の音が入りにくくなります。'],
  6: ['和訳と確認問題で、内容の理解を確かめます。', '最後に「完了を記録」を押すと履歴に残り、日をあけて復習の時期をお知らせします。'],
};
const SHADOW_TEXT = [['full', '英文あり'], ['hint', '頭文字だけ'], ['none', '英文なし']];

/** Words split into first letter + rest so CSS can leave only the first letter visible. */
function hintWords(en) {
  return en.split(/(\s+)/).map(w => {
    const m = w.match(/^([^A-Za-z0-9]*[A-Za-z0-9])([A-Za-z0-9'’-]+)(.*)$/);
    return m ? [m[1], h('span.hw', m[2]), m[3]] : w;
  });
}

const REC_LABEL = '● 録音する';
const ROUND_LABEL = '3周チャレンジ';

export class LessonView {
  constructor(lesson, app) {
    this.lesson = lesson;
    this.app = app;
    this.player = new Player({ baseRate: lesson.kind === 'sample' ? (lesson.appPlaybackRateAt1x || 1.08) : 1 });
    this.player.setRate(settings().rate || 1);
    this.wordPlayer = null;
    this.step = 0;
    this.prog = null;
    this.compare = null;
    this.tok = null;
    this.studyAcc = 0;
    this.lastAct = Date.now();
    this.lastChunkId = null;
    this.activeRepeatIndex = -1;
    this.activeRepeatPhase = null;
    this.lastResumeSave = 0;
    this.weakOnly = false;
  }

  get recorder() { return this.app.recorder; }

  async mount(root) {
    this.root = root;
    this.prog = await getProgress(this.lesson.id);
    if (this.lesson.audioUrl) await this.player.load(this.lesson.audioUrl, this.lesson.duration);
    root.replaceChildren(this.render());
    this.applyToggles();
    const act = () => { this.lastAct = Date.now(); };
    root.addEventListener('pointerdown', act);
    root.addEventListener('keydown', act);
    this.timer = setInterval(() => this.tick(), 1000);
    this.onHide = () => { if (document.visibilityState === 'hidden') this.flush(); };
    document.addEventListener('visibilitychange', this.onHide);
    this.player.addEventListener('time', () => this.onTime());
    this.player.addEventListener('state', () => this.onState());
    this.player.addEventListener('ab', () => this.renderAB());
    this.player.addEventListener('meta', () => this.onTime());
    this.player.addEventListener('blocked', () => toast('再生できませんでした。もう一度再生ボタンを押してください。'));
    this.player.addEventListener('error', () => { if (this.player.src) toast('音声を読み込めませんでした。通信状態を確認してください。', 5000); });
  }

  tick() {
    const active = document.visibilityState === 'visible' &&
      (!this.player.paused || this.recorder.recording || Date.now() - this.lastAct < 60000);
    if (active) this.studyAcc++;
    if (this.studyAcc >= 15) this.flush();
    if (!this.player.paused && Date.now() - this.lastResumeSave > 8000) this.saveResume();
  }
  flush() {
    const sec = this.studyAcc;
    this.studyAcc = 0;
    if (sec) addStudyTime(this.lesson.id, sec).then(() => { if (this.prog) { this.prog.totalSec += sec; this.renderMeta(); } }).catch(() => {});
  }
  saveResume() {
    this.lastResumeSave = Date.now();
    setResume(this.lesson.id, this.step, Math.round(this.player.time * 10) / 10).catch(() => {});
  }

  /** Before leaving the lesson: stop, and save any recording that is still running. */
  async leave() {
    this.leaving = true;
    this.cancelTask();
    if (this.recorder.recording && this.recRun) await this.finishShadowRec();
    if (this.repeatDone) await this.repeatDone;
  }

  destroy() {
    this.cancelTask();
    keepAwake(false);
    if (this.recorder.recording) this.recorder.stop();
    this.recorder.release();
    this.saveResume();
    this.flush();
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.onHide);
    if (this.compare) this.compare.destroy();
    this.player.destroy();
    if (this.wordPlayer) this.wordPlayer.destroy();
    if (window.speechSynthesis) speechSynthesis.cancel();
  }

  // ---------- layout ----------
  render() {
    const L = this.lesson;
    this.favBtn = h('button.icon-btn.fav', { 'aria-label': 'お気に入り', onclick: () => this.toggleFav() }, icon('star'));
    this.metaEl = h('span.meta');
    this.stepNav = h('nav.steps', { 'aria-label': '練習ステップ' }, STEPS.map(s =>
      h('a.step', { href: `#/lesson/${encodeURIComponent(L.id)}/${s.n}`, dataset: { n: s.n } },
        h('span.n', String(s.n)), h('span.l', s.label))));
    this.togglesEl = h('div.toggles', { role: 'group', 'aria-label': '表示切り替え' },
      h('span.tg-l', '表示'), this.toggleBtn('showEn', '英文'), this.toggleBtn('showJa', '和訳'), this.toggleBtn('showNote', '解説'));
    this.body = h('div.step-body');
    this.body.addEventListener('click', e => this.onBodyClick(e));
    const view = h('div.lesson-view',
      h('header.lesson-head',
        h('a.back', { href: '#/library', 'aria-label': '教材一覧へ' }, icon('back')),
        h('div.lh-main',
          h('h1', L.title),
          h('div.sub', h('span', L.level || '—'), this.metaEl)),
        L.kind === 'user' ? h('a.icon-btn', { href: `#/edit/${encodeURIComponent(L.id)}`, 'aria-label': '教材を編集' }, icon('edit')) : null,
        this.favBtn),
      this.stepNav,
      this.body,
      this.renderPlayerBar());
    this.renderFav();
    this.renderMeta();
    return view;
  }

  toggleBtn(key, label) {
    return h('button.toggle', {
      type: 'button', dataset: { key }, 'aria-pressed': String(!!settings()[key]),
      onclick: e => {
        setSetting(key, !settings()[key]);
        e.currentTarget.setAttribute('aria-pressed', String(settings()[key]));
        $$('.revealed', this.body).forEach(x => x.classList.remove('revealed'));
        this.applyToggles();
      },
    }, label);
  }
  applyToggles() {
    const s = settings();
    const shadow = this.step === 5;
    this.root.classList.toggle('hide-en', shadow ? s.shadowText === 'none' : !s.showEn);
    this.root.classList.toggle('hint-en', shadow && s.shadowText === 'hint');
    this.root.classList.toggle('hide-ja', !s.showJa);
    this.root.classList.toggle('hide-note', !s.showNote);
  }
  renderFav() {
    this.favBtn.classList.toggle('on', !!this.prog.favorite);
    this.favBtn.setAttribute('aria-pressed', String(!!this.prog.favorite));
  }
  renderMeta() {
    const done = this.prog.completions.length;
    this.metaEl.textContent = `学習 ${Math.round(this.prog.totalSec / 60)}分${done ? ` ・完了 ${done}回` : ''}`;
    $$('.step', this.stepNav).forEach(a => {
      const n = +a.dataset.n;
      a.classList.toggle('done', !!this.prog.steps[n]);
      a.classList.toggle('active', n === this.step);
      if (n === this.step) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
    });
  }
  async toggleFav() { this.prog = await toggleFavorite(this.lesson.id); this.renderFav(); }

  renderPlayerBar() {
    const p = this.player;
    this.seek = h('input.seek', { type: 'range', min: 0, max: this.lesson.duration || 1, step: 0.01, value: 0, 'aria-label': '再生位置' });
    this.seek.addEventListener('input', () => { this.dragging = true; this.timeLbl.textContent = fmtTime(+this.seek.value); this.wave.setProgress(this.seek.value / this.seek.max); });
    this.seek.addEventListener('change', () => { this.dragging = false; p.seek(+this.seek.value); });
    this.abBand = h('div.ab-band');
    this.wave = waveform('', null, barsFor(Math.min(innerWidth, 820) - 32));
    this.waveBox = h('div.seek-wrap', this.wave, this.abBand, this.seek);
    scrub(this.waveBox, this.seek);
    this.timeLbl = h('span.time', '0:00');
    this.durLbl = h('span.time.dur', fmtTime(this.lesson.duration));
    this.playBtn = h('button.btn.round.primary', { 'aria-label': '再生', onclick: () => this.togglePlay() }, '▶');
    const rateSel = h('select.rate', { 'aria-label': '再生速度', onchange: e => { p.setRate(+e.target.value); setSetting('rate', +e.target.value); } },
      RATES.map(r => h('option', { value: r, selected: r === p.rate }, `${r}x`)));
    this.abLbl = h('span.ab-lbl');
    this.abClear = h('button.btn.sm', { onclick: () => p.clearAB(), 'aria-label': 'A–B解除' }, '✕');
    this.abNudge = h('span.ab-nudge',
      h('button.btn.xs', { onclick: () => this.nudgeAB('a', -0.1), 'aria-label': 'Aを0.1秒前へ' }, 'A−'),
      h('button.btn.xs', { onclick: () => this.nudgeAB('a', 0.1), 'aria-label': 'Aを0.1秒後へ' }, 'A+'),
      h('button.btn.xs', { onclick: () => this.nudgeAB('b', -0.1), 'aria-label': 'Bを0.1秒前へ' }, 'B−'),
      h('button.btn.xs', { onclick: () => this.nudgeAB('b', 0.1), 'aria-label': 'Bを0.1秒後へ' }, 'B+'));
    this.bar = h('div.playerbar',
      h('div.pb-seek', this.waveBox, h('div.pb-times', this.timeLbl, this.durLbl)),
      h('div.pb-row',
        h('button.btn.icon', { onclick: () => this.jumpChunk(-1), 'aria-label': '前のかたまり' }, icon('prev')),
        this.playBtn,
        h('button.btn.icon', { onclick: () => this.jumpChunk(1), 'aria-label': '次のかたまり' }, icon('next')),
        rateSel,
        h('button.btn.ab', { onclick: () => { p.setA(p.time); toast(`A = ${fmtTime(p.time, 1)}`); }, 'aria-label': 'A地点を設定' }, h('b', 'A'), h('small', '始点')),
        h('button.btn.ab', { onclick: () => { if (!p.setB(p.time)) toast('B は A より後ろに設定してください'); }, 'aria-label': 'B地点を設定' }, h('b', 'B'), h('small', '終点'))),
      h('div.pb-ab', this.abLbl, this.abNudge, this.abClear));
    this.playBtn.disabled = !this.lesson.audioUrl;
    this.renderAB();
    return this.bar;
  }
  nudgeAB(k, d) {
    const ab = this.player.ab;
    if (ab[k] == null) return;
    const v = Math.max(0, Math.round((ab[k] + d) * 100) / 100);
    if (k === 'a' && ab.b != null && v >= ab.b) return;
    if (k === 'b' && v <= ab.a) return;
    ab[k] = v;
    this.renderAB();
  }
  renderAB() {
    const ab = this.player.ab;
    const d = this.player.duration || this.lesson.duration || 1;
    const show = ab.a != null;
    this.bar.querySelector('.pb-ab').hidden = !show;
    if (show) {
      this.abLbl.textContent = ab.on ? `${fmtTime(ab.a, 1)}–${fmtTime(ab.b, 1)}` : `A ${fmtTime(ab.a, 1)} – B を設定`;
      const right = ab.b != null ? ab.b : ab.a + 0.05 * d;
      Object.assign(this.abBand.style, { display: 'block', left: `${(ab.a / d) * 100}%`, width: `${Math.max(0.5, ((right - ab.a) / d) * 100)}%` });
      this.abBand.classList.toggle('partial', !ab.on);
    } else this.abBand.style.display = 'none';
  }

  togglePlay() {
    const p = this.player;
    if (this.recorder.recording && this.recRun) { this.finishShadowRec(); return; }
    this.cancelTask(false);
    if (!p.paused) { p.pause(); return; }
    if (p.ab.on && (p.time < p.ab.a || p.time >= p.ab.b)) p.seek(p.ab.a);
    else if (p.time >= (p.duration || 0) - 0.05) p.seek(0);
    p.range = null;
    p.play();
  }
  /** Moving the model while recording would break the comparison timing. */
  lockBar(on) {
    this.recLocked = on;
    this.paintPlay();
    this.bar.classList.toggle('locked', on);
    for (const el of this.bar.querySelectorAll('.btn.icon, .btn.ab, .rate, .seek, .pb-ab button')) el.disabled = on;
  }
  /** While recording, the big button in the fixed bar is always the stop button. */
  paintPlay() {
    const playing = !this.player.paused, rec = !!this.recLocked;
    const face = rec ? '■' : playing ? '⏸' : '▶';
    if (this.playFace !== face) { this.playFace = face; setLabel(this.playBtn, face); }
    this.playBtn.setAttribute('aria-label', rec ? '録音を終了' : playing ? '一時停止' : '再生');
    this.playBtn.classList.toggle('rec', rec);
  }
  jumpChunk(dir) {
    const cs = this.step === 4 ? (this.repeatUnits || []) : this.lesson.chunks;
    if (!cs.length) return;
    const t = this.player.time;
    let i = cs.findIndex(c => t >= c.start && t < c.end);
    if (i < 0) i = dir > 0 ? cs.findIndex(c => c.start > t) - 1 : cs.findIndex(c => c.start > t);
    if (dir < 0 && i >= 0 && t - cs[i].start > 0.6) i += 1; // restart current chunk first
    const j = Math.max(0, Math.min(cs.length - 1, i + dir));
    const wasPlaying = !this.player.paused;
    this.player.range = null;
    this.player.seek(cs[j].start);
    if (wasPlaying) this.player.play();
  }

  onState() {
    const playing = !this.player.paused;
    this.paintPlay();
    if (!playing) this.saveResume();
    keepAwake(playing || !!this.tok || this.recorder.recording);
    if (this.step === 1 && playing && this.player.time < 0.5) this.countListen();
    if (this.step === 4 && !this.tok) this.updateRepeatHighlightFromPlayer();
    if (this.step === 5 && playing && this.lastChunkId) {
      const row = this.body.querySelector(`[data-cid="${this.lastChunkId}"]`);
      if (row) this.ensureShadowChunkVisible(row);
    }
  }
  onTime() {
    const t = this.player.time;
    if (!this.dragging) { this.seek.max = this.player.duration || this.lesson.duration || 1; this.seek.value = t; this.timeLbl.textContent = fmtTime(t); this.wave.setProgress(t / this.seek.max); }
    this.durLbl.textContent = fmtTime(this.player.duration || this.lesson.duration);
    // In Step 5, keep the just-spoken phrase highlighted through short
    // natural pauses between chunks instead of flashing the glow off.
    let c = this.step === 4 ? null : chunkAt(this.lesson, t);
    if (!c && this.step === 5 && !this.player.paused) {
      const cs = this.lesson.chunks;
      const previous = [...cs].reverse().find(x => t >= x.start);
      if (previous && t < previous.end + 1) c = previous;
    }
    const id = c ? c.id : null;
    if (id !== this.lastChunkId) {
      this.lastChunkId = id;
      $$('[data-cid]', this.body).forEach(r => r.classList.toggle('now', r.dataset.cid === id));
      if (id && !this.player.paused && this.follow) {
        const row = this.body.querySelector(`[data-cid="${id}"]`);
        if (row) {
          if (this.step === 5) this.ensureShadowChunkVisible(row);
          else row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      }
    }
    if (this.step === 5 && (c || !this.followKey)) this.updateShadowFollow(c);
    if (this.step === 4 && !this.tok) this.updateRepeatHighlightFromPlayer();
  }

  /** A persistent strip shows the current shadowing phrase even when its
   * original row is obscured by a sticky audio bar on a small iPhone screen. */
  updateShadowFollow(chunk = null) {
    if (this.step !== 5 || !this.shadowFollow) return;
    const c = chunk || this.lesson.chunks.find(x => x.id === this.lastChunkId);
    const key = c ? c.id : '';
    if (this.followKey === key) return;
    this.followKey = key;
    this.shadowFollow.dataset.active = c ? 'true' : 'false';
    this.shadowFollowText.classList.toggle('tx-en', !!c);
    this.shadowFollowText.classList.remove('revealed');
    this.shadowFollowText.replaceChildren(...(c ? hintWords(c.en).flat() : ['再生すると、読み上げ中の英文がここに出ます']));
  }

  /** Only scroll when the highlighted chunk is actually hidden behind the
   * top header, sticky phrase strip or bottom player bar. */
  ensureShadowChunkVisible(row) {
    const r = row.getBoundingClientRect();
    const headerBottom = document.querySelector('.topbar')?.getBoundingClientRect().bottom || 0;
    const follow = this.shadowFollow?.getBoundingClientRect();
    const top = Math.max(headerBottom, follow?.bottom || 0) + 12;
    const bottom = Math.min(window.innerHeight, this.bar?.getBoundingClientRect().top || window.innerHeight) - 16;
    if (r.top < top || r.bottom > bottom) {
      row.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }

  /** Highlight the current whole sentence, not the old meaning-chunk rows. */
  setRepeatHighlight(index, phase = 'model') {
    if (this.step !== 4 || !this.body) return;
    const rows = this.body.querySelectorAll('.repeat-unit');
    if (!rows.length) return;
    const changed = index !== this.activeRepeatIndex;
    this.activeRepeatIndex = index;
    this.activeRepeatPhase = phase;
    rows.forEach((row, i) => {
      const active = i === index && phase !== null;
      row.classList.toggle('now', active);
      row.classList.toggle('speaking', active && phase === 'you');
      if (active) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
    });
    // On iPhone, automatically bring each newly active sentence into view.
    // Do not scroll on every playback tick or overwrite a user's scrolling.
    if (changed && index >= 0 && rows[index]) {
      rows[index].scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }

  updateRepeatHighlightFromPlayer() {
    if (this.step !== 4 || this.tok) return;
    const t = this.player.time;
    const index = this.player.paused ? -1 :
      (this.repeatUnits || []).findIndex(u => t >= u.start && t < u.end);
    this.setRepeatHighlight(index, index >= 0 ? 'model' : null);
  }

  playChunk(c, opts = {}) {
    if (this.busyRecording()) return;
    this.cancelTask(false);
    if (this.wordPlayer) this.wordPlayer.stop();
    this.player.unlock();
    return this.player.playRange(c.start, c.end, opts);
  }
  busyRecording() {
    if (!this.recorder.recording) return false;
    toast('録音中です。先に録音を終了してください');
    return true;
  }
  loopChunk(c) {
    if (this.busyRecording()) return;
    this.cancelTask(false);
    this.player.setAB(c.start, c.end);
    this.player.playFrom(c.start);
    toast('この部分をくり返します（下の×で解除）');
  }

  onBodyClick(e) {
    const masked = this.maskedTarget(e.target);
    if (masked) { masked.classList.add('revealed'); return; }
    const row = e.target.closest('[data-cid]');
    if (!row) return;
    const c = this.lesson.chunks.find(x => x.id === row.dataset.cid);
    if (!c) return;
    if (e.target.closest('.cloop')) return this.loopChunk(c);
    if (e.target.closest('.cweak')) return this.setWeak(c);
    if (row.classList.contains('sc') || e.target.closest('.cplay, .ctext')) {
      return this.playChunk(c);
    }
  }

  /** The hidden (masked) text element under the tap, if any. */
  maskedTarget(target) {
    const el = target.closest('.tx-en, .tx-ja, .tx-note');
    if (!el || el.classList.contains('revealed')) return null;
    const has = (a, b) => el.classList.contains(a) && this.root.classList.contains(b);
    const hidden = has('tx-en', 'hide-en') || has('tx-en', 'hint-en') || has('tx-ja', 'hide-ja') || has('tx-note', 'hide-note');
    return hidden ? el : null;
  }

  chunkRow(c, extra = null) {
    return h('div.chunk', { dataset: { cid: c.id } },
      h('button.cplay', { type: 'button', 'aria-label': `再生: ${c.en}` }, '▶'),
      h('div.ctext',
        h('p.tx-en', { lang: 'en' }, this.step === 5 ? hintWords(c.en) : c.en),
        c.ja ? h('p.tx-ja', c.ja) : null,
        c.note && this.step === 3 ? h('p.tx-note', c.note) : null,
        extra),
      h('div.cside',
        h('button.cloop', { type: 'button', 'aria-label': 'この部分をA–Bリピート', title: 'くり返す' }, icon('loop')),
        h('button.cweak', { type: 'button', 'aria-label': '苦手に登録', 'aria-pressed': String(this.isWeak(c)), title: '苦手' }, icon('flag'))));
  }

  // ---------- difficult chunks ----------
  isWeak(c) { return !!(this.prog.weak && this.prog.weak[c.id]); }
  weakChunks() { return this.lesson.chunks.filter(c => this.isWeak(c)); }
  async setWeak(c) {
    this.prog = await toggleWeak(this.lesson.id, c.id);
    const on = this.isWeak(c);
    $$(`.chunk[data-cid="${c.id}"] .cweak`, this.body).forEach(b => b.setAttribute('aria-pressed', String(on)));
    toast(on ? '苦手に登録しました' : '苦手から外しました');
    this.renderWeak();
  }
  /** "All / difficult only" filter with a drill that repeats just the difficult parts. */
  weakBar() {
    this.weakEl = h('div.weakbar');
    this.renderWeak();
    return this.weakEl;
  }
  renderWeak() {
    if (!this.weakEl) return;
    const n = this.weakChunks().length;
    if (!n) this.weakOnly = false;
    this.body.classList.toggle('weak-only', this.weakOnly);
    $$('.chunk', this.body).forEach(r => r.classList.toggle('is-weak', r.querySelector('.cweak').getAttribute('aria-pressed') === 'true'));
    if (!n) { this.weakEl.replaceChildren(h('p.hint', icon('flag'), '聞き取りにくい所に旗を付けると、そこだけ練習できます。')); return; }
    const tab = (v, label) => h('button', { type: 'button', 'aria-pressed': String(this.weakOnly === v), onclick: () => { this.weakOnly = v; this.renderWeak(); } }, label);
    this.drillBtn = h('button.btn.sm', { onclick: () => (this.tok ? this.cancelTask() : this.runWeakDrill()) }, this.tok ? '■ 停止' : '▶ 苦手を3回ずつ');
    this.weakEl.replaceChildren(h('div.seg.sm', { role: 'group', 'aria-label': '表示する範囲' }, tab(false, 'すべて'), tab(true, `苦手 ${n}`)), this.drillBtn);
  }
  async runWeakDrill() {
    if (this.busyRecording()) return;
    this.cancelTask();
    this.player.unlock();
    this.player.clearAB();
    const tok = this.tok = { cancel: false };
    const prev = this.onTaskCancel;
    const reset = () => { setLabel(this.drillBtn, '▶ 苦手を3回ずつ'); this.onTaskCancel = prev; };
    this.onTaskCancel = reset;
    setLabel(this.drillBtn, '■ 停止');
    for (const c of this.weakChunks()) {
      for (let k = 0; k < 3; k++) {
        if (!(await this.player.playThrough(c.start, c.end)) || tok.cancel) { if (this.tok === tok) { this.tok = null; reset(); } return; }
        await this.pause(tok, 0.6);
        if (tok.cancel) return;
      }
    }
    this.tok = null;
    reset();
    keepAwake(false);
    toast('苦手な所をひと通り練習しました');
  }
  /** Cancellable wait. */
  pause(tok, sec) {
    return new Promise(res => { tok.wake = res; setTimeout(res, sec * 1000); }).then(() => { tok.wake = null; });
  }

  cancelTask(stopPlayer = true) {
    if (this.tok) {
      this.tok.cancel = true;
      if (this.tok.wake) this.tok.wake();
      this.tok = null;
      if (this.player._cancel) { const c = this.player._cancel; this.player._cancel = null; c(); }
      if (this.onTaskCancel) this.onTaskCancel();
    }
    if (stopPlayer) this.player.stop();
  }

  // ---------- steps ----------
  async showStep(n, query = {}) {
    n = Math.min(6, Math.max(1, n | 0 || 1));
    if (this.recorder.recording && this.recRun && n !== this.step) await this.finishShadowRec();
    this.cancelTask();
    if (this.repeatDone) await this.repeatDone;
    if (this.wordPlayer) this.wordPlayer.stop();
    if (this.compare) { this.compare.destroy(); this.compare = null; }
    if (window.speechSynthesis) speechSynthesis.cancel();
    this.step = n;
    this.onTaskCancel = null;
    this.status = null;
    this.follow = n === 3 || n === 5;
    lessonPeaks(this.lesson, !!(n === 4 && this.lesson.repeatAudioUrl)).then(p => { if (this.step === n) this.wave.setPeaks(p); });
    this.weakEl = null;
    this.followKey = null;
    this.body.classList.remove('weak-only');
    this.togglesEl.querySelector('[data-key="showEn"]').hidden = n === 5; // Step 5 has its own three levels
    this.togglesEl.querySelector('[data-key="showNote"]').hidden = n !== 3;
    this.applyToggles();
    this.root.classList.toggle('step-1', n === 1);
    this.root.classList.toggle('step-5', n === 5);
    // Step 4 plays a separate recording composed from freshly synthesized
    // clauses. All other steps restore the original full-lesson recording.
    const dedicatedRepeat = n === 4 && !!this.lesson.repeatAudioUrl;
    const track = dedicatedRepeat ? this.lesson.repeatAudioUrl : this.lesson.audioUrl;
    if (track && this.player.src !== track) {
      // A–B points belong to one recording; never carry them over to the other one.
      if (dedicatedRepeat) this.mainAB = this.player.ab.on ? { ...this.player.ab } : null;
      this.player.clearAB();
      await this.player.load(track, dedicatedRepeat ? this.lesson.repeatAudioDuration : this.lesson.duration);
      if (!dedicatedRepeat && this.mainAB) { this.player.setAB(this.mainAB.a, this.mainAB.b); this.mainAB = null; }
    }
    if (n === 1) { this.player.clearAB(); this.mainAB = null; } // A–B controls are not shown in Step 1
    const s = STEPS[n - 1];
    const body = this.body;
    body.replaceChildren(
      h('div.step-title', h('h2', s.title)),
      h('details.guide', h('summary', STEP_GUIDE[n][0], h('span.how', 'コツ')), h('p', STEP_GUIDE[n][1])));
    if (!this.lesson.audioUrl) body.append(h('p.warn', 'この教材には音声がありません。教材の編集画面で音声ファイルを登録してください。'));
    await this[`step${n}`](body);
    body.append(this.nextNav(n));
    this.lastChunkId = undefined;
    this.activeRepeatIndex = -1;
    this.activeRepeatPhase = null;
    this.onTime();
    this.renderMeta();
    if (query.ab) {
      const c = this.lesson.chunks.find(x => x.id === query.ab);
      if (c) { this.player.setAB(c.start, c.end); this.player.seek(c.start); toast('添削箇所をA–Bリピートに設定しました。再生ボタンで聞けます'); const row = body.querySelector(`[data-cid="${c.id}"]`); if (row) { row.classList.add('flash'); row.scrollIntoView({ block: 'center' }); } }
    } else if (query.t != null && !isNaN(+query.t)) this.player.seek(+query.t);
    this.saveResume();
    window.scrollTo(0, 0);
  }

  nextNav(n) {
    const L = this.lesson;
    return h('div.next-nav',
      n > 1 ? h('a.btn', { href: `#/lesson/${encodeURIComponent(L.id)}/${n - 1}` , 'aria-label': `${STEPS[n - 2].label}に戻る` }, icon('back'), STEPS[n - 2].label) : null,
      n < 6 ? h('button.btn.primary', {
        onclick: async () => {
          this.prog = await markStep(L.id, n);
          this.app.navigate(`#/lesson/${encodeURIComponent(L.id)}/${n + 1}`);
        },
      }, `できた！ 次は「${STEPS[n].label}」へ`) : null);
  }

  ratingRow(key, label) {
    const cur = this.prog.ratings ? this.prog.ratings[key] : undefined;
    const row = h('div.rating', { role: 'radiogroup', 'aria-label': label },
      h('p.small', label),
      h('div.chips', RATINGS.map((r, i) => h('button.chip', {
        type: 'button', role: 'radio', 'aria-checked': String(cur === i),
        onclick: async ev => {
          const btn = ev.currentTarget;
          $$('.chip', row).forEach(b => b.setAttribute('aria-checked', 'false'));
          btn.setAttribute('aria-checked', 'true');
          this.prog = await updateProgress(this.lesson.id, p => { p.ratings = { ...(p.ratings || {}), [key]: i }; });
        },
      }, r))));
    return row;
  }

  countListen() {
    const now = Date.now();
    if (now - (this.lastListen || 0) < 3000) return;
    this.lastListen = now;
    this.listens = (this.listens || 0) + 1;
    if (this.listenEl) this.listenEl.textContent = `${this.listens}回`;
  }

  // Step 1: show the entire English script before the first listening.
  // These paragraphs must remain visible even when the learner disabled
  // English in the later chunk-practice steps (the toggle is hidden here).
  step1(body) {
    this.listens = 0;
    this.listenEl = h('span.count', '0回');
    const byId = new Map(this.lesson.chunks.map(c => [c.id, c]));
    const script = this.lesson.sentences.map(sentence => {
      const cs = (sentence.chunkIds || []).map(id => byId.get(id)).filter(Boolean);
      const same = cs.length && cs.map(c => c.en).join(' ') === sentence.en;
      return h('p.intro-sentence', { lang: 'en' },
        same ? cs.flatMap((c, i) => [i ? ' ' : null, h('span.sc', { dataset: { cid: c.id } }, c.en)]) : sentence.en);
    });
    const box = h('div.intro-script', script);
    const hide = h('button.btn.sm', {
      type: 'button', 'aria-pressed': 'false',
      onclick: () => {
        const on = box.classList.toggle('veiled');
        hide.setAttribute('aria-pressed', String(on));
        hide.textContent = on ? '英文を見せる' : '英文を隠す';
      },
    }, '英文を隠す');
    body.append(
      h('section.card.intro-script-card',
        h('div.card-head', h('h3', '英文全文'), h('span.small', '聞いた回数 ', this.listenEl), hide),
        box),
      h('button.btn.primary.lg.wide', { onclick: () => { this.cancelTask(false); this.player.clearAB(); this.player.unlock(); this.player.playFrom(0); }, disabled: !this.lesson.audioUrl }, '▶ 最初から通して聞く'),
      this.ratingRow('first', 'どれくらい理解できましたか？（最後にもう一度聞いて比べます）'));
  }

  // Step 2: words
  step2(body) {
    const L = this.lesson;
    if (!L.words.length) {
      body.append(h('p.card', 'この教材には単語リストがありません。教材の編集画面で「単語 | 意味 | メモ」の形で追加できます。このまま次へ進んでもかまいません。'));
      return;
    }
    if (L.wordsAudioUrl && !this.wordPlayer) { this.wordPlayer = new Player(); this.wordPlayer.load(L.wordsAudioUrl); }
    const known = (this.prog.known || {});
    const list = h('div.words');
    for (const w of L.words) {
      const chunk = L.chunks.find(c => c.id === w.chunkId) ||
        L.chunks.find(c => c.en.toLowerCase().split(/[^a-z']+/).includes(w.w.toLowerCase()));
      const cb = h('input', { type: 'checkbox', checked: !!known[w.w] });
      cb.addEventListener('change', async () => { this.prog = await updateProgress(L.id, p => { p.known = { ...(p.known || {}), [w.w]: cb.checked }; }); });
      list.append(h('div.word-card',
        h('div.wc-head', h('span.w', { lang: 'en' }, w.w), w.ipa ? h('span.ipa', w.ipa) : null, h('label.check', cb, '覚えた')),
        h('div.wc-ja', w.pos ? h('span.badge', w.pos) : null, ' ', w.ja || ''),
        w.tip ? h('div.wc-tip', '発音: ', w.tip) : null,
        chunk ? h('div.wc-ex', '文中: ', chunk.en) : null,
        h('div.wc-btns',
          h('button.btn.sm', { onclick: () => this.playWord(w, 1) }, '▶ 単語'),
          h('button.btn.sm', { onclick: () => this.playWord(w, 0.7) }, '▶ ゆっくり'),
          chunk && L.audioUrl ? h('button.btn.sm', { onclick: () => this.playChunk(chunk) }, '▶ 文中で聞く') : null)));
    }
    body.append(list);
  }
  playWord(w, rate) {
    this.cancelTask();
    this.player.pause();
    if (this.wordPlayer && w.end) {
      this.wordPlayer.setRate(rate);
      this.wordPlayer.playRange(w.start, w.end);
      return;
    }
    if (window.speechSynthesis) {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(w.w);
      u.lang = 'en-US'; u.rate = rate;
      speechSynthesis.speak(u);
      toast('端末の合成音声で読み上げています');
    } else toast('この教材には単語音声がありません。「文中で聞く」を使ってください。');
  }

  // Step 3: chunk meaning
  step3(body) {
    body.append(this.togglesEl, this.weakBar(), h('div.chunks', this.lesson.chunks.map(c => this.chunkRow(c))));
    this.renderWeak();
  }

  // Step 4: repetition of independently re-synthesized natural clause groups.
  step4(body) {
    const s = settings();
    this.repeatUnits = buildRepeatUnits(this.lesson);
    const gapSel = h('select', { 'aria-label': 'ポーズの長さ', onchange: e => setSetting('repeatGap', +e.target.value) },
      [[1, '短め（×1.0）'], [1.5, 'ふつう（×1.5）'], [2, '長め（×2.0）'], [3, 'たっぷり（×3.0）']].map(([v, l]) => h('option', { value: v, selected: v === s.repeatGap }, l)));
    const cntSel = h('select', { 'aria-label': '繰り返し回数', onchange: e => setSetting('repeatCount', +e.target.value) },
      [1, 2, 3].map(v => h('option', { value: v, selected: v === s.repeatCount }, `${v}回ずつ`)));
    this.recCheck = h('input', { type: 'checkbox' });
    this.status = h('div.repeat-status', { 'aria-live': 'polite' }, 
      h('div.st-main', h('span.st-label'), h('span.st-text', { lang: 'en' })),
      h('button.btn.sm', { onclick: () => this.cancelTask() }, '■ 停止'),
      h('div.st-bar', h('div.st-fill')));
    this.startBtn = h('button.btn.primary.lg.wide', { onclick: () => this.runRepeat(0) }, '▶ リピーティング開始');
    this.onTaskCancel = () => { this.startBtn.disabled = false; this.setStatus('idle'); };
    this.setStatus('idle');

    const units = h('div.repeat-units', this.repeatUnits.map((u, i) =>
      h('div.repeat-unit', { dataset: { repeatIndex: String(i) } },
        h('button.cplay.repeat-play', { type: 'button', 'aria-label': `お手本再生: ${u.label}` }, '▶'),
        h('div.ctext',
          h('p.repeat-unit-label', u.label),
          h('p.tx-en', u.en),
          u.ja ? h('p.tx-ja', u.ja) : null),
        h('button.btn.sm.repeat-start', { type: 'button', 'aria-label': `${u.label}から練習` }, 'ここから'))));
    units.addEventListener('click', e => {
      const row = e.target.closest('[data-repeat-index]');
      if (!row) return;
      const idx = +row.dataset.repeatIndex;
      const unit = this.repeatUnits[idx];
      if (!unit || this.tok) return;
      if (e.target.closest('.repeat-play')) {
        this.cancelTask();
        this.player.clearAB();
        this.player.unlock();
        this.player.playRange(unit.start, unit.end);
      } else if (e.target.closest('.repeat-start')) {
        this.runRepeat(idx);
      } else if (e.target.closest('.ctext') && !this.maskedTarget(e.target)) {
        this.runRepeat(idx);
      }
    });

    body.append(
      h('div.card',
        h('div.opts', h('label', h('span.small', '声を出す時間'), gapSel), h('label', h('span.small', '回数'), cntSel),
          Recorder.supported() ? h('label.check', this.recCheck, ' 練習を録音する') : null),
        this.startBtn),
      this.togglesEl,
      this.status,
      units,
      this.compareSlot = h('div'));
  }
  setStatus(kind, u, sec) {
    if (!this.status) return;
    const label = this.status.querySelector('.st-label');
    const fill = this.status.querySelector('.st-fill');
    this.status.dataset.kind = kind;
    this.setRepeatHighlight(u ? (this.repeatUnits || []).indexOf(u) : -1,
      kind === 'model' || kind === 'you' ? kind : null);
    const text = this.status.querySelector('.st-text');
    this.root.classList.toggle('running', kind === 'model' || kind === 'you');
    text.textContent = u ? (settings().showEn ? u.en : '（英文は非表示）') : '';
    fill.style.transition = 'none';
    fill.style.width = '0%';
    if (kind === 'model') label.textContent = `聞く番・${u.label}`;
    else if (kind === 'you') {
      label.textContent = `あなたの番・${u.label}`;
      fill.getBoundingClientRect();
      fill.style.transition = `width ${sec}s linear`;
      fill.style.width = '100%';
    } else label.textContent = '';
  }
  runRepeat(startIdx) {
    this.cancelTask();
    // A stopped run may still be saving its recording; start only after that.
    const run = this.repeatDone = (this.repeatDone || Promise.resolve())
      .then(() => this._runRepeat(startIdx)).catch(e => { console.error(e); toast('保存できませんでした: ' + (e.message || e), 5000); })
      .finally(() => { if (this.repeatDone === run) this.repeatDone = null; keepAwake(false); });
    this.player.unlock();
    return run;
  }
  async _runRepeat(startIdx) {
    if (this.step !== 4 || this.leaving) return;
    if (this.compare) { this.compare.destroy(); this.compare = null; }
    this.player.unlock();
    this.player.clearAB();
    const tok = this.tok = { cancel: false };
    const record = this.recCheck && this.recCheck.checked;
    const marks = [];
    if (record) {
      try { await this.recorder.start(); }
      catch (e) { this.tok = null; toast(micErrorMessage(e), 6000); return; }
    }
    this.startBtn.disabled = true;
    const { repeatGap, repeatCount } = settings();
    const units = this.repeatUnits || [];
    for (let i = Math.max(0, startIdx); i < units.length && !tok.cancel; i++) {
      const u = units[i];
      for (let k = 0; k < repeatCount && !tok.cancel; k++) {
        this.setStatus('model', u);
        if (!(await this.player.playThrough(u.start, u.end))) tok.cancel = true;
        if (tok.cancel) break;
        const gap = ((u.end - u.start) / this.player.effectiveRate) * repeatGap + 0.4;
        const responseStart = this.recorder.elapsed();
        this.setStatus('you', u, gap);
        await this.pause(tok, gap);
        if (tok.cancel) break;
        if (record) marks.push(...repeatRecordingMarks(u, responseStart, this.recorder.elapsed()));
      }
    }
    const finished = !tok.cancel;
    if (this.tok === tok) this.tok = null;
    this.startBtn.disabled = false;
    this.setStatus(finished ? 'done' : 'idle');
    if (finished) toast('おつかれさまでした！ 最後まで練習できました');
    if (record) {
      const r = await this.recorder.stop();
      if (r && marks.length) {
        const rec = await saveRecording({ lesson: this.lesson, ...r, mode: 'repeat', marks });
        toast('録音を保存しました（文の中の区切りは目安です）');
        if (this.step === 4 && !this.leaving) this.showCompare(rec, this.compareSlot);
      }
    }
  }

  // Step 5: shadowing + recording
  async step5(body) {
    const supported = Recorder.supported();
    this.recBtn = h('button.btn.rec.lg', { onclick: () => (this.recorder.recording ? this.finishShadowRec() : this.startShadowRec()), disabled: !supported || !this.lesson.audioUrl }, REC_LABEL);
    this.recState = h('div.rec-state', { 'aria-live': 'polite' });
    this.compareSlot = h('div');
    const recent = h('div.recent');
    this.levelSeg = h('div.seg.levels', { role: 'group', 'aria-label': '英文の見え方' }, SHADOW_TEXT.map(([v, l]) =>
      h('button', { type: 'button', dataset: { v }, onclick: () => this.setShadowText(v) }, l)));
    this.roundBtn = h('button.btn.primary.lg', { onclick: () => (this.tok ? this.cancelTask() : this.runRounds()), disabled: !this.lesson.audioUrl }, ROUND_LABEL);
    this.shadowFollowText = h('span.shadow-follow-text', { lang: 'en' });
    this.shadowFollow = h('div.shadow-follow', { role: 'status', 'aria-live': 'off' }, this.shadowFollowText);
    body.append(
      h('div.card.shadow-card',
        this.levelSeg,
        h('div.two', this.roundBtn, this.recBtn),
        h('button.btn.wide', { onclick: () => { if (this.busyRecording()) return; this.cancelTask(); this.player.unlock(); const ab = this.player.ab; this.player.playFrom(ab.on ? ab.a : 0); }, disabled: !this.lesson.audioUrl }, '▶ お手本だけで練習'),
        this.recState,
        supported ? null : h('p.hint', 'このブラウザでは録音できません。ボイスメモなどで録音したファイルを取り込んでください。')),
      this.compareSlot,
      this.shadowFollow,
      this.togglesEl,
      this.weakBar(),
      h('div.chunks', this.lesson.chunks.map(c => this.chunkRow(c))),
      h('div.row.wrap',
        h('button.btn.sm', { onclick: () => this.importRecording() }, '録音ファイルを取り込む'),
        h('a.btn.sm', { href: '#/recordings' }, '録音一覧')),
      recent);
    this.renderWeak();
    this.setShadowText(settings().shadowText);
    this.updateShadowFollow();
    const recs = (await listRecordings(this.lesson.id)).slice(0, 5);
    if (recs.length) {
      recent.append(h('h3', 'この教材の録音'), h('ul.rec-mini', recs.map(r => h('li',
        h('a', { href: `#/rec/${r.id}` }, `${new Date(r.createdAt).toLocaleString('ja-JP')}　${MODE_LABEL[r.mode] || ''}　${fmtTime(r.duration)}`)))));
    }
  }
  setShadowText(v) {
    if (!SHADOW_TEXT.some(([k]) => k === v)) v = 'full';
    setSetting('shadowText', v);
    $$('button', this.levelSeg).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    $$('.tx-en.revealed', this.body).forEach(x => x.classList.remove('revealed'));
    this.applyToggles();
  }
  /** Three passes over the text (or the A–B part) with less and less support. */
  async runRounds() {
    if (this.busyRecording()) return;
    this.cancelTask();
    this.player.unlock();
    const p = this.player, tok = this.tok = { cancel: false };
    const reset = () => { setLabel(this.roundBtn, ROUND_LABEL); this.recState.textContent = ''; };
    this.onTaskCancel = reset;
    setLabel(this.roundBtn, '■ 停止');
    for (let i = 0; i < SHADOW_TEXT.length; i++) {
      const [v, label] = SHADOW_TEXT[i];
      this.setShadowText(v);
      this.recState.textContent = `${i + 1}周目：${label}`;
      const ab = p.ab;
      const done = await p.playThrough(ab.on ? ab.a : 0, ab.on ? ab.b : (p.duration || this.lesson.duration));
      if (tok.cancel) return;
      if (!done) { this.tok = null; reset(); return; }
      if (i < SHADOW_TEXT.length - 1) await this.pause(tok, 1.5);
      if (tok.cancel) return;
    }
    this.tok = null;
    reset();
    keepAwake(false);
    this.prog = await markStep(this.lesson.id, 5);
    this.renderMeta();
    toast('3周できました！ 次は録音して聞き比べてみましょう', 4000);
  }
  async startShadowRec() {
    this.cancelTask();
    if (this.compare) { this.compare.destroy(); this.compare = null; }
    const p = this.player;
    p.unlock();
    const ab = p.ab;
    const from = ab.on ? ab.a : 0;
    const to = ab.on ? ab.b : (p.duration || this.lesson.duration);
    try { await this.recorder.start(); } catch (e) { toast(micErrorMessage(e), 6000); return; }
    if (this.step !== 5 || this.leaving) { await this.recorder.stop(); return; }
    this.lockBar(true);
    setLabel(this.recBtn, '■ 録音を終了');
    this.recBtn.classList.add('on');
    this.recRun = { from, to, rate: p.effectiveRate, leadIn: 0 };
    const ok = await p.playRange(from, to, { onEnd: () => setTimeout(() => this.finishShadowRec(), 400) });
    if (this.recRun) this.recRun.leadIn = this.recorder.elapsed();
    if (!ok) {
      if (this.finishing || !this.recorder.recording) return;
      await this.recorder.stop();
      this.recRun = null;
      this.lockBar(false);
      setLabel(this.recBtn, REC_LABEL);
      this.recBtn.classList.remove('on');
      toast('お手本を再生できませんでした。もう一度押してください。');
      return;
    }
    const tick = () => {
      if (!this.recorder.recording) return;
      this.recState.textContent = `録音中 ${fmtTime(this.recorder.elapsed())}`;
      this.recTimer = setTimeout(tick, 250);
    };
    tick();
  }
  finishShadowRec() {
    if (!this.finishP) this.finishP = this._finishShadowRec().finally(() => { this.finishP = null; });
    return this.finishP;
  }
  async _finishShadowRec() {
    if (!this.recorder.recording || !this.recRun) return;
    this.finishing = true;
    clearTimeout(this.recTimer);
    this.player.stop();
    const run = this.recRun;
    const r = await this.recorder.stop();
    this.finishing = false;
    this.recRun = null;
    this.lockBar(false);
    keepAwake(false);
    if (this.recBtn) { setLabel(this.recBtn, REC_LABEL); this.recBtn.classList.remove('on'); }
    if (this.recState) this.recState.textContent = '';
    if (!r || !r.blob.size) { toast('録音データが空でした'); return; }
    const rec = await saveRecording({
      lesson: this.lesson, ...r, mode: 'shadow',
      sync: { modelStart: run.from, leadIn: run.leadIn, rate: run.rate, offset: 0 }, from: run.from, to: run.to,
    });
    toast(this.leaving ? '録音を保存しました。「録音」から聞けます' : '録音を保存しました。下で聞き比べできます');
    if (this.step === 5 && !this.leaving) this.showCompare(rec, this.compareSlot);
  }
  async importRecording() {
    const f = await pickFile('audio/*,video/mp4,.m4a,.mp3,.wav,.aac,.webm,.caf');
    if (!f) return;
    const url = URL.createObjectURL(f);
    const duration = await audioDuration(url);
    URL.revokeObjectURL(url);
    const ab = this.player.ab;
    const from = ab.on ? ab.a : 0;
    const rec = await saveRecording({
      lesson: this.lesson, blob: f, mime: f.type || 'audio/mp4', duration, mode: 'import', name: f.name,
      sync: { modelStart: from, leadIn: 0, rate: 1, offset: 0 }, from,
    });
    toast('録音ファイルを取り込みました（開始位置がずれる場合は「ずれ補正」で調整）', 4000);
    this.showCompare(rec, this.compareSlot);
  }
  async showCompare(rec, slot) {
    if (this.compare) this.compare.destroy();
    const url = await recordingUrl(rec);
    const comments = (await reviewsFor(rec.id)).flatMap(r => r.comments);
    this.player.stop();
    this.compare = createCompare({ rec, lesson: this.lesson, recUrl: url, comments });
    slot.replaceChildren(h('div.card',
      h('h3', '聞き比べ'),
      this.compare.el,
      h('div.row.wrap',
        h('button.btn.sm', { onclick: async () => saveFile(await recordingBlob(rec), recordingFileName(rec), { preferShare: true }) }, '録音をファイルに保存'),
        h('a.btn.sm', { href: `#/rec/${rec.id}` }, '詳細・添削依頼'))));
    slot.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  // Step 6: translation + comprehension
  step6(body) {
    const L = this.lesson;
    const sents = h('div.sentences', L.sentences.map((s, i) => {
      const cs = L.chunks.filter(c => (s.chunkIds || []).includes(c.id));
      const play = cs.length ? () => this.playChunk({ start: cs[0].start, end: cs[cs.length - 1].end }) : null;
      return h('div.sentence',
        h('button.cplay', { type: 'button', onclick: e => { e.stopPropagation(); if (play) play(); }, disabled: !play, 'aria-label': `${i + 1}文目を再生` }, '▶'),
        h('div.ctext', h('p.tx-en', s.en), s.ja ? h('p.tx-ja', s.ja) : null));
    }));
    body.append(this.togglesEl, sents);

    let quizResult = null;
    if (L.quiz.length) {
      const answers = new Array(L.quiz.length).fill(-1);
      const resultEl = h('p.quiz-result', { 'aria-live': 'polite' });
      const qs = L.quiz.map((q, qi) => h('fieldset.quiz-q',
        h('legend', `Q${qi + 1}. ${q.q}`),
        q.choices.map((ch, ci) => h('label.choice',
          h('input', { type: 'radio', name: `q${qi}`, value: ci, onchange: () => { answers[qi] = ci; } }), ' ', ch))));
      body.append(h('h3', '内容の確認'), h('div.quiz', qs,
        h('button.btn', {
          onclick: () => {
            const left = answers.filter(a => a < 0).length;
            if (left) { resultEl.textContent = `あと${left}問、答えを選んでください`; return; }
            let score = 0;
            L.quiz.forEach((q, qi) => {
              const fs = qs[qi];
              $$('.choice', fs).forEach((lab, ci) => {
                lab.classList.toggle('correct', ci === q.answer);
                lab.classList.toggle('wrong', ci === answers[qi] && ci !== q.answer);
              });
              if (answers[qi] === q.answer) score++;
            });
            quizResult = { score, total: L.quiz.length };
            resultEl.textContent = `${L.quiz.length}問中 ${score}問 正解`;
          },
        }, '答え合わせ'), resultEl));
    }
    let doneBtn;
    const first = this.prog.ratings && this.prog.ratings.first;
    body.append(h('h3', 'ふりかえり'),
      first != null ? h('p.small', `最初に聞いたとき: 「${RATINGS[first]}」`) : null,
      this.ratingRow('final', 'いま、通して聞くとどれくらい聞き取れますか？'),
      doneBtn = h('button.btn.primary.lg.wide', {
        onclick: async () => {
          const btn = doneBtn;
          btn.disabled = true;
          this.flush();
          const r = this.prog.ratings || {};
          this.prog = await addCompletion(L.id, {
            quizScore: quizResult ? quizResult.score : null, quizTotal: quizResult ? quizResult.total : null,
            firstRating: r.first ?? null, finalRating: r.final ?? null,
          });
          this.renderMeta();
          toast(`完了を記録しました（${this.prog.completions.length}回目）`);
          doneEl.replaceChildren(h('div.card.done-card',
            h('p', 'おつかれさまでした！ 完了履歴に記録しました。'),
            h('div.row.wrap.center',
              h('a.btn', { href: `#/lesson/${encodeURIComponent(L.id)}/5` }, 'もう一度シャドーイング'),
              h('a.btn', { href: '#/history' }, '学習記録を見る'),
              h('a.btn.primary', { href: '#/library' }, '次の教材を選ぶ'))));
        },
      }, 'この教材の完了を記録'));
    const doneEl = h('div');
    body.append(doneEl);
  }
}

export { blobUrl };
