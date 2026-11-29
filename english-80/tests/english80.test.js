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
