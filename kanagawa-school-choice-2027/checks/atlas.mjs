// node checks/atlas.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const read = f => readFileSync('dist/' + f, 'utf8');
const ctx = {document: {getElementById: () => null}, localStorage: {getItem: () => null, setItem() {}}, scores: {}};
vm.createContext(ctx);
vm.runInContext(['data.js', 'campus.js', 'verified.js', 'detail.js'].map(read).join(';\n') + ';this.rows=data;this.sites=campuses', ctx);
const {rows, sites} = ctx;

// 入試データと学校
assert.equal(rows.length, 114);
assert.equal(Object.keys(sites).length, 112);
assert.equal(new Set(rows.map(r => r[0])).size, 112);
assert.equal(rows.reduce((a, r) => a + r[2], 0), 37395);
assert.equal(rows.reduce((a, r) => a + r[3], 0), 30622);
for (const [n] of rows) {
  const s = sites[n];
  assert(s && s.formal && s.address && s.zip && s.area && s.station && s.nearest && s.url, n);
  assert(s.lat > 34.9 && s.lat < 35.7 && s.lon > 138.8 && s.lon < 139.9, n);
  assert(s.googleVerified && s.googleSource && s.coordSource && s.checkSource, n);
  for (const k of ['trips', 'fareRail', 'busFare', 'fareOptions']) assert(!(k in s), n + ' still has ' + k);
}
assert(!read('campus.js').includes('北山田'), '北山田発のデータが残っています');

// 当日点の目安（仮定なしは旧版と同じ計算）
const run = code => vm.runInContext(code, ctx);
run('profile.grade=100;profile.att=20;profile.special=null;profile.equal=false;');
assert.equal(run('label(data[2],1)+"/"+label(data[2],2)'), '270点/305点'); // 岸根
assert.equal(run('data.filter(r=>points(r,1)!=null).length'), 75);
run('profile.special=60;profile.equal=true;');
assert.equal(run('data.filter(r=>points(r,1)!=null).length'), 107);
assert.equal(run('data.filter(r=>calc(r,1).approx).length'), 32);

// 静的ページ
assert.equal(read('verification.csv').trim().split(/\r?\n/).length, 113);
for (const p of ['index.html', 'guide.html', 'ratio.html', 'about.html', 'privacy.html', 'verification.html']) {
  const h = read(p);
  assert(h.includes('<header class="mast">') && h.includes('<footer class="foot">'), p + ' の見出し部・フッター');
  assert(!/<!-- data:[\w-]+ -->\s*<!-- \/data -->/.test(h), p + ' に未生成の data 部分があります（node tools/build.mjs）');
}
console.log('114 course rows, 112 campuses, no commute data, calculation regression and static pages passed.');
