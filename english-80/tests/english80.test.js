#!/usr/bin/env node
/*
 * ENGLISH 80 — regression tests (no dependencies).
 * Run from the repository root:  node english-80/tests/english80.test.js
 *
 * Loads the data / audio / SRS / chat script blocks of index.html into a sandbox
 * (the UI script is skipped) and checks:
 *  - the original 80 patterns × 20 examples are intact
 *  - answer judging (contractions, numbers, curly quotes, negation, pattern fixed part)
 *  - SRS storage key, settings migration and re-grading of a misrecognised answer
 *  - the offline conversation engine
 */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);

function makeWindow(initialStorage) {
  const store = Object.assign({}, initialStorage || {});
  const localStorage = {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  };
  const win = { localStorage, _store: store };
  const ctx = vm.createContext({ window: win, console, setTimeout, clearTimeout, Date, Math, JSON });
  // 0: data, 1: audio engine, 2: SRS store, 3: chat engine (4: UI — needs a DOM, skipped)
  for (let i = 0; i < 4; i++) vm.runInContext(scripts[i], ctx, { filename: `index.html#script${i}` });
  return win;
}

let passed = 0;
const failures = [];
const pending = [];
function test(name, fn) {
  const ok = () => { passed++; console.log("  ✓ " + name); };
  const fail = (err) => { failures.push(name); console.log("  ✗ " + name + "\n    " + (err && err.message)); };
  try {
    const out = fn();
    if (out && typeof out.then === "function") pending.push(out.then(ok, fail));
    else ok();
  } catch (err) {
    fail(err);
  }
}

const win = makeWindow();
const DATA = win.ENGLISH80_DATA;
const AUDIO = win.English80Audio;
const ex = (id) => {
  for (const p of DATA.patterns) {
    const e = p.examples.find((x) => x.id === id);
    if (e) return e;
  }
  throw new Error("example not found: " + id);
};
const judge = (id, answer) => {
  const e = ex(id);
  return AUDIO.evaluateAnswer(answer, e.en, e.alts, { tpl: e.tpl });
};

console.log("Original 80 data");
test("8 categories, 80 patterns P01–P80, 20 examples each (1,600)", () => {
  assert.strictEqual(DATA.categories.length, 8);
  assert.strictEqual(DATA.patterns.length, 80);
  DATA.patterns.forEach((p, i) => {
    assert.strictEqual(p.id, "P" + String(i + 1).padStart(2, "0"));
    assert.strictEqual(p.examples.length, 20, p.id);
  });
});
test("1,600 unique example sentences, ids unique, templates match sentences", () => {
  const all = DATA.patterns.flatMap((p) => p.examples);
  assert.strictEqual(new Set(all.map((e) => e.en)).size, 1600);
  assert.strictEqual(new Set(all.map((e) => e.id)).size, 1600);
  all.forEach((e) => {
    assert.ok(/\[\[.+?\]\]/.test(e.tpl), e.id + " has no fixed part");
    assert.strictEqual(e.tpl.replace(/\[\[|\]\]/g, ""), e.en, e.id);
  });
});
test("Original 80 data is byte-for-byte unchanged (HANDOFF rule)", () => {
  // If the data is changed on purpose, update this hash in the same commit.
  const line = html.split("\n").find((l) => l.startsWith("window.ENGLISH80_DATA = "));
  const hash = require("crypto").createHash("sha256").update(line + "\n").digest("hex");
  assert.strictEqual(hash, "db9cfb5304e322b0d16952c4c1a5652b41f2662108ed5514fcbeb255e956a5df",
    "オリジナル80のデータ（ENGLISH80_DATA）が変更されています");
});
test("every pattern keeps its dialogue and 4 drills", () => {
  DATA.patterns.forEach((p) => {
    assert.ok(p.dialogue.length >= 2, p.id);
    ["subject", "tense", "negative", "question"].forEach((k) => assert.ok(p.drills[k] && p.drills[k].en && p.drills[k].jp, p.id + " " + k));
  });
});

