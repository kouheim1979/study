const criteria='https://www.pref.kanagawa.jp/documents/63368/01_kyoutsu_zennichi.pdf', nav='https://www.ko-jukennavi.net/nyushi/hensachi/kanagawa/', refs={s126:[2026,'85748'],s125:[2025,'82638'],s225:[2025,'82646'],s224:[2024,'76787'],parta:[2025,'82659'],partb:[2025,'82672']};
const rid=r=>r[0]+'|'+r[1], rec=r=>verified[rid(r)];
function deviation(r){return rec(r).dev||{value:scores[rid(r)]??null,label:'市進・2027年春入試（80％の目安）',source:nav}}
let assumptions={};try{assumptions=JSON.parse(localStorage.getItem('k27-assumptions')||'{}')||{}}catch{}
function ref(r,i){const d=rec(r),c=d.c;if(c.creative||!d.h.h)return null;for(const k of (i===1?['s126','s125','parta']:['s225','s224','partb'])){const b=d.b[k];if(!b)continue;if(!k.startsWith('part')&&b.max!==1000+c.special[i-1]*100)continue;return {...b,k,year:refs[k][0],source:'https://kanagaku.com/archives/'+refs[k][1]}}return null}
function fields(r,i){const c=rec(r).c,b=ref(r,i);if(!b)return [];let a=[],em=c.emphasis[i-1],n=r[0];if(em.includes('[調]'))a.push(['record'+i,(i===1?'内申':'態度')+'の重点化後の得点率（％）',100,'県の指定どおりに加重した得点 ÷ 加重後の満点 × 100']);if(em.includes('[学]')){let factor=({金沢:.7,横須賀大津:.2,大船:1,東:.5,有馬:1,上溝:2,神奈川総合:1})[n];if(factor===undefined)throw Error('missing factor '+n);a.push(['bonus'+i,'学力検査の重点化で加わる見込み点',100*factor,'例：英語が1.5倍なら、英語の予想点の0.5倍。複数科目は加算分の合計。'])}if(c.special[i-1]&&!b.subtotal)a.push(['special'+i,'特色検査の予想得点率（％）',100,'予想する特色検査得点 ÷ その満点 × 100']);return a}
function maxRaw(c){return c.subjects==='英国数'?300:c.subjects.includes('から１教科')?400:500}
function calc(r,i){
const d=rec(r),c=d.c;if(c.creative)return {msg:'学力検査なし'};if(!d.h.h)return {msg:'新校・実績なし'};
const b=ref(r,i);if(!b)return {msg:'比較資料なし'};
const elem=document.getElementById(i===1?'grade':'att'), f=fields(r,i), vals=assumptions[rid(r)]||{};
if(!elem.value||!elem.validity.valid)return {msg:i===1?'内申を入力':'態度を入力'};
if(f.some(([k,,max])=>vals[k]==null||vals[k]===''||!Number.isFinite(+vals[k])||+vals[k]<0||+vals[k]>max))return {msg:'追加条件を入力'};
const w=c.w,pct=f.some(([k])=>k==='record'+i)?+vals['record'+i]:+elem.value*100/(i===1?135:27);
const raw=maxRaw(c),bonus=f.find(x=>x[0]==='bonus'+i), bm=bonus?.[2]??0, bv=bonus?+vals[bonus[0]]:0,sv=c.special[i-1]&&!b.subtotal?+vals['special'+i]:0;
const p=Math.max(0,Math.ceil((b.value-pct*(i===1?w[0]:w[3])-sv*c.special[i-1])*(raw+bm)/(100*(i===1?w[1]:w[2]))-bv-1e-9));
return {p,msg:p>raw?raw+'点超':p+'点'+(raw!==500?'／'+raw:'')}}
function points(r,i){return calc(r,i).p??null}
function label(r,i){return calc(r,i).msg}
function details(r,stage){
const d=rec(r),c=d.c,dlg=document.querySelector('dialog'),box=document.querySelector('#detail');box.replaceChildren();
function line(tag,txt){let e=document.createElement(tag);e.textContent=txt;box.append(e);return e}
function link(u,t){if(!u)return;const e=line('a',t);e.href=u;e.target='_blank';e.rel='noopener';box.append(document.createTextNode('　'))}
line('h2',r[0]+'高校'+(r[1]==='－'?'':'・'+r[1]));line('p','普通科 ｜ 希望者 '+r[2]+'人 ／ 募集 '+r[3]+'人');
campusDetail(box,r);line('h3','通学の目安');line('p',d.route);link(d.access,'交通の出典');link(d.url,d.h.h?'学校公式サイト':'新校の公式案内');
line('h3','偏差値の目安');let dv=deviation(r);line('p',(dv.value??'対象外')+' ｜ '+dv.label);link(dv.source,'偏差値の資料');
line('h3','志願変更締切時の倍率推移');if(d.h.note)line('p',d.h.note);let seq=d.h.h||d.h.formerH;if(!d.h.h)line('p','参考：前身の'+d.h.former+'高校（新校の実績には含めません）');seq.forEach((v,j)=>{const row=line('div',(2025+j)+'年度　'+v.toFixed(2)+'倍');let bar=document.createElement('span');bar.className='bar';bar.style.width=(v/Math.max(...seq)*85)+'%';row.append(bar)});link(historySource,'県の倍率資料');if(d.h.mergerSource)link(d.h.mergerSource,'県の再編案内');
line('h3','選考基準・過去のボーダー');line('p',c.subjects+(c.exam?' ／ '+c.exam:''));link(criteria+'#page='+c.page,'2027年度の県選考基準');
if(c.creative)line('p','クリエイティブスクールの普通科です。学力検査を行わないため、学力検査の当日点と通常のS値ボーダーは対象外です。');
else for(const i of [1,2]){let w=c.w;line('h4','第'+i+'次選考');line('p',(i===1?'内申：学力':'学力：態度')+'＝'+(i===1?w.slice(0,2):w.slice(2)).join('：')+(c.special[i-1]?' ／ 特色 '+c.special[i-1]:''));if(c.emphasis[i-1])line('p','重点化：'+c.emphasis[i-1]);
let b=ref(r,i);if(b){line('p',b.year+'年度の参考S値：'+b.value+'／'+b.max+(b.subtotal?'（特色検査を除く参考値）':''));link(b.source,'過去の追跡調査・出典')}else line('p',d.h.h?'比較できる過去の資料がありません。':'2027年度開校のため、新校としての合格実績はありません。');
let out=document.createElement('strong');let fs=fields(r,i);
for(const [k,txt,max,help] of fs){let l=line('label',txt+'（0〜'+max+'）'),e=document.createElement('input');e.dataset.stage=i;e.type='number';e.min=0;e.max=max;e.step='any';e.inputMode='decimal';e.value=assumptions[rid(r)]?.[k]??'';l.append(e);line('small',help);e.oninput=()=>{(assumptions[rid(r)]??={})[k]=e.value;out.textContent='学力検査の目安：'+label(r,i);e.reportValidity();render()}}
out.textContent='学力検査の目安：'+label(r,i);box.append(document.createElement('br'),out)}
if(!c.creative&&[1,2].some(i=>fields(r,i).length)){let btn=line('button','この学校の追加条件を保存'),msg=line('small','');msg.setAttribute('role','status');btn.onclick=()=>{for(const e of box.querySelectorAll('input'))if(!e.reportValidity())return;try{let old=JSON.parse(localStorage.getItem('k27-assumptions')||'{}')||{};old[rid(r)]=assumptions[rid(r)]||{};localStorage.setItem('k27-assumptions',JSON.stringify(old));msg.textContent='この学校の条件を保存しました'}catch{msg.textContent='保存できませんでした'}}}
line('p','過去の参考値は県が公表した合格最低点ではありません。年度や配点が変わるため、試算は合格を保証しません。');dlg.showModal();dlg.scrollTop=0;if(stage){const e=box.querySelector('input[data-stage="'+stage+'"]');if(e){e.focus({preventScroll:true});e.scrollIntoView({block:"center"})}}}
