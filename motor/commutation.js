'use strict';
// A 12-segment, two-pole lap-winding example. Positive current points toward the viewer.
// Brush footprint ±10°, insulating gap ±1°: ideal linear transfer over the remaining ±9°.
const dcBrushAngle=10,dcGap=1,dcHalf=dcBrushAngle-dcGap;
function windingCurrent(angle){
 const a=mod(angle+90,180)-90;
 return clamp(-a/dcHalf,-1,1)*(mod(angle+90,360)<180?1:-1);
}
const dcParts={
 bolt:['ケースの固定ボルト','外周の小さな点は、ケースを固定するボルトの頭を示します。電気を受け渡す役割はありません。ブラシは中心に近い位置にある、＋と−の黒い部品です。'],
 brush:['ブラシ','回転しないカーボン片です。ばねで整流子の円筒面に押し付け、滑りながら電流を受け渡します。導体がブラシに直接触れるわけではありません。'],
 plus:['＋ブラシ','電源の＋側につながる、固定されたカーボン片です。ばねで銅色の整流子に押し当て、回転中も電機子巻線に電流を送り込みます。'],
 minus:['−ブラシ','電機子巻線を通った電流は、整流子の銅片からこの固定ブラシを通って電源の−側へ戻ります。回転しても左右のブラシの極性は変わりません。'],

};
const dcPhases=[
 ['転流前','A に接触','＋ブラシから A に入った電流の一部が、注目したコイルを通って B へ抜け、ほかの巻線を経て−ブラシに戻ります。黄色の導体では手前向き（⊙）です。'],
 ['転流中','A と B に接触','ブラシが隣の銅片にも触れ、A と B を一時的につなぎます。このコイルの両端が短絡され、電流は弱まり、ゼロを通って逆向きに増えます。電源の＋と−を短絡するわけではありません。'],
 ['転流後','B に接触','＋ブラシが B に移り、今度は B から同じコイルに入り、A からほかの巻線を経て−ブラシに戻ります。電源の極性は同じでも、黄色の導体では奥向き（⊗）に変わります。']
];
let dcMovie=null,dcTouchPoints=[];
const isDC=()=>mode===0&&m.id==='dc';
function partsForView(){
 if(!isDC())return m.parts;
 const [mag,yoke,comm,winding]=m.parts;
 return view===1?[mag,dcParts.bolt,comm,winding,dcParts.minus,dcParts.plus]:[mag,yoke,comm,winding,dcParts.brush];
}
function currentSymbol(c,x,y,i,size,tracked=false){
 if(tracked){circle(c,x,y,size+3.4,'#172e4d');circle(c,x,y,size+2.1,'#ffcf3e')}
 circle(c,x,y,size,'#fff');
 const k= Math.abs(i),r=size*.48;
 if(k<.055)txt(c,'0',x,y+.5,size*1.45,'#435576',700);
 else{
 c.save();c.globalAlpha=.42+.58*k;
 if(i>0)circle(c,x,y,size*(.24+.18*k),dark);
 else {line(c,[[x-r,y-r],[x+r,y+r]],dark,size*.29);line(c,[[x-r,y+r],[x+r,y-r]],dark,size*.29)}
 c.restore()
 }
}
function dcDiagramTools(){
 const el=$('dcFocus');el.hidden=!isDC();
 if(!isDC())return;
 el.innerHTML='<button data-study="connect" class="flowEntry">'+icon('drive',18)+'電流をたどる</button><button data-study="dc" class="flowEntry">'+icon('zoom',18)+'転流を拡大</button><button data-study="three" class="flowEntry">3コイル</button>';
 $('tip').innerHTML=icon('bulb',17)+'<span>'+(view===1?'中央の黒い「＋」「−」がブラシです。外周の小さな点は固定ボルトです。断面図は軸の端寄りにある整流子と巻線を重ねて示しています。':'回転軸の端寄りにある銅色の筒が整流子です。固定されたブラシが、その外周面を滑りながら電流を受け渡します。')+'</span>';
}
function dcHitTargets(x,y,sc,t){
 const at=(ang,r,part,hit)=>[x+sc*r*cos(ang),y+sc*r*sin(ang),part,hit];
 dcTouchPoints=[at(0,46,5,14),at(180,46,4,14),...Array.from({length:8},(_,i)=>at(22.5+i*45,138,1,12)),...Array.from({length:12},(_,i)=>at(t+i*30,62,'focus',10))];
}
function handleDCTouch(e){
 if(!isDC()||view!==1)return;
 const bounds=$('art').getBoundingClientRect(),x=e.clientX-bounds.left,y=e.clientY-bounds.top;
 const hit=dcTouchPoints.find(([a,b,p,r])=>Math.hypot(x-a,y-b)<=r);
 if(!hit)return;
 if(hit[2]==='focus')openDCMovie();
 else showPart(hit[2])
}
function openDCMovie(){
 if(!isDC())return;

 flowLesson=null;
 dcMovie={p:0,run:!matchMedia('(prefers-reduced-motion: reduce)').matches,stage:-1};
 const body='<section class="dcStudy"><p class="dcLead">右の＋ブラシに注目。銅片 A・B は、同じコイルの両端につながっています。</p>'+
 '<canvas id="contact" width="720" height="512" role="img" aria-label="固定されたプラスブラシの下を、回転する銅片 A と B が順に通ります。黄色い輪で同じ導体を追います。"></canvas>'+
 '<div class="dcControls"><button id="dcPlay" class="icon"></button><input id="dcSeek" type="range" min="0" max="1000" value="0" aria-label="転流の再生位置"><button class="quiet" id="dcReset">'+icon('again',17)+'もう一度</button></div>'+
 '<div class="dcSelect">'+dcPhases.map((a,i)=>'<button data-commute="'+i+'">'+a[0]+'</button>').join('')+'</div>'+
 '<div class="dcExplanation" id="dcExplanation">'+dcPhases.map((step,n)=>'<p data-phase="'+n+'" aria-hidden="true">'+step[2]+'</p>').join('')+'</div>'+
 '<div class="dcWhy"><h3>なぜ同じ向きに回り続ける？</h3><p>同じ導体が上の N 極側から下の S 極側へ移るとき、電流を逆向きにします。上では右、下では左に力が働き、どちらも軸を時計回りに回します。</p></div>'+
 '<div class="flowBottom"><button data-study="path">電源の−まで電流をたどる</button></div><p class="dcNote">2 極の重ね巻きの例です。転流中の電流変化を直線で近似しています。</p></section>';
 popup('ブラシと整流子の接点',body,true);$('box').classList.add('contactBox');
 $('dcPlay').onclick=()=>{const v=dcMovie;if(v.p>=1)v.p=0;v.run=!v.run;movieControls();paintMovie()};
 $('dcReset').onclick=()=>{dcMovie.p=0;dcMovie.run=true;movieControls();paintMovie()};
 $('dcSeek').oninput=e=>freezeDC(+e.target.value/1000);
 $('boxbody').querySelectorAll('[data-commute]').forEach((b,i)=>b.onclick=()=>freezeDC([0,.5,1][i]));
 movieControls();paintMovie()
}
function freezeDC(p){dcMovie.run=false;dcMovie.p=p;movieControls();paintMovie()}
function movieControls(){const v=dcMovie;button('dcPlay',v.run?'pause':'play',v.run?'転流を一時停止':'転流を再生',19)}
function movieTick(dt){
 if(!dcMovie?.run||!$('contact'))return;
 dcMovie.p=Math.min(1,dcMovie.p+dt/10);
 if(dcMovie.p>=1){dcMovie.run=false;movieControls()}
 paintMovie()
}
function paintMovie(){
 if(!dcMovie||!$('contact'))return;
 const v=dcMovie,p=v.p,ang=30*p-15,I=windingCurrent(ang),idx=ang<=-dcHalf?0:ang>=dcHalf?2:1;
 if(idx!==v.stage){
 v.stage=idx;
 $('dcExplanation').querySelectorAll('p').forEach((el,i)=>el.setAttribute('aria-hidden',i!==idx));
 $('boxbody').querySelectorAll('[data-commute]').forEach((b,i)=>{b.classList.toggle('active',i===idx);b.setAttribute('aria-pressed',i===idx)})
 }
 const track=$('dcSeek');track.value=Math.round(p*1000);track.setAttribute('aria-valuetext',dcPhases[idx][0]+'、'+dcPhases[idx][1]);bar(track);
 const sf=surface($('contact'),3);if(!sf)return;
 const {c,w,h}=sf;c.save();c.scale(w/360,h/260);
 const teal='#007968',orange='#bd4b0b',muted='#496078',Y=102;
 const fireA=idx!==2,fireB=idx!==0;
 txt(c,'同じ導体を追う',82,17,13,dark);txt(c,'＋ブラシの接点',270,17,13,dark);
 // End view and the radial contact, enlarged at the right.
 const cx=80, r=68;
 circle(c,cx,Y,r,'#edf3f9','#477096',3);
 for(const side of [-1,1]){
 const a=side*90;wheel(c,cx,Y,59,a-60,a+60,side===1?ice:red,12);
 txt(c,side===1?'S':'N',cx,Y+side*59+.5,11,'white',750)
 }
 circle(c,cx,Y,47,grad(c,[cx-30,Y-36],[cx+36,Y+40],['#b7c9d9','#e1ebf3','#9ab1c8']),'#395573',1.2);
 for(let j=0;j<12;j++){
 const a=ang+j*30;
 c.save();c.lineCap='butt';wheel(c,cx,Y,18,a+2,a+28,j===0||j===11?'#fa963f':'#b06c43',9);c.restore();
 const x=cx+cos(a)*38,y=Y+sin(a)*38;
 circle(c,x,y,7,'#c76d32','#7b4626',.65);currentSymbol(c,x,y,windingCurrent(a),j===0?6.8:5.6,j===0)
 }
 circle(c,cx,Y,11,'#526980','#3b5069');circle(c,cx,Y,7,'#d4e0eb');
 for(const sign of [-1,1]){const x=cx+sign*26;rect(c,x-4,Y-5.4,8,10.8,1,dark);txt(c,sign===1?'+':'−',x,Y,10,'white')}
 const zx=cx+26;rect(c,zx-6,Y-8,12,16,2,null,blue,1.4);
 c.save();c.setLineDash([3,3]);line(c,[[zx+5,Y-8],[180,33]],'#758ab0',1);line(c,[[zx+5,Y+8],[180,171]],'#758ab0',1);c.restore();
 spinner(c,cx,Y,73,198,255,blue,1.85);
 // Copper segments moving down, fixed carbon brush with its spring and separate pigtail.
 rect(c,178,31,176,142,10,'#fff','#d9e5f1',1);
 const X=204,right=251,dy=1.65,seam=Y+ang*dy;
 c.save();c.beginPath();c.rect(X,36,right-X,132);c.clip();
 rect(c,X,36,right-X,132,0,'#615344');
 for(let j=-2;j<=1;j++){
 const y=seam+j*30*dy,label=j===0?'A':j===-1?'B':'';
 const hot=label==='A'&&fireA||label==='B'&&fireB;
 rect(c,X+.5,y+dcGap*dy,right-X-1,28*dy,1.6,grad(c,[X,0],[right,0],hot?['#db6e28','#ffc583','#ee8c39']:['#ce9d80','#f9d4ab','#da9e77']),'#915434',.8);
 if(label)txt(c,label,(right+X)/2,y+15*dy,18,'#632f0e',750);
 if(hot){const top=Math.max(Y-dcBrushAngle*dy,y+dcGap*dy),bottom=Math.min(Y+dcBrushAngle*dy,y+29*dy);if(bottom>top)line(c,[[right-2,top],[right-2,bottom]],teal,3.8)}
 }
 c.restore();arrow(c,[192,56],[192,146],blue,2.2,8);
 const bh=dcBrushAngle*dy;
 rect(c,right,Y-bh,49,bh*2,2,grad(c,[0,Y-bh],[0,Y+bh],['#475870','#172537']),'#0f243e',1);
 txt(c,'＋',276,Y,20,'white',700);
 line(c,[[300,Y],...Array.from({length:9},(_,i)=>[304+i*4,i%2?Y-8:Y+8]),[341,Y]],'#66758e',2);
 rect(c,341,Y-16,5,32,1,'#73869c');txt(c,'ばね',324,Y+26,11,muted);
 txt(c,'電源 ＋',287,Y-51,12,dark);arrow(c,[276,Y-41],[276,Y-bh-2],blue,2.5,7);
 txt(c,'固定',277,Y+30,12,dark,700);txt(c,dcPhases[idx][1],299,155,12.2,teal,720);
 // Equivalent direction through the selected coil; external branches are deliberately omitted.
 rect(c,6,184,348,70,9,'white','#dce6ef',1);
 line(c,[[218,193],[218,245]],'#dce6ef',1);
 txt(c,'注目したコイルの電流',111,200,12,muted);
 txt(c,'黄色の導体',286,200,12,muted);
 const yy=228,col=Math.abs(I)<.055?muted:I>0?blue:orange;
 for(const [x,a,on] of [[29,'A',fireA],[193,'B',fireB]]){rect(c,x-12,yy-13,24,26,5,on?'#ffe1bb':'#fff2e1',on?teal:'#dfb58c',on?1.75:1);txt(c,a,x,yy,15,'#793c10',700)}
 const helix=seq(0,1,q=>[79+64*q,yy-9*Math.abs(sin(q*900))],.008);
 line(c,[[41,yy],...helix,[181,yy]],col,2.1);
 if(Math.abs(I)>.055)for(let x of [61,162])tip(c,[x+Math.sign(I)*4,yy],I>0?0:Math.PI,col,7+Math.abs(I)*4);
 currentSymbol(c,248,yy,I,10.5,true);
 txt(c,Math.abs(I)<.055?'電流ゼロ':I>0?'手前へ':'奥へ',303,yy,14,col,700);
 c.restore()
}