console.log("Answer judging");
test("exact and expanded contractions pass", () => {
  assert.ok(judge("P01_03", "I'm free after six today.").passed);
  assert.ok(judge("P01_03", "I am free after six today").passed);
});
test("iPhone curly apostrophes pass", () => {
  assert.ok(judge("P01_03", "I’m free after six today").passed);
});
test("digits from speech recognition match number words", () => {
  const r = judge("P01_03", "I'm free after 6 today");
  assert.ok(r.passed);
  assert.strictEqual(r.score, 100);
  assert.ok(judge("P10_02", "It takes me 10 minutes to walk to the station").passed);
});
test("'s / 'd use the next word: it's been = it has been, you'd better = you had better", () => {
  assert.ok(judge("P70_01", "It has been a long time since we last met").passed);
  assert.ok(judge("P70_01", "It’s been a long time since we last met").passed);
  assert.ok(judge("P58_01", "You had better take an umbrella today").passed);
});
test("can't = cannot = can not", () => {
  const e = { en: "I can't make it tonight.", tpl: "[[I can't]] make it tonight." };
  ["I cannot make it tonight", "I can not make it tonight", "I can’t make it tonight"].forEach((a) =>
    assert.ok(AUDIO.evaluateAnswer(a, e.en, [], { tpl: e.tpl }).passed, a));
});
test("dropping a negation fails (meaning flips)", () => {
  const r = judge("P22_01", "I think we can finish by five today");
  assert.ok(!r.passed);
  assert.ok(r.issues.some((t) => t.includes("否定")));
  assert.ok(!judge("P63_01", "I've been to Australia").passed);
});
test("adding a negation fails", () => {
  const r = judge("P01_03", "I'm not free after six today");
  assert.ok(!r.passed);
  assert.ok(r.issues.some((t) => t.includes("否定")));
});
test("missing the pattern's fixed part fails (I like to ≠ I'd like to)", () => {
  const e = { en: "I'd like to check in, please.", tpl: "[[I'd like to]] check in, please." };
  const r = AUDIO.evaluateAnswer("I like to check in please", e.en, [], { tpl: e.tpl });
  assert.ok(!r.passed);
  assert.ok(r.issues.some((t) => t.includes("固定部分")));
});
test("natural alternatives still pass, including ones with different polarity", () => {
  const r = judge("P16_03", "I can't wait for the weekend");
  assert.ok(r.passed);
  assert.strictEqual(r.matchType, "alternative");
});
test("small slips are tolerated", () => {
  assert.ok(judge("P01_02", "I'm a little nervous about interview").passed);
});
test("empty answer fails cleanly", () => {
  const r = judge("P01_03", "   ");
  assert.ok(!r.passed);
  assert.strictEqual(r.score, 0);
});

