// Home: today's progress, where to continue, reviews that are due, and the lesson list.
import { h, $$, fmtTime, todayKey, icon } from '../util.js';
import { listLessons, LEVELS } from '../lessons.js';
import { allProgress, getResume, getDaily, streakDays, reviewDueAt, STEPS } from '../progress.js';
import { lessonPeaks, waveform, barsFor } from '../waveform.js';
import { settings } from '../settings.js';

const state = { q: '', level: '', theme: '', fav: false, sort: 'default', open: false };

function todayCard(daily) {
  const sec = daily[todayKey()] || 0;
  const goal = (settings().dailyGoal || 10) * 60;
  const streak = streakDays(daily);
  const min = Math.floor(sec / 60);
  return h('a.today', { href: '#/history', 'aria-label': `今日の学習 ${min}分、目標 ${goal / 60}分。学習記録を開く` },
    h('div.today-main', '今日の練習 ', h('b', `${min}分`), h('span.small', `目標 ${goal / 60}分`)),
    h('div.today-side', sec >= goal ? '目標達成！' : streak ? `${streak}日連続` : '今日から始めよう'),
    h('div.progress', h('div', { style: { width: `${Math.min(100, (sec / goal) * 100)}%` } })));
}

/** The lesson to open next, shown by the sound of its own recording. */
function hero(l, resume) {
  if (!l) return null;
  const step = (resume && resume.step) || 1;
  const wave = waveform('', null, barsFor(Math.min(innerWidth, 820) - 72, 6));
  lessonPeaks(l).then(p => wave.setPeaks(p));
  wave.setProgress(resume ? (resume.pos || 0) / (l.duration || 1) : 0);
  return h('a.resume', { href: `#/lesson/${encodeURIComponent(l.id)}/${step}${resume ? `?t=${resume.pos || 0}` : ''}` },
    h('div.t', { lang: 'en' }, l.title),
    l.titleJa ? h('div.rs-ja', l.titleJa) : null,
    wave,
    h('div.rs-foot', h('span', resume ? `${STEPS[step - 1].title}の続きから` : 'この教材から始める'), h('span.rs-go', icon('play'))));
}

