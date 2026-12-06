import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const read=(f,expr)=>runInNewContext(readFileSync('dist/'+f,'utf8')+';'+expr);
const rows=read('data.js','data'), sites=read('campus.js','campuses');
assert.equal(rows.length,114);assert.equal(Object.keys(sites).length,112);assert.equal(new Set(rows.map(r=>r[0])).size,112);
const min=t=>Number(t.slice(0,2))*60+Number(t.slice(-2));
for(const [n] of rows){const s=sites[n];assert(s&&s.formal&&s.address&&s.zip&&s.area&&s.station&&s.nearest&&s.url,n);
assert(s.lat>34.9&&s.lat<35.7&&s.lon>138.8&&s.lon<139.9,n);
assert(s.googleVerified&&s.googleSource&&s.coordSource&&s.checkSource,n);
for(const t of Object.values(s.trips)){
if(t.minutes!=null){assert(t.arrival<='08:20'&&min(t.arrival)-min(t.departure)===t.minutes,n);assert.equal(t.railMinutes+t.busMinutes+t.waitMinutes+t.walkMinutes,t.minutes,n);assert(t.source&&t.sources.length>=2,n);}
if(t.month!=null)assert(t.month>0&&t.month<t.three&&t.three<t.six&&t.fareSource&&t.farePath,n);
}}
assert.equal(readFileSync('dist/verification.csv','utf8').trim().split(/\r?\n/).length,113);
console.log('114 course rows, 112 campuses, geographic bounds, documented fares and timetable arithmetic passed.');