console.log("Learning record (SRS)");
test("storage key is unchanged and old saves keep their settings", () => {
  const old = { version: 1, settings: { theme: "light", accent: "en-GB", rate: 1.25, instantLimit: 0, aiProxyUrl: "", dailyGoal: 20 },
    patterns: { P01: { level: 3, attempts: 2, correct: 2, totalTimeMs: 0, timedCount: 0, seenIds: ["P01_01"], passedIds: ["P01_01"], unseenPassedIds: [], intervalIdx: 1, nextReviewAt: 1, lastPracticedAt: 1 } },
    weakWords: {}, daily: {}, totalStudySec: 60, totalSpeeches: 2 };
  const w = makeWindow({ english80_state_v1: JSON.stringify(old) });
  const s = w.English80Store.state;
  assert.strictEqual(s.settings.theme, "light");
  assert.strictEqual(s.settings.accent, "en-GB");
  assert.strictEqual(s.settings.instantLimit, 0);
  assert.strictEqual(s.settings.dailyGoal, 20);
  assert.strictEqual(s.settings.sessionSize, 10);
  assert.strictEqual(s.patterns.P01.level, 3);
  w.English80Store.save();
  assert.ok(w._store.english80_state_v1, "saved under english80_state_v1");
});
test("new users follow the device theme", () => {
  const w = makeWindow();
  assert.strictEqual(w.English80Store.state.settings.theme, "auto");
});
test("re-grading a misrecognised answer turns it into a correct attempt", () => {
  const w = makeWindow();
  const S = w.English80Store;
  S.recordAttempt({ pid: "P05", exampleId: "P05_01", passed: false, timeMs: 2000, missedWords: ["interested"], mode: "instant" });
  const dayKey = Object.keys(S.state.daily)[0];
  assert.strictEqual(S.state.patterns.P05.correct, 0);
  assert.strictEqual(S.state.weakWords.interested, 1);
  const out = S.reviseLastAttempt(true);
  const ps = S.state.patterns.P05;
  assert.ok(out && out.level >= 3);
  assert.strictEqual(ps.attempts, 1);
  assert.strictEqual(ps.correct, 1);
  assert.deepStrictEqual(ps.passedIds, ["P05_01"]);
  assert.strictEqual(S.state.daily[dayKey].instantTotal, 1);
  assert.strictEqual(S.state.daily[dayKey].instantCorrect, 1);
  assert.strictEqual(S.state.weakWords.interested, undefined);
  assert.strictEqual(S.reviseLastAttempt(true), null, "second revise is a no-op");
});
test("backup import ignores prototype keys", () => {
  const w = makeWindow();
  w.English80Store.importJSON('{"patterns":{},"__proto__":{"polluted":true},"settings":{"theme":"dark"}}');
  assert.strictEqual(({}).polluted, undefined);
  assert.strictEqual(w.English80Store.state.polluted, undefined);
  assert.strictEqual(w.English80Store.state.settings.theme, "dark");
});

test("review steps are 1/3/7/14/30 days and only move when a review was due", () => {
  const w = makeWindow();
  const S = w.English80Store;
  const DAY = 86400000;
  const days = (ps) => Math.round((ps.nextReviewAt - Date.now()) / DAY);
  let n = 0;
  const pass = () => S.recordAttempt({ pid: "P05", exampleId: "P05_" + String(++n).padStart(2, "0"), passed: true, timeMs: 2000, mode: "instant" });
  assert.strictEqual(pass().nextDays, 1, "first correct answer comes back tomorrow");
  for (let i = 0; i < 6; i++) pass();
  assert.strictEqual(days(S.state.patterns.P05), 1, "extra practice on the same day keeps the schedule");
  [3, 7, 14, 30].forEach((d) => {
    const ps = S.state.patterns.P05;
    ps.level = 4; ps.totalTimeMs = 9000 * ps.timedCount; // stay below Lv.5, which stretches the interval
    ps.nextReviewAt = Date.now() - 1000;
    pass();
    const got = days(S.state.patterns.P05);
    assert.ok(got === d || got === Math.round(d * 1.2), d + " days, got " + got);
  });
  S.recordAttempt({ pid: "P05", exampleId: "P05_01", passed: false, timeMs: 2000, mode: "instant" });
  assert.strictEqual(days(S.state.patterns.P05), 1, "a miss returns to one day");
});
test("a review scheduled for later today is already due this morning", () => {
  const w = makeWindow();
  const S = w.English80Store;
  const d = new Date();
  S.getPatternState("P05").nextReviewAt = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59).getTime();
  S.getPatternState("P06").nextReviewAt = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 1).getTime();
  assert.deepStrictEqual(Array.from(S.getDuePatterns(DATA.patterns), (p) => p.id), ["P05"]);
});
test("damaged saves are repaired instead of crashing", () => {
  const w = makeWindow({ english80_state_v1: '{"patterns":{"P01":{"level":3},"P02":null},"daily":null}' });
  const S = w.English80Store;
  assert.strictEqual(S.state.patterns.P01.level, 3);
  S.recordAttempt({ pid: "P01", exampleId: "P01_01", passed: true, timeMs: 1000, mode: "instant" });
  S.recordAttempt({ pid: "P02", exampleId: "P02_01", passed: true, timeMs: 1000, mode: "instant" });
  S.getDashboardStats(DATA);
});

