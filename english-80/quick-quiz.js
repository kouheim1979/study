/* ENGLISH 80 — お手軽4択モード。発話の習熟度（english80_state_v1）とは別に記録する。
 * 選択肢 = 正解 + 意味が違う構文 2つ（English80QuickMeanings）+ 形の誤り 1つ（English80QuickDistractors）。
 * 2つの表は DATA.patterns と同じ順（P01〜P80）。kindle.html にも同じ表が入っている（テストで照合）。 */
window.English80QuickFactory = function createQuick(data, wrong, storage, meanings) {
  const KEY = "english80.quick.v1";
  const fresh = () => ({ weak: {}, recent: [], sessions: 0, last: null });
  const clean = (x) => {
    const out = fresh();
    if (!x || typeof x !== "object") return out;
    if (x.weak && typeof x.weak === "object") {
      data.patterns.forEach((p) => { const n = Number(x.weak[p.id]); if (n > 0) out.weak[p.id] = n; });
    }
    if (Array.isArray(x.recent)) out.recent = x.recent.filter((v) => typeof v === "string").slice(-240);
    out.sessions = Number(x.sessions) || 0;
    if (x.last && typeof x.last === "object") out.last = { correct: Number(x.last.correct) || 0, total: Number(x.last.total) || 0 };
    return out;
  };
  let saved = fresh();
  try { saved = clean(JSON.parse(storage.getItem(KEY) || "null")); } catch (_) { /* unreadable: start fresh */ }
  const save = () => { try { storage.setItem(KEY, JSON.stringify(saved)); } catch (_) { /* memory only */ } };

  const shuffle = (list) => {
    const b = list.slice();
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const strip = (s) => s.replace(/\[\[|\]\]/g, "");

  const bank = data.patterns.map((p, i) => ({
    p,
    items: p.examples.map((e) => {
      const m = e.tpl.match(/\[\[(.*?)\]\]/);
      if (!m) return null;
      const forms = (wrong[i] || []).filter((x) => x !== m[1]);
      const senses = ((meanings || [])[i] || []).filter((x) => x !== m[1]);
      if (forms.length + senses.length < 3) return null;
      return { p, e, ans: m[1], forms, senses, before: strip(e.tpl.slice(0, m.index)), after: strip(e.tpl.slice(m.index + m[0].length)) };
    }).filter(Boolean)
  })).filter((x) => x.items.length);

  const makeChoices = (x) => {
    const senses = shuffle(x.senses).slice(0, 2);
    return shuffle([x.ans, ...senses, ...shuffle(x.forms).slice(0, 3 - senses.length)]);
  };

  let q = [], idx = 0, answers = [], chosen = null, showHint = false, done = false, size = 10;

  const start = (n = 10, mode = "all") => {
    size = [5, 10, 20].includes(Number(n)) ? Number(n) : 10;
    const weak = shuffle(bank.filter((x) => saved.weak[x.p.id] > 0));
    const rest = shuffle(bank.filter((x) => !saved.weak[x.p.id]));
    const half = Math.ceil(size / 2);
    const pool = mode === "weak" ? weak : [...weak.slice(0, half), ...shuffle([...weak.slice(half), ...rest])];
    q = shuffle(pool.slice(0, size)).map((x) => {
      const unseen = x.items.filter((y) => !saved.recent.includes(y.e.id));
      const item = shuffle(unseen.length ? unseen : x.items)[0];
      return { ...item, choices: makeChoices(item) };
    });
    idx = 0; answers = []; chosen = null; showHint = false; done = q.length === 0;
  };
  // Returns the answered item so the UI can read it aloud
  const answer = (i) => {
    if (done || chosen !== null || !q[idx] || !Number.isInteger(i) || i < 0 || i >= q[idx].choices.length) return null;
    const x = q[idx];
    chosen = i;
    const ok = x.choices[i] === x.ans;
    answers.push({ item: x, ok, picked: x.choices[i] });
    if (ok) delete saved.weak[x.p.id];
    else saved.weak[x.p.id] = (saved.weak[x.p.id] || 0) + 1;
    saved.recent = [...saved.recent.filter((id) => id !== x.e.id), x.e.id].slice(-240);
    save();
    return { item: x, ok };
  };
  const next = () => {
    if (done || chosen === null) return;
    idx++; chosen = null; showHint = false;
    if (idx >= q.length) {
      done = true;
      saved.sessions++;
      saved.last = { correct: answers.filter((x) => x.ok).length, total: q.length };
      save();
    }
  };
  const hint = () => { showHint = true; };
  const reset = () => { saved = fresh(); q = []; answers = []; idx = 0; chosen = null; done = true; save(); };
  const exportData = () => JSON.parse(JSON.stringify(saved));
  const importData = (x) => { saved = clean(x); save(); };

  const speakBtn = (x) => `<button class="btn btn-secondary btn-sm" data-speak="${esc(x.e.en)}" aria-label="英文を聞く">▶ 聞く</button>`;
  const sizeButtons = () => {
    const weakCount = bank.filter((x) => saved.weak[x.p.id] > 0).length;
    return `<div class="quick-sizes">${[5, 10, 20].map((n) => `<button class="chip ${n === size ? "active" : ""}" data-action="quick-quiz-start" data-count="${n}">${n}問</button>`).join("")}${weakCount ? `<button class="chip" data-action="quick-quiz-start" data-count="${size}" data-scope="weak">苦手だけ（${weakCount}構文）</button>` : ""}</div>`;
  };

  const renderDone = () => {
    const correct = answers.filter((x) => x.ok).length;
    const misses = answers.filter((x) => !x.ok);
    return `<div class="card complete-card"><span class="pill success">4択クイズ 完了</span>
      <div class="complete-score mt-12"><strong>${correct}</strong><span> / ${q.length}問 正解</span></div>
      <p class="muted">${q.length ? "次は選択肢なしで、声に出して言ってみましょう。" : "苦手な構文はありません。全構文から始めましょう。"}</p>
      ${misses.length ? `<h3 class="mt-12">間違えた文</h3><div class="missed-list">${misses.map(({ item: x }) => `<div class="missed-item"><strong>${esc(x.e.en)}</strong><span class="muted">${esc(x.e.jp)}</span><div class="flex-row mt-8">${speakBtn(x)}<button class="btn btn-secondary btn-sm" data-open-pattern="${esc(x.p.id)}">解説</button><button class="btn btn-secondary btn-sm" data-action="start-instant-for" data-pid="${esc(x.p.id)}">この構文を練習</button></div></div>`).join("")}</div>` : ""}
      <div class="grid-2 mt-12"><button class="btn btn-secondary" data-action="back-home">ホームへ</button><button class="btn btn-primary" data-action="quick-quiz-start" data-count="${size}">もう一度</button></div>
      ${sizeButtons()}</div>`;
  };

  const render = () => {
    if (done || !q[idx]) return renderDone();
    const x = q[idx], answered = chosen !== null, ok = answered && x.choices[chosen] === x.ans;
    const correct = answers.filter((a) => a.ok).length;
    const options = x.choices.map((v, i) => {
      const cls = !answered ? "" : v === x.ans ? "is-right" : i === chosen ? "is-wrong" : "is-rest";
      return `<button class="quick-choice ${cls}" data-action="quick-quiz-answer" data-choice="${i}" ${answered ? "disabled" : ""}><span class="quick-key">${"ABCD"[i]}</span><span>${esc(v)}</span>${cls === "is-right" ? '<span class="quick-mark">✓</span>' : cls === "is-wrong" ? '<span class="quick-mark">×</span>' : ""}</button>`;
    }).join("");
    const why = !answered || ok ? "" : x.senses.includes(x.choices[chosen])
      ? `「${esc(x.choices[chosen])}」だと、この日本語とは意味が変わります。`
      : `この文では「${esc(x.choices[chosen])}」の形は使えません。`;
    const feedback = answered ? `
      <div class="result-box quick-feedback" role="status">
        <div class="flex-between"><strong class="${ok ? "text-success" : "text-danger"}">${ok ? "正解！" : "もう少し！"}</strong>${speakBtn(x)}</div>
        ${why ? `<p class="mt-8">${why}</p>` : ""}
        <button class="btn btn-primary btn-block mt-12" data-action="quick-quiz-next">${idx === q.length - 1 ? "結果を見る" : "次の問題"} →</button>
        <p class="mt-12"><strong>${esc(x.p.pattern)}</strong>　${esc(x.p.meaning)}</p>
        <p class="muted mt-8">${esc(x.p.grammar)}</p>
        <p class="muted mt-8">${esc(x.p.pitfall)}</p>
      </div>` : showHint
        ? `<p class="quick-hint">${esc(x.p.grammar)}</p>`
        : '<button class="btn btn-ghost btn-sm mt-8" data-action="quick-quiz-hint">ヒントを見る</button>';
    return `<div class="card quick-card">
      <div class="flex-between"><strong>お手軽4択</strong><button class="btn btn-secondary btn-sm" data-action="back-home">やめる</button></div>
      <div class="session-progress mt-12"><span>問題 ${idx + 1} / ${q.length}</span><div class="bar-track" role="progressbar" aria-label="進捗" aria-valuenow="${answers.length}" aria-valuemin="0" aria-valuemax="${q.length}"><div class="bar-fill" style="width:${answers.length / q.length * 100}%"></div></div><span class="muted">${correct}問正解</span></div>
      <p class="quick-jp">${esc(x.e.jp)}</p>
      <p class="quick-en" lang="en">${esc(x.before)}<span class="quick-blank">${answered ? esc(x.ans) : "＿＿＿"}</span>${esc(x.after)}</p>
      <div class="quick-choices">${options}</div>
      ${feedback}
      ${idx === 0 && !answered ? sizeButtons() : ""}
    </div>`;
  };
  return { start, answer, next, hint, render, reset, exportData, importData, bank, inspect: () => ({ q, idx, answers, chosen, done, saved }) };
};
window.English80QuickDistractors = [["I amn't","I be","I is"],["I work of","I working as","I works as"],["I'm in charge at","I'm in charge to","I in charge of"],["I'm good on","I good at","I'm good of"],["I'm interested at","I interested in","I'm interested of"],["I usually am to","I usually to","I usually does"],["I tend at","I tends to","I tending to"],["I prefers","I prefer to","I am prefer"],["I'm get","I getting","I'm gets"],["It take me","It takes I","It taking me"],["I wants to","I want at","I wanting to"],["I'd like at","I would likes to","I'd liking to"],["I'm go to","I going to","I'm going at"],["I'm plan to","I planning to","I'm planning at"],["I'm thinking to","I thinking of","I'm thinks of"],["I'm look forward to","I looking forward to","I'm looking forward at"],["I hopes","I hoping","I am hope"],["I've decide to","I has decided to","I've decided at"],["I'd rather to","I would rathering","I'd rathered"],["I'm about at","I about to","I'm abouting to"],["I thinks","I thinking","I am think"],["I doesn't think","I don't thinks","I not think"],["In me opinion,","On my opinion,","In my opinions of"],["I feels like","I feeling like","I feel likes"],["I'm worry about","I worried about","I'm worried at"],["I glad","I'm gladly to","I'm glads"],["I'm surprise that","I surprised that","I'm surprised of"],["I agrees with","I am agree with","I agreeing with"],["To being honest,","To be honesty,","For be honest,"],["It seem like","It seeming like","It seems likes"],["Do you knows","Does you know","Do you knowing"],["Could you tells me","Could you telling me","Could you told me"],["How long do it take to","How long does it takes to","How long does it take at"],["How often does you","How often do you to","How often are you to"],["What kinds is","What kind at","What kind does"],["What do you means by","What does you mean by","What do you meaning by"],["How about to","How abouted","How about at"],["Is there some of any","Are there is any","Is there be any"],["I were wondering if","I was wonder if","I was wondering of"],["Have you hear about","Has you heard about","Have you heard at"],["Could you to","Could you does","Could you doing"],["Would you minds","Would you mind to","Would you minding"],["Can I to","Can I does","Can I doing"],["Is it okay if me","Is it okay of I","Does it okay if I"],["Why doesn't we","Why don't we to","Why don't we doing"],["Let's to","Let's does","Let's doing"],["How about us to","How about we to","How about we does"],["Shall I to","Shall me","Shall I does"],["Please make sure at","Please makes sure to","Please making sure to"],["I'd appreciate it if you could to","I'd appreciate it if you can to","I'd appreciate it if you could does"],["I has to","I have at","I having to"],["I needs to","I need at","I needing to"],["You should to","You shoulds","You should doing"],["You doesn't have to","You don't has to","You don't have at"],["I'm suppose to","I supposed to","I'm supposed at"],["I might to","I mights","I might doing"],["It possible that","It's possibly that","It's possible of"],["You'd better to","You'd betters","You'd bettering"],["I'm able at","I able to","I'm abling to"],["It's important at","It important to","It's importantly to"],["I use to","I used at","I was use to"],["I've be to","I has been to","I've been at to"],["I has never","I've never been to have","I've never to"],["I has been","I've be","I've being"],["I has just","I just to","I just does"],["I hasn't","I haven't to","I not have"],["I still am to","I'm still to","I'm still is"],["I currently am to","I'm currently to","I'm current"],["I'm use to","I used at","I'm used at"],["It's be","It been","It's being"],["It depend on","It depends at","It depending on"],["What if to","What if does","What if of"],["The reason why does","The reason of why","The reasons why is"],["If to","If of","If does"],["Even though of","Even though to","Even thought"],["That's why to","That why","That's why of"],["As soon than","As soon at","As sooner as"],["in case of to","in cases that of","in case to"],["Speaking to of","Speak of to","Speaking at"],["As far than I know,","As far as I knows,","As farther as I know,"]];
// 文としては成り立つ形だが、その構文の日本語訳とは意味がはっきり違うもの（P01〜P80の順）
window.English80QuickMeanings = [["I wasn't","I have"],["I work for","I work with"],["I'm interested in","I'm tired of"],["I'm interested in","I'm worried about"],["I'm good at","I'm worried about"],["I never","I rarely"],["I have to","I used to"],["I avoid","I need"],["I'm not","I'm no longer"],["It costs me","It gives me"],["I have to","I used to"],["I used to","I forgot to"],["I used to","I'm afraid to"],["I used to","I'm afraid to"],["I'm tired of","I'm proud of"],["I'm used to","I'm opposed to"],["I doubt","I remember"],["I've forgotten to","I've refused to"],["I'd never","I had to"],["I used to","I forgot to"],["I doubt","I wish"],["I'm sure","I hope"],["For example,","In addition,"],["I regret","I'm tired of"],["I'm excited about","I'm proud of"],["I'm afraid","I'm sorry"],["I'm afraid that","I'm glad that"],["I disagree with","I'm confused by"],["For example,","By the way,"],["I doubt","I wish"],["Do you remember","Do you like"],["Did you tell me","Should I tell you"],["How often do you","How much does it cost to"],["Where do you","Why do you"],["How many","Whose"],["What do you think of","What do you know about"],["What happened to","How was"],["Do we need any","Is this the only"],["I'm glad","I made sure"],["Have you been to","Have you finished"],["Should I","Did you"],["Do you enjoy","Have you finished"],["Should I","Did I"],["Is it true that I","Do you know why I"],["Why did we","When did we"],["Don't","You must"],["How did we","Why did we"],["Did I","Can you"],["Please don't","You don't have to"],["I'm surprised that you could","I'm not sure if you could"],["I want to","I used to"],["I'm afraid to","I used to"],["You can't","You didn't"],["You must not","You have to"],["I'm afraid to","I used to"],["I must","I can't"],["It's certain that","It's a shame that"],["You can't","You don't need to"],["I'm afraid to","I'm about to"],["It's impossible to","It's easy to"],["I want to","I'm going to"],["I'm going to","I've heard about"],["I've already","I've always"],["I'll be","I wasn't"],["I never","I rarely"],["I've already","I've always"],["I'm no longer","I was never"],["I'm no longer","I was never"],["I used to","I'm tired of"],["It'll be","It isn't"],["It has nothing to do with","It belongs to"],["Even if","Unless"],["The place where","The first time"],["Unless","Although"],["Because","Unless"],["That's when","That's where"],["Before","Unless"],["until","even though"],["Instead of","Because of"],["For example,","To make matters worse,"]];
