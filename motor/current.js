'use strict';
// Each screen follows conventional current. Layout keeps the + brush on the right, as in the end view.
let flowLesson=null;
const flowSteps=[
 {name:'回路全体',headline:'右の＋から出て、左の−へ戻る',options:['全体','上の道を追う','下の道を追う'],texts:[
 '右の黒い＋ブラシが入口です。電流は銅片から２つの道に分かれ、コイルを通って左の銅片で合流し、−ブラシから電源に戻ります。',
 '上の道を強調しています。右の銅片から上のコイルを通って、左の銅片に出ます。下の道にも同時に電流が流れています。',
 '下の道も入口と出口は同じです。どちらを通っても、最後は左の−ブラシから電源に戻ります。'
 ],detail:'断面図の銅色の輪は、互いに絶縁された銅片の集まりです。銅片どうしをコイルがつないでいます。この例では 2 A が 1 A ずつに分かれ、合流すると 2 A に戻ります。'},
 {name:'コイルの中',headline:'⊙ と ⊗ は、同じ線の行きと帰り',options:['A から入る','B から入る'],texts:[
 'コイルの１巻きだけを見ます。銅片 A から入った電流は下の線を奥へ進み、奥で折り返して上の線を手前に戻り、銅片 B から次のコイルへ進みます。',
 '入口を銅片 B に変えると、上の線を奥へ進み、奥で折り返して下の線を手前に戻ります。同じ線を逆向きに通っています。'
 ],detail:'⊙ は矢の先がこちらを向く「手前へ」、⊗ は矢羽根が見える「奥へ」。１本の銅線が断面を２回通るので、両方の印が見えます。'},
 {name:'電流の反転',headline:'入口が替わると、同じコイルで逆に流れる',options:['転流前','転流の中央','転流後'],texts:[
 '黄色が注目するコイルです。＋ブラシが下の銅片 A に触れます。上の道へ進む電流は、黄色のコイルを A から B へ通ります。下の道には A から直接流れます。',
 '＋ブラシが A と B の両方に触れ、黄色のコイルの両端を一時的につなぎます。図はそのコイルの電流がちょうどゼロになった瞬間です。ほかの巻線には流れ続けます。',
 '＋ブラシの下に銅片 B が来ました。下の道へ進む電流は、同じ黄色のコイルを B から A へ通ります。電源の＋と−はそのままです。'
 ],detail:'銅片とコイルは一緒に回り、ブラシは固定されています。図では＋側の接触に注目し、−側の接触をひとまとめにしています。'},
 connectionLesson
];
function openCurrent(tab=0){
 if(!isDC())return;
 dcMovie=null;
 flowLesson={tab,phase:0,on:true,run:!matchMedia('(prefers-reduced-motion: reduce)').matches,t:0};
 const body='<section class="flowStudy">'+
 '<div class="flowNav lessonNav">'+[3,0,1,2].map(i=>'<button data-flowtab="'+i+'">'+flowSteps[i].name+'</button>').join('')+'</div>'+
 '<div class="flowTitle"><h3 id="flowHeadline"></h3><button role="switch" aria-label="モーターに通電" aria-checked="true" id="flowOn" hidden></button></div>'+
 '<canvas id="flowArt" role="img" width="720" height="564"></canvas>'+
 '<div class="flowBar"><button class="icon" id="flowPlay"></button><div class="flowNav" id="flowChoices"></div></div>'+
 '<div id="flowReading" aria-live="polite"></div>'+
 '<div class="flowBottom"><button id="flowNext"></button></div>'+
 '<p class="dcNote" id="modelNote"></p></section>';
 popup('電流の通り道',body,true);
 $('box').classList.add('contactBox','currentBox');
 $('boxbody').querySelectorAll('[data-flowtab]').forEach(b=>b.onclick=()=>changeFlowTab(+b.dataset.flowtab));
 $('flowPlay').onclick=()=>{flowLesson.run=!flowLesson.run;setFlowPlay()};
 $('flowOn').onclick=()=>{
   const v=flowLesson;v.on=!v.on;showConnection(v);paintFlow()
 };
 $('flowNext').onclick=()=>{
   const v=flowLesson;
   if(v.tab===2){openDCMovie();return}
   if(v.tab===3){
     if(v.phase<2){changeFlowPhase(v.phase+1);$('box').scrollTop=0}
     else changeFlowTab(0);
     return
   }
   changeFlowTab(v.tab+1)
 };
 changeFlowTab(tab);
}
function setFlowPlay(){button('flowPlay',flowLesson.run?'pause':'play',flowLesson.run?'電流の表示を一時停止':'電流の表示を再生',19)}
function changeFlowTab(n){
 const v=flowLesson;v.tab=n;
 const s=flowSteps[n];
 $('boxbody').querySelector('.flowStudy').classList.toggle('motorMap',n===3);
 $('flowOn').hidden=n!==3;
 $('flowPlay').disabled=false;
 if(n!==3)$('modelNote').textContent='矢印と動く点は電流の向きです。２極の重ね巻きの例で、配線を見やすく広げた模式図です。';
 $('boxbody').querySelectorAll('[data-flowtab]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.flowtab===n));
 $('flowHeadline').textContent=s.headline;
 $('flowChoices').innerHTML=s.options.map((a,i)=>'<button data-flowstep="'+i+'">'+a+'</button>').join('');
 $('flowChoices').querySelectorAll('button').forEach(b=>b.onclick=()=>changeFlowPhase(+b.dataset.flowstep));
 if(n!==3)$('flowNext').innerHTML=icon(n===2?'zoom':'layers',18)+['コイルの中を見る','電流が反転する理由を見る','ブラシの接触を拡大する'][n];
 setFlowPlay();changeFlowPhase(0);$('box').scrollTop=0
}
function changeFlowPhase(n){
 const v=flowLesson;v.phase=n;v.t=0;
 const s=flowSteps[v.tab];
 $('flowChoices').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.flowstep===n));
 if(v.tab===3){showConnection(v);paintFlow();return}
 $('flowReading').innerHTML='<p>'+s.texts[n]+'</p><p>'+s.detail+'</p>';
 $('flowArt').setAttribute('aria-label',s.headline+'。'+s.texts[n]);
 paintFlow()
}
function flowTick(dt){
 if(!flowLesson?.run||(flowLesson.tab===3&&!flowLesson.on))return;
 flowLesson.t+=dt;paintFlow()
}
function paintFlow(){
 if(!flowLesson||!$('flowArt'))return;
 const surf=surface($('flowArt'),3);if(!surf)return;
 const {c,w,h}=surf,{t,tab,phase}=flowLesson;
 if(tab===3){paintConnection(c,w,h,flowLesson);return}
 const navy='#142943',guide='#536986',send='#dc4c32',ret='#195fc8',top='#145fd9',bottom='#007968',yellow='#ffcb42',orange='#bd5912',pale='#b9c8dc';
 c.save();c.scale(w/360,h/282);
 const text=(s,x,y,sz=13,color=navy,b=650)=>txt(c,s,x,y,sz,color,b);
 function run(pts,col,weight=3.2,move=true,offset=0,spacing=43){
   line(c,pts,col,weight);
   if(!move)return;
   let pos=mod(t*37+offset,spacing);
   for(let i=1;i<pts.length;i++){
     const [x,y]=pts[i-1],dx=pts[i][0]-x,dy=pts[i][1]-y,len=Math.hypot(dx,dy);
     if(!len)continue;
     for(;pos<len;pos+=spacing)circle(c,x+dx*pos/len,y+dy*pos/len,3.3,col,'#fff',1.1);
     pos-=len
   }
 }
 function chevron(x,y,angle,col,size=9.5){tip(c,[x,y],angle*rad,col,size)}
 const coils=(x1,x2,y,h,n)=>seq(0,1,k=>[x1+(x2-x1)*k,y-Math.abs(sin(k*180*n))*h],.011);
 function pill(x,y,w,label,col,fs=13){
   rect(c,x-w/2,y-10,w,20,6,'#fff',col+'42',.8);text(label,x,y+.4,fs,col,720)
 }
 const copperBlock=(x,y,w,h,name='',on=true)=>{
   const shades=on?['#df712e','#ffbf7d','#ed8d41']:['#d3ad94','#f9dabc','#d9a580'];
   rect(c,x,y,w,h,2,grad(c,[x,y],[x+w,y],shades),'#995028',1);
   if(name)text(name,x+w/2,y+h/2+.3,15,'#592906',750)
 };
 function brush(x,y,sign){
   rect(c,x,y-12,38,24,3,grad(c,[0,y-12],[0,y+12],['#405570','#121f33']),'#13263c',1);
   text(sign,x+19,y+.5,19,'#fff',740)
 }
 function source(){
   const y=27;
   run([[233,y],[338,y],[338,172],[319,172]],send,3.7);
   run([[41,172],[22,172],[22,y],[127,y]],ret,3.7);
   chevron(295,y,0,send);chevron(338,94,90,send);chevron(22,84,-90,ret);chevron(78,y,0,ret);
   rect(c,126,9,108,36,9,'#fff','#b7c9df',1.1);text('直流電源',180,y,13,navy);
   circle(c,126,y,11,ret);circle(c,234,y,11,send);text('−',126,y,16,'white');text('＋',234,y,15,'white');
   brush(39,172,'−');brush(283,172,'＋');
   text('ブラシ',54,146,12.4);text('ブラシ',305,146,12.4);
 }
 if(tab===0){
   source();
   text('2 A',68,49,14,ret);text('2 A',294,49,14,send);
   copperBlock(77,154,18,36);copperBlock(265,154,18,36);
   text('銅片',84,205,12.2,orange);text('銅片',276,205,12.2,orange);
   const left=107,right=253;
   line(c,[[95,172],[left,172]],ret,3.6);line(c,[[265,172],[right,172]],send,3.6);
   // Show exactly where conventional current crosses the two sliding contacts.
   for(const [x,col] of [[283,send],[77,ret]]){
     const crossing=[[x+8,172],[x-10,172]];
     line(c,crossing,'white',5.7);line(c,crossing,col,2.8);
     chevron(x-10,172,180,'white',10.2);chevron(x-9,172,180,col,8);
   }
   for(const i of [0,1]){
     const y=i?243:100,sg=i?1:-1,lit=phase===0||phase===i+1,col=lit?(i?bottom:top):pale;
     const pts=[[right,172],[right,y],...coils(212,148,y,12,6),[left,y],[left,172]];
     run(pts,col,lit?3.6:2.4,lit,0);
     chevron(227,y,180,col);chevron(119,y,180,col);
     chevron(right,172+sg*47,90*sg,col);chevron(left,172+sg*38,-90*sg,col);
     text('コイルの列',180,y-27,13,lit?col:guide);
     pill(180,y+16,45,'1 A',lit?col:guide);
   }
   circle(c,right,172,5.1,send,'white',1.3);circle(c,left,172,5.1,ret,'white',1.3);
   text('分かれる',215,172,14,send);text('合流',132,172,14,ret);

 }else if(tab===1){
   const A=phase===0,sg=A?1:-1;
   const T=[122,119],B=[122,221],T2=[268,52],B2=[268,154];
   // A single turn in oblique view. Only the two long sides pierce the front plane.
   path(c,[[78,97],[257,16],[312,16],[132,97]],'#e5effe');
   path(c,[[78,97],[257,16],[257,176],[78,257]],'#e7f1ff73','#cbdcf4',1);
   rect(c,230,14,76,173,10,'#e8effa92','#bdd0e8',1);
   rect(c,83,85,74,172,9,'#ffffff94','#9cb5d2',1);
   text('奥',268,30,14,guide);text('手前',121,71,14,guide);
   const p=[[50,221],B,B2,T2,T,[50,119]];
   line(c,p,'#96451e',11);line(c,p,'#f4a15c',8);
   run(A?p:p.slice().reverse(),A?top:bottom,3.4,true,0,37);
   const dir=Math.atan2(-67,146)/rad;
   chevron(199,186,dir+(A?0:180),A?top:bottom,12);
   chevron(190,88,dir+(A?180:0),A?top:bottom,12);
   chevron(268,104,-90*sg,A?top:bottom,12);
   copperBlock(17,103,33,32,'B',!A);copperBlock(17,205,33,32,'A',A);
   text(A?'出口':'入口',34,89,13,A?ret:send);text(A?'入口':'出口',34,192,13,A?send:ret);
   chevron(80,119,A?180:0,A?top:bottom);chevron(84,221,A?0:180,A?top:bottom);
   currentSymbol(c,...T,sg,11,true);currentSymbol(c,...B,-sg,11);
   pill(183,131,65,A?'手前へ':'奥へ',A?top:bottom,13);
   pill(183,231,65,A?'奥へ':'手前へ',A?top:bottom,13);
   text('折り返し',316,103,13,navy);
   text('黄色の輪で、同じ導体の電流を比較',180,269,12.6,guide);
 }else{
   source();
   const before=phase===0,after=phase===2;
   const yy=172+(phase-1)*28,ay=yy+28,by=yy-28;
   copperBlock(77,154,18,36);
   rect(c,251,83,32,178,4,'#f2e3d9','#efd3bf',.7);
   copperBlock(251,by-27,31.5,54,'B',!before);
   copperBlock(251,ay-27,31.5,54,'A',!after);
   if(!after)line(c,[[282,Math.max(ay-27,161)],[282,183]],bottom,3);
   if(!before)line(c,[[282,161],[282,Math.min(by+27,183)]],bottom,3);
   const pt1=[251,by],pt2=[251,ay];
   for(const i of [0,1]){
     const y=i?252:85,sg=i?1:-1,col=i?bottom:top;
     const from=[227,i?ay:by],touch=i?!after:!before;
     run([i?pt2:pt1,from],touch?send:guide,3.1,touch);
     const pts=[from,[227,y],...coils(191,138,y,10,5),[106,y],[106,172],[95,172]];
     run(pts,col,3.3,true,5);
     chevron(197,y,180,col);chevron(113,y,180,col);chevron(106,172+sg*30,-90*sg,col);
     text('ほかの巻線',165,i?269:61,12.5,col)
   }
   circle(c,106,172,5.1,ret,'white',1.3);
   const coil=[[227,ay],[185,201],...seq(0,1,k=>[185-11*Math.abs(sin(k*180*5)),193-42*k],.01),[185,143],[227,by]];
   const col=before?top:after?bottom:'#687788';
   line(c,coil,yellow,10);
   run(before?coil:coil.slice().reverse(),col,3.1,after||before,0,28);
   if(before||after){
     const lineTip=(q,z)=>chevron((q[0]+z[0])/2,(q[1]+z[1])/2,Math.atan2(z[1]-q[1],z[0]-q[0])/rad+(before?0:180),col,10);
     lineTip(coil[0],coil[1]);lineTip(coil.at(-2),coil.at(-1))
   }
   for(const y of [by,ay])circle(c,227,y,4.1,navy,'white',1);
   pill(141,172,53,before?'A → B':after?'B → A':'0 A',col,13);
   text('銅片',267,70,12.5,orange);

 }
 c.restore()
}