test("listening alone never counts as speaking or passes Lv.2", () => {
  const S = makeWindow().English80Store;
  for (let i = 1; i <= 9; i++) S.markListened("P01", "P01_0" + i);
  assert.strictEqual(S.state.patterns.P01.level, 2);
  assert.strictEqual(S.state.patterns.P01.attempts, 0);
  assert.strictEqual(S.state.totalSpeeches, 0);
  assert.strictEqual(S.getStreakDays(), 1, "it still counts as a study day");
});
test("listening answers are not speeches, and well-known patterns are not listed as weak", () => {
  const S = makeWindow().English80Store;
  S.recordAttempt({ pid: "P01", exampleId: "P01_01", passed: true, timeMs: 0, mode: "listening" });
  S.recordAttempt({ pid: "P02", exampleId: "P02_01", passed: false, timeMs: 0, mode: "listening" });
  assert.strictEqual(S.state.totalSpeeches, 0);
  assert.deepStrictEqual(Array.from(S.getDashboardStats(DATA).weakRanking, (w) => w.id), ["P02"]);
});
test("review forecast counts upcoming days and leaves out what is due today", () => {
  const S = makeWindow().English80Store;
  const DAY = 86400000;
  S.getPatternState("P01").nextReviewAt = Date.now() - DAY;
  S.getPatternState("P02").nextReviewAt = Date.now() + DAY;
  S.getPatternState("P03").nextReviewAt = Date.now() + 3 * DAY;
  S.getPatternState("P04").nextReviewAt = Date.now() + 30 * DAY;
  assert.deepStrictEqual(Array.from(S.getReviewForecast(DATA.patterns, 7)), [1, 0, 1, 0, 0, 0, 0]);
});

console.log("Four-choice quiz");
const quickSrc = fs.readFileSync(path.join(__dirname, "..", "quick-quiz.js"), "utf8");
const loadQuick = (initial) => {
  const w = {}, store = Object.assign({}, initial);
  new Function("window", quickSrc)(w);
  const storage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; } };
  return { w, store, Q: w.English80QuickFactory(DATA, w.English80QuickDistractors, storage, w.English80QuickMeanings) };
};
test("all 80 patterns have 3 wrong forms and 2 other meanings, never equal to the answer", () => {
  const { w, Q } = loadQuick();
  assert.strictEqual(w.English80QuickDistractors.length, 80);
  assert.strictEqual(w.English80QuickMeanings.length, 80);
  assert.strictEqual(Q.bank.length, 80);
  Q.bank.forEach((b, i) => {
    assert.strictEqual(b.items.length, 20, b.p.id);
    b.items.forEach((x) => {
      const all = [x.ans, ...w.English80QuickDistractors[i], ...w.English80QuickMeanings[i]];
      assert.strictEqual(new Set(all.map((v) => v.toLowerCase())).size, 6, b.p.id + " " + all.join("|"));
      assert.ok(![...x.senses].some((v) => x.e.alts.some((a) => a === x.before + v + x.after)), x.e.id + " a choice equals an accepted answer");
    });
  });
});
test("each question: 4 different choices, one answer, two meanings, one form", () => {
  const { Q } = loadQuick();
  for (let r = 0; r < 20; r++) {
    Q.start(20);
    Q.inspect().q.forEach((x) => {
      assert.strictEqual(new Set(x.choices).size, 4);
      assert.strictEqual(x.choices.filter((c) => c === x.ans).length, 1);
      assert.strictEqual(x.choices.filter((c) => x.senses.includes(c)).length, 2);
    });
  }
});
test("old quiz records load; weak patterns, export, import and reset work", () => {
  const { Q, store } = loadQuick({ "english80.quick.v1": '{"weak":{"P03":2,"P04":0},"recent":["P03_01"],"sessions":4,"last":null}' });
  assert.deepStrictEqual(Q.exportData().weak, { P03: 2 });
  Q.start(10, "weak");
  const x = Q.inspect().q[0];
  assert.strictEqual(Q.inspect().q.length, 1);
  assert.strictEqual(Q.answer(x.choices.indexOf(x.ans)).ok, true);
  assert.strictEqual(Q.answer(0), null, "second tap is ignored");
  assert.deepStrictEqual(Q.exportData().weak, {});
  const backup = Q.exportData();
  Q.reset();
  assert.strictEqual(JSON.parse(store["english80.quick.v1"]).sessions, 0);
  Q.importData(backup);
  assert.strictEqual(Q.exportData().sessions, 4);
});