export async function libraryView(root) {
  const [lessons, progress, resume, daily] = await Promise.all([listLessons(), allProgress(), getResume(), getDaily()]);
  const themes = [...new Set(lessons.map(l => l.theme).filter(Boolean))].sort();
  const levels = LEVELS.filter(lv => lessons.some(l => l.level === lv));

  const list = h('div.lesson-list', { 'aria-live': 'polite' });
  const countEl = h('span.small');
  const search = h('input.search', { type: 'search', placeholder: 'タイトル・本文・テーマで検索', value: state.q, 'aria-label': '教材を検索' });
  search.addEventListener('input', () => { state.q = search.value; draw(); });

  const chipRow = (items, key, allLabel) => {
    const row = h('div.chips.scroll', { role: 'radiogroup' },
      [['', allLabel], ...items.map(i => [i, i])].map(([v, label]) => h('button.chip', {
        type: 'button', role: 'radio', 'aria-checked': String(state[key] === v),
        onclick: e => {
          state[key] = v;
          $$('.chip', row).forEach(b => b.setAttribute('aria-checked', 'false'));
          e.currentTarget.setAttribute('aria-checked', 'true');
          draw();
        },
      }, label)));
    return row;
  };
  const favToggle = h('button.chip', { type: 'button', 'aria-pressed': String(state.fav), onclick: e => { state.fav = !state.fav; e.currentTarget.setAttribute('aria-pressed', String(state.fav)); draw(); } }, 'お気に入りだけ');
  const sortSel = h('select', { 'aria-label': '並び順', onchange: e => { state.sort = e.target.value; draw(); } },
    [['default', 'おすすめ順'], ['level', 'レベル順'], ['recent', '最近練習した順'], ['short', '短い順']].map(([v, l]) => h('option', { value: v, selected: state.sort === v }, l)));

  function draw() {
    const q = state.q.trim().toLowerCase();
    let items = lessons.filter(l =>
      (!state.level || l.level === state.level) &&
      (!state.theme || l.theme === state.theme) &&
      (!state.fav || (progress.get(l.id) || {}).favorite) &&
      (!q || [l.title, l.titleJa, l.theme, l.description, l.text, l.level].join(' ').toLowerCase().includes(q)));
    const lvIdx = l => { const i = LEVELS.indexOf(l.level); return i < 0 ? 99 : i; };
    if (state.sort === 'level') items.sort((a, b) => lvIdx(a) - lvIdx(b));
    if (state.sort === 'recent') items.sort((a, b) => ((progress.get(b.id) || {}).updatedAt || 0) - ((progress.get(a.id) || {}).updatedAt || 0));
    if (state.sort === 'short') items.sort((a, b) => (a.duration || 0) - (b.duration || 0));
    countEl.textContent = `${items.length}件`;
    list.replaceChildren(...(items.length ? items.map(l => card(l, progress.get(l.id))) : [h('p.empty', '条件に合う教材がありません。')]));
  }

  const now = Date.now();
  const due = lessons.map(l => ({ l, at: reviewDueAt(progress.get(l.id)) }))
    .filter(x => x.at != null && x.at <= now).sort((a, b) => a.at - b.at).slice(0, 3);
  const resumeLesson = resume && lessons.find(l => l.id === resume.lessonId);
  const filters = h('div.filters', { hidden: !state.open },
    search,
    chipRow(levels, 'level', 'すべてのレベル'),
    chipRow(themes, 'theme', 'すべてのテーマ'),
    h('div.row.wrap', favToggle, sortSel));
  const filterBtn = h('button.btn.sm.filter-btn', {
    type: 'button', 'aria-expanded': String(state.open),
    onclick: () => { state.open = !state.open; filters.hidden = !state.open; filterBtn.setAttribute('aria-expanded', String(state.open)); },
  }, icon('filter'), '絞り込み');
  root.replaceChildren(
    h('div.page',
      hero(resumeLesson || lessons[0], resumeLesson ? resume : null),
      todayCard(daily),
      due.length ? h('section.due',
        h('h2', '復習の時期です'),
        due.map(({ l }) => h('a.due-item', { href: `#/lesson/${encodeURIComponent(l.id)}/5` },
          h('span.t', l.title), h('span.small', 'シャドーイングから')))) : null,
      h('div.list-head', h('h1', '教材'), countEl, h('span.grow'), filterBtn, h('a.btn.sm', { href: '#/mine' }, '自分の教材')),
      filters,
      list));
  draw();
}

function card(l, p) {
  p = p || { steps: {}, completions: [], totalSec: 0 };
  const done = Object.keys(p.steps || {}).length;
  const wave = waveform('', null, 24);
  lessonPeaks(l).then(ps => (ps ? wave.setPeaks(ps) : wave.remove()));
  wave.setProgress(Math.min(6, done) / 6);
  return h('a.lesson-card', { href: `#/lesson/${encodeURIComponent(l.id)}/${p.lastStep || 1}` },
    h('div.lc-main',
      h('div.t', { lang: 'en' }, l.title, p.favorite ? h('span.star', { role: 'img', 'aria-label': 'お気に入り' }, icon('star')) : null),
      l.titleJa ? h('div.lc-ja', l.titleJa) : null,
      h('div.lc-meta', h('span.lv', l.level || '—'), l.theme ? h('span', l.theme) : null, h('span', fmtTime(l.duration)), l.kind === 'user' ? h('span', '自分の教材') : null)),
    h('div.lc-side', { role: 'img', 'aria-label': `6ステップ中 ${Math.min(6, done)}つ完了` }, wave,
      h('span', p.completions.length ? `完了 ${p.completions.length}回` : `${Math.min(6, done)} / 6`)));
}
