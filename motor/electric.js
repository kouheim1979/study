'use strict';
// All readings and highlights use the same mechanical instant as the main canvas.
const electricalLesson = (() => {
 const topics = {
  im: [
   '外側のコイルに入った電流は、別の相から電源へ戻ります。U・V・W は電流のピークが少しずつずれます。',
   '外側のコイルは動きません。電流の強さと向きが順に変わると、磁界の位置（青い矢印）が移ります。',
   '磁界が棒を追い越すと、棒と両端の輪に電流が流れます。その電流が磁界から力を受け、かごごと軸を回します。'
  ],
  wr: [
   '外側の三相巻線に交流を流します。内側の巻線には、回る磁界が横切ることで別の電流が生まれます。',
   '三相の電流が作る磁界が先に進みます。回転子から見ると、磁界が通り過ぎるたびに巻線の電流が反転します。',
   '内側の巻線の電流が磁界から力を受けます。始動時はリングを通して抵抗をつなぎ、電流と回す力を調整します。'
  ],
  wf: [
   '外側の巻線には三相交流を流します。内側には別の電源からリングを通して直流を送り、電磁石にします。',
   '外側の磁界が回ります。内側は直流なので、回転子にできた N 極と S 極は回転子の上で位置が変わりません。',
   '回る磁界が回転子の電磁石を引きます。負荷が増すと角度のずれが大きくなり、同期中は同じ速さで回ります。'
  ],
  spm: [
   '電源から外側の巻線へ三相交流を流します。内側は表面に貼った永久磁石なので、給電する配線はありません。',
   '外側の電流が順に変わると、磁界も順に移ります。内側の赤と青は、回転子の表面に固定した磁石です。',
   '少し先を進む磁界が表面の磁石を引きます。磁界との角度のずれを保ったまま、同じ速さで軸が回ります。'
  ],
  ipm: [
   'インバータが外側の三相巻線に電流を流します。内側の鉄心に埋め込んだ永久磁石には、給電しません。',
   '外側の電流が回転磁界を作ります。内側には磁石と鉄があるので、向きによって磁束の通りやすさが変わります。',
   '磁石を引く力に加え、磁束が通りやすい向きに鉄心がそろおうとする力も、軸を回すのに使えます。'
  ],
  syn: [
   '三相交流が流れるのは外側の巻線です。内側は切り込みのある鉄心で、永久磁石も給電用の巻線もありません。',
   '外側の電流が回転磁界を作ります。磁束は空気のすき間を通りにくく、鉄がつながった部分を通りやすい性質があります。',
   '磁束が通りやすい方向を磁界にそろえるように、鉄心が引かれます。磁界が進むので、軸も続けて回ります。'
  ],
  dc: [
   '＋ブラシから整流子の銅片を通って巻線に入り、別の銅片から−ブラシへ戻ります。銅片が替わると電流が反転します。',
   '上の N 極から下の S 極へ磁界ができます。磁石はケースに固定され、軸が回っても磁界の向きは変わりません。',
   '上側の電流は手前向き、下側は奥向き。半回転ごとに電流が反転するので、どちらも軸を時計回りに回します。'
  ],
  bldc: [
   '電源の＋から一つの相に入り、別の相から−に戻ります。残る１相は切り離します。ブラシの役目を電子回路が担います。',
   '通電する２相の組み合わせを変えるたびに、外側の磁界が１段先に移ります。これを電子転流と呼びます。',
   '先へ移った磁界が内側の永久磁石を引きます。追いつく前に次の組に切り替えると、同じ向きに回り続けます。'
  ],
  srm: [
   '電源から、向かい合う２つの歯のコイルに電流を流します。内側は鉄だけで、電流を送る配線はありません。',
   '電流が流れたコイルの歯が電磁石になります。通電する組を切り替えると、鉄を引き寄せる場所が変わります。',
   '内側の鉄の歯が、通電中の歯に引かれます。向きがそろうところで次の組へ切り替え、回転を続けます。'
  ]
 };
 const keys = ['current','field','force'];
 const meter = [], names = ['U','V','W'];
 let selected = 'current', folded = false;
 const active = () => mode===0 && !folded ? selected : '';
 function setText(node, value) {
  if(node.textContent!==value)node.textContent=value;
 }
 function setup() {
  $('electric').hidden=mode!==0;
  if(mode!==0)return;
  $('electric').dataset.topic=selected;
  $('viewer').dataset.electric=active();
  $('electricBody').hidden=folded;
  $('electricFold').setAttribute('aria-expanded',!folded);
  button('electricFold','down',folded?'電気の解説を開く':'電気の解説を閉じる',17);
  for(const b of $('electricSteps').children)b.setAttribute('aria-pressed',b.dataset.topic===active());
  const phased=selected==='current'&&!['srm','dc'].includes(m.id);
  $('phaseMeter').hidden=!phased;
  $('electricState').hidden=phased;
  // Keep component labels legible while pointing out which part to watch.
  const focus=m.id==='dc'
   ? {current:view===1?[4,5]:[2,4],field:[0],force:[3]}
   : {current:m.id==='wf'?[0,3]:[0],field:[m.id==='srm'?0:1],force:[3]};
  for(const b of $('tags').children)b.classList.toggle('observe',!folded&&focus[selected].includes(+b.dataset.part));
 }
 function updateMeter(S){
  meter.forEach(({row,bar,label},i)=>{
   const v=phaseCurrent(S,i,m.id==='bldc');
   const moving=Math.abs(v)>.01, dir=moving?(v>0?'in':'out'):'off';
   if(row.dataset.dir!==dir){
    row.dataset.dir=dir;
    setText(label,moving?(v>0?'入る':'戻る'):m.id==='bldc'?'開放':'ゼロ');
   }
   bar.style.transform='scaleX('+(moving?Math.abs(v).toFixed(3):0)+')';
  });
 }
 function stateLine(id,S) {
  const field=selected==='field', force=selected==='force';
  if(id==='dc'){
   if(field)return '固定磁石　N 極 ↓ S 極　｜　下向き';
   if(force)return '上側 ⊙ は右へ →　　下側 ⊗ は左へ ←';
   if(view!==1)return '電源＋ → 巻線 → 電源−';
   const i=windingCurrent(S.theta);
   const direction=Math.abs(i)<.055?'0':i>0?'⊙ 手前へ':'⊗ 奥へ';
   return '黄色の導体　'+direction+(Math.abs(i)<1?'・転流中':'');
  }
  if(id==='srm'){
   const now=srmPhase(S),next='BCA'[(S.k+1)%3];
   if(field)return now+' 相の一対が電磁石　→　次は '+next+' 相';
   if(force)return now+' 相へ引かれる　→　次は '+next+' 相へ';
   return '通電中　'+now+' 相　｜　次に流すのは '+next+' 相';
  }
  if(id==='bldc'){
   const pair=k=>phases[k][0]+' → '+phases[k][3];
   if(field)return '磁界の位置　'+(S.k+1)+' / 6　｜　１段は電気角 60°';
   return '通電　'+pair(S.k)+'　｜　次は '+pair((S.k+1)%6);
  }
  const im=id==='im'||id==='wr';
  if(field){
   const hz=S.ns/30;
   return '４極・'+(Number.isInteger(hz)?hz:hz.toFixed(1))+' Hz　→　磁界は '+fmt(S.ns)+' rpm';
  }
  if(im)return '磁界 '+fmt(S.ns)+' − 軸 '+fmt(S.rpm)+' ＝ 差 '+fmt(Math.round(S.ns)-Math.round(S.rpm))+' rpm';
  return '磁界と軸は '+fmt(S.rpm)+' rpm　｜　負荷角 '+fmt(S.lag)+'°';
 }
 // Keep running explanations steady. Once stopped, name the actual contact or terminals.
 function explain(S,atBrush) {
  const base=topics[m.id][keys.indexOf(selected)];
  if(selected!=='current'||playing)return base;
  if(atBrush){
   const positive=cos(S.theta)>0;
   return (positive?'右の＋':'左の−')+'ブラシが銅片２枚をまたぎ、このコイルの両端を一瞬つなぎます（短絡）。電流は '+(positive?'⊙ → 0 → ⊗':'⊗ → 0 → ⊙')+' と反転します。';
  }
  if(!$('phaseMeter').hidden&&clock>0){
   const group=dir=>names.filter((_,i)=>meter[i].row.dataset.dir===dir).join('・');
   const path='今は '+group('in')+' 相から入り、'+group('out')+' 相から電源に戻ります。';
   if(m.id==='bldc')return path+group('off')+' 相は開放中です。コマ送りで通電する２相が替わります。';
   return path+'棒の長さは電流の大きさです。入る電流の合計と戻る電流の合計は同じです。';
  }
  return base;
 }
 function frame(S){
  if(folded)return;
  const dc=m.id==='dc'&&selected==='current';
  const atBrush=dc&&!playing&&view===1&&Math.abs(windingCurrent(S.theta))<.055;
  const catchButton=$('catchBrush');
  const visible=dc&&!S.start;
  if(catchButton.hidden===visible)catchButton.hidden=!visible;
  if(visible)setText(catchButton,atBrush?'次のコマへ':'転流で止める');
  if(!$('phaseMeter').hidden)updateMeter(S);
  else setText($('electricState'),stateLine(m.id,S));
  setText($('electricText'),explain(S,atBrush));
 }
 function bind(){
  $('phaseMeter').innerHTML=names.map(n=>'<div><b>'+n+'</b><i aria-hidden="true"><i></i></i><span></span></div>').join('');
  for(const row of $('phaseMeter').children)meter.push({row,bar:row.querySelector('i i'),label:row.querySelector('span')});
  $('electricSteps').onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   selected=b.dataset.topic;folded=false;setup();draw();
  };
  $('electricFold').onclick=()=>{folded=!folded;setup();draw()};
  $('catchBrush').onclick=()=>{
   if(!isDC()||start)return;
   // Move to the next time the tracked conductor lies on a brush axis.
   const S=liveState(), turn=mod(-S.theta,180);
   if(!playing&&view===1&&Math.abs(windingCurrent(S.theta))<.055){moveFrame();return}
   clock+=(turn<.01?180:turn)/(S.rpm*slow);
   playing=false;view=1;part=-1;stopVoice();toolsUI();lesson();controls();draw();
  };
 }
 return {active,bind,setup,frame};
})();
