'use strict';
// The same three physical segments and winding numbers as in 3coil-wiring.gif.
function openThreeCoils(){
 if(!isDC())return;
 dcMovie=null;flowLesson=null;
 popup('3コイルの配線と転流',`
 <section class="threeStudy">
  <div class="flowNav">
   <button id="threeMap" aria-pressed="true">配線と回路図</button>
   <button id="threeChange" aria-pressed="false">コイル②の転流</button>
  </div>
  <div id="threeFig">
   <div class="threeBar"><span>銅片 A・B・C と巻線の接続</span><button class="outline" id="threeMotion" disabled>静止画</button></div>
   <img id="threeGif" src="3coil-wiring.gif" alt="＋ブラシから銅片Aに入った電流は、①を通る道と、②・銅片C・③を通る道に分かれ、銅片Bで合流して−ブラシに戻る。" width="1200" height="1620">
   <canvas id="threeStill" hidden width="1200" height="1620" role="img" aria-label="3コイルの接続。①はAとB、②はAとC、③はCとBをつなぐ。"></canvas>
   <p><strong>銅片 C は②と③の接続点です。</strong> この位置ではブラシが C に触れていなくても、電流は②から C を通って③へ進みます。</p>
   <div class="flowBottom"><button id="threeNext">ブラシが A と C をまたぐとどうなる？</button></div>
   <details><summary>3つのコイルに流れる電流の例</summary>
    <p>各コイルの抵抗が等しく、逆起電力と接触抵抗を無視した定常状態を考えます。①だけを通る道に対して、②と③を直列に通る道は抵抗が2倍です。全体が3 Aなら、①は2 A、②と③はそれぞれ1 Aです。回転中はこの比率から変わることがあります。</p>
   </details>
  </div>
  <div id="threeTurn" hidden>
   <h3>＋ブラシの接触先と電流の向き</h3>
   <div class="flowNav" id="threeSteps">
    <button>転流前</button><button>転流中</button><button>転流後</button>
   </div>
   <div id="threeArt"></div>
   <p id="threeRead" aria-live="polite"></p>
   <p class="threeNote">上は固定ブラシと回転する銅片、下は同じ位置の回路図です。電源の極性は一定で、−ブラシはこの間ずっと B に触れています。</p>
   <div class="flowBottom"><button id="threeBack">3コイルの配線に戻る</button></div>
  </div>
 </section>`,true);
 $('box').classList.add('contactBox','currentBox');
 const gif=$('threeGif'),still=$('threeStill'),toggle=$('threeMotion');
 const buttons=[...$('threeSteps').children];
 function motion(animate){
   gif.hidden=!animate;still.hidden=animate;
   toggle.textContent=animate?'静止画にする':'動かす';
 }
 function ready(){
   still.getContext('2d').drawImage(gif,0,0);
   toggle.disabled=false;
   motion(!matchMedia('(prefers-reduced-motion: reduce)').matches)
 }
 if(gif.complete&&gif.naturalWidth)ready();else gif.onload=ready;
 toggle.onclick=()=>motion(gif.hidden);
 function stage(n){
   const status=['A → ② → C','②の電流がゼロを通る瞬間','C → ② → A'][n];
   const desc=[
    '＋ブラシが A に触れています。電流の一部は A から②を通り、C と③を経て B に戻ります。もう一方は①を通ります。',
    '＋ブラシが A と C を一時的につなぎ、②の両端が短絡します。図は反転の途中で②の電流がゼロになる瞬間です。①と③には電流が流れ続けます。',
    '＋ブラシが C に移りました。電流の一部は C から②を逆向きに通り、A と①を経て B に戻ります。もう一方は③を通ります。'
   ][n];
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
   $('threeArt').innerHTML=threeCircuit(n,status);
   $('threeRead').innerHTML='<strong>'+status+'</strong>　'+desc
 }
 buttons.forEach((b,n)=>b.onclick=()=>stage(n));
 function page(turn){
   $('threeMap').setAttribute('aria-pressed',!turn);$('threeChange').setAttribute('aria-pressed',turn);
   $('threeFig').hidden=turn;$('threeTurn').hidden=!turn;
   if(turn)stage(0);
   $('box').scrollTop=0
 }
 $('threeMap').onclick=$('threeBack').onclick=()=>page(false);
 $('threeChange').onclick=$('threeNext').onclick=()=>page(true)
}