console.log("Kindle edition");
const kindle = fs.readFileSync(path.join(__dirname, "..", "kindle.html"), "utf8");
const kindleScripts = [...kindle.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const kwin = {};
new Function("window", kindleScripts[0])(kwin);
test("same patterns, sentences, translations and alternatives as the main app", () => {
  kwin.ENGLISH80_DATA.patterns.forEach((p, i) => {
    const o = DATA.patterns[i];
    ["id", "catId", "pattern", "meaning", "grammar", "usage", "nuance", "pitfall"].forEach((k) => assert.strictEqual(p[k], o[k], o.id + "." + k));
    assert.strictEqual(JSON.stringify(p.examples), JSON.stringify(o.examples.map((e) => ({ id: e.id, en: e.en, tpl: e.tpl, jp: e.jp, scene: e.scene, alts: e.alts }))), o.id);
  });
});
test("same four-choice tables as quick-quiz.js, and an order covering all 80", () => {
  const { w } = loadQuick();
  assert.strictEqual(JSON.stringify(kwin.ENGLISH80_FORMS), JSON.stringify(w.English80QuickDistractors));
  assert.strictEqual(JSON.stringify(kwin.ENGLISH80_SENSES), JSON.stringify(w.English80QuickMeanings));
  assert.deepStrictEqual(Array.from(kwin.ENGLISH80_ORDER).sort((a, b) => a - b), Array.from({ length: 80 }, (_, i) => i + 1));
});
test("script stays old-browser safe and self-contained", () => {
  const ui = kindleScripts[1];
  [/=>/, /\blet\s/, /\bconst\s/, /`/, /\bclass\s+\w+\s*\{/, /\bPromise\b/, /\bfetch\(/, /classList/, /\.closest\(/, /Object\.assign/, /\.includes\(/, /\.find\(/, /padStart/]
    .forEach((re) => assert.ok(!re.test(ui), "found " + re));
  assert.ok(!/<script[^>]+src=|<link|https?:\/\//.test(kindle.replace(kindleScripts[0], "")));
});

console.log("Offline conversation");
test("all 10 scenarios have Japanese and reply hints for every AI line", () => {
  const sc = win.English80AIChat.getScenarios();
  assert.strictEqual(sc.length, 10);
  sc.forEach((s) => {
    assert.ok(s.opening.en && s.opening.jp && s.opening.hint, s.id);
    s.turns.forEach((t, i) => {
      assert.ok(t.en && t.jp && Array.isArray(t.ack), s.id + " turn " + i);
      if (i < s.turns.length - 1) assert.ok(t.hint, s.id + " hint " + i);
    });
  });
});
test("script ends after the last turn and reacts to thanks", async () => {
  const C = win.English80AIChat;
  const sc = C.getScenario("travel");
  const history = [C.openingMessage(sc)];
  let res;
  for (let i = 0; i < sc.turns.length; i++) {
    history.push({ role: "user", text: i === 2 ? "Thank you so much!" : "Sure." });
    res = await C.reply(sc, history, history[history.length - 1].text, "");
    history.push({ role: "ai", text: res.text });
    if (i === 2) assert.ok(res.text.startsWith("You're very welcome!"));
    assert.strictEqual(!!res.ended, i === sc.turns.length - 1);
  }
});
test("pattern detection works with curly apostrophes", () => {
  const C = win.English80AIChat;
  const sc = C.getScenario("hotel");
  const fb = C.evaluateConversation(sc, [{ role: "user", text: "I’d like to check in. I was wondering if I could get a quiet room." }], DATA.patterns);
  const ids = fb.usedPatterns.map((p) => p.id);
  assert.ok(ids.includes("P12"), ids.join(","));
  assert.ok(ids.includes("P39"), ids.join(","));
});

Promise.all(pending).then(() => {
  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length) process.exit(1);
});