function threeCircuit(step,status){
 const path=(d,c,w=3)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
 const text=(x,y,s,c='#173251',sz=14)=>`<text x="${x}" y="${y}" fill="${c}" text-anchor="middle" font-size="${sz}" font-weight="700" dominant-baseline="central">${s}</text>`;
 const pill=(x,y,s,c='#16304c',fg='white')=>`<rect x="${x-15}" y="${y-12}" width="30" height="24" rx="3" fill="${c}"/>`+text(x,y,s,fg,16);
 const node=(x,y,s)=>pill(x,y,s,'#ffb96b','#5e3109');
 const b='#1b5ac8',g='#007b68',r='#d83e2d';
 const arrowhead=(x,y,a,c)=>`<path transform="translate(${x} ${y}) rotate(${a})" d="M7 0L-6 -5L-4 0L-6 5Z" fill="${c}"/>`;
 const turn=a=>[180+Math.cos(a*rad)*35,73+Math.sin(a*rad)*35];
 const upper=step!==2,lower=step!==0;
 const coil='q5 -15 10 0q5 -15 10 0q5 -15 10 0q5 -15 10 0';
 let s=`<svg viewBox="0 0 360 313" role="img" aria-label="${status}" stroke-linejoin="round" stroke-linecap="round">`;
 s+=text(57,32,'−ブラシ',b)+text(303,32,'＋ブラシ',r);
 s+=path('M29 73 H110',b,4)+path('M250 73 H331',r,4)+arrowhead(55,73,180,b)+arrowhead(303,73,180,r);
 s+='<circle cx="180" cy="73" r="54" fill="#1d344c"/>';
 for(const [letter,start] of [['A',-30],['B',210],['C',90]]){
   const a=start-30*step,light=letter==='B'||(letter==='A'?upper:lower);
   s+=`<path d="M180 73 L${180+52*cos(a-58)} ${73+52*sin(a-58)} A52 52 0 0 1 ${180+52*cos(a+58)} ${73+52*sin(a+58)} Z" fill="${light?'#ffb667':'#f2d8bc'}"/>`;
   s+=text(...turn(a),letter,'#592a08',17)
 }
 s+='<circle cx="180" cy="73" r="18" fill="#c0d1e1" stroke="#345473" stroke-width="4"/>';
 s+=pill(111,73,'−')+pill(249,73,'＋');
 s+=text(180,147,['＋は A に接触','＋は A と C に接触','＋は C に接触'][step]);
 s+=path('M13 165 H347','#ccdaeb',1);
 s+=path('M22 235 H70',b)+path('M290 235 H338',r);
 s+=path('M236 190 H175 M135 190 '+coil+' M135 190 H70 V235',b);
 s+=path('M236 280 H175 M135 280 '+coil+' M135 280 H70 V235',g);
 s+=arrowhead(112,190,180,b)+arrowhead(112,280,180,g);
 s+=text(148,206,'①',b,18)+text(148,296,'③',g,18);
 const mid=step===1?'#8091a6':step===0?g:b;
 s+=`<g transform="translate(236 190)rotate(90)">${path('M0 0H25 '+coil+' H90',mid)}</g>`;
 s+=text(214,235,'②',mid,19);
 if(step!==1)s+=arrowhead(236,step===0?262:207,step===0?90:-90,mid);
 else s+=text(171,235,'0 A',mid);
 if(upper)s+=path('M251 190 H290 V235',r,3.4);
 if(lower)s+=path('M251 280 H290 V235',r,3.4);
 if(upper)s+=arrowhead(268,190,180,r);
 if(lower)s+=arrowhead(268,280,180,r);
 s+=node(236,190,'A')+node(236,280,'C')+node(70,235,'B')+pill(304,235,'＋')+pill(40,235,'−');
 return s+'</svg>'
}
