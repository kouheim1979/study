
// Front view, clockwise mechanical angles. 4 poles except for the 2-pole brushed motor and 6/4 SRM.
const phases=['U＋ V−','U＋ W−','V＋ W−','V＋ U−','W＋ U−','W＋ V−'];
// Terminal currents, normalized to the phase peak. Positive means into the motor.
function phaseCurrent(S,i,block){
 if(!block)return cos(2*S.field-120*i);
 const pair=phases[S.k],name='UVW'[i];
 return name===pair[0]?1:name===pair[3]?-1:0;
}
const srmPhase=S=>'BCA'[S.k%3];
const forceGreen='#008169', inlet='#c85a09', outlet='#1c61cd';
function phasePin(c,p,i,v,r){
 const color=Math.abs(v)<=.01?'#63758c':v>0?inlet:outlet;
 circle(c,...p,r+2.5* Math.abs(v),color+'44');
 circle(c,...p,r,color,'white',1.65);
 txt(c,'UVW'[i],p[0],p[1]+.6,r*1.35,'white',750);
}
function front(c,w,h,m,S,small=false){
 let id=m.id,dc=id==='dc',srm=id==='srm',wf=id==='wf',im=id==='im',wr=id==='wr',bl=id==='bldc',sync=id==='syn',t=S.theta,F=S.field;
 const sc=Math.min(w/(small?344:dc&&showTags?499:473),h/(small?344:(S.start?404:380))),ox=w/2,oy=h*(small?.5:S.start?.42:.455);
 c.save();c.translate(ox,oy);c.scale(sc,sc);
 const at=(a,r)=>[r*cos(a),r*sin(a)],A=(a,r)=>[ox+sc*r*cos(a),oy+sc*r*sin(a)];
 const vert=grad(c,[0,-135],[0,135],['#dce6ef','#90a4bb','#c2d0de','#8799ad']),darkmetal=grad(c,[-120,-85],[128,115],['#4c74a3','#243f63','#5d7fa9']);
 function sector(rr,rr2,a,b,f,s,x){path(c,[...seq(a,b,v=>at(v,rr2)),...seq(b,a,v=>at(v,rr))],f,s,x)}
 function rotated(a,fn){c.save();c.rotate(a*rad);fn();c.restore()}
 function pole(a,r,n,sz=10){const p=at(a,r);circle(c,...p,sz,n?red:ice,'white',1.6);txt(c,n?'N':'S',p[0],p[1]+.4,sz*1.24,'white',730)}
 circle(c,0,0,143,darkmetal,'#2e4869',1);circle(c,0,0,134,vert,'#d4e3f4',2);
 for(let j=0;j<8;j++){const p=at(22.5+j*45,138);if(dc){
   path(c,Array.from({length:6},(_,i)=>[p[0]+cos(i*60)*3.75,p[1]+sin(i*60)*3.75]),'#dce5ef','#41546e',.8);
   line(c,[[p[0]-1.45,p[1]-1.45],[p[0]+1.45,p[1]+1.45]],'#3d5066',1.1)
 }else circle(c,...p,2.7,'#1e3048','#bbccde',.8)}
 circle(c,0,0,srm?119:99,'#edf5ff','#37506d',2);
 const guide=small?'':S.guide,amps=guide==='current',flux=guide==='field',torque=guide==='force';
 if(dc){
 for(let i=0;i<2;i++){let a=270+i*180;sector(99,126,a-67,a+67,i?ice:red,'#294362');txt(c,i?'S':'N',0,i?112:-112,17,'white');}
 }else if(srm){
 for(let j=0;j<6;j++){
 const a=j*60,on='ACB'[j%3]===srmPhase(S);
 rotated(a,()=>{rect(c,83,-18,41,36,2,on?'#fcdfab':'#9aacc0','#334962',1.5);
 for(let s of [-1,1])for(let k=0;k<6;k++)rect(c,89+k*5,s>0?15:-29,5,14,2,on?'#ff9f26':'#b5673f','#743f22',.8)});
 if(on)line(c,[at(a,58),at(a,100)],flux?blue:'#fc8a14',4);
 txt(c,'ACB'[j%3],...at(a,107),13,on?'#9a4300':dark,650);
 }
 }else{
 for(let j=0;j<24;j++){
 let a=7.5+j*15;
 // Opposite sides of a coil carry the same current in opposite axial directions.
 const belt=Math.floor(j/2)%6,phase=[1,0,2][belt%3];
 const v=phaseCurrent(S,phase,bl)*(belt%2?-1:1);
 sector(98,126,a-5.2,a+5.2,'#465c72','#30455d',.9);
 rotated(a,()=>{rect(c,101,-8.2,23,16.4,5,Math.abs(v)<.01?'#8f9eac':grad(c,[101,-9],[118,9],['#a94f27','#ffb671','#c1672e']),'#805338',.9);
 for(let i=0;i<4;i++)line(c,[[104+i*5,-6],[104+i*5,6]],'#75391655',.7);
 if(Math.abs(v)>.01){circle(c,112,0,6,'#ffffffed');if(v>0)circle(c,112,0,2.5,'#1d3858');else {line(c,[[109,-3],[115,3]],dark,1.7);line(c,[[109,3],[115,-3]],dark,1.7)}}});
 }
 }
 if(!srm&&!dc){
 for(let j=0;j<4;j++){let a=F+j*90;sector(83,97,a-41,a+41,j%2?'#ff78634d':'#328bf059');wheel(c,0,0,91,a-36,a+36,j%2?red:ice,3.6);if(S.rpm>0||im||wr)tip(c,at(a+36,91),(a+126)*rad,j%2?red:ice,7)}
 if(amps)for(let i=0;i<3;i++)phasePin(c,at(45+60*i,134),i,phaseCurrent(S,i,bl),10);
 }
 if(srm){
 for(let j=0;j<4;j++)rotated(t+j*90,()=>{path(c,[[32,-15],[75,-19],[79,0],[75,19],[32,15]],vert,'#354c64',1.6)});
 circle(c,0,0,49,vert,'#50677f')
 }else{
 circle(c,0,0,81,vert,'#374d64',1.5);for(let r=36;r<80;r+=6)circle(c,0,0,r,null,'#50688533',.85)
 }
 if(im||wr||dc){
 let count=im?24:dc?12:18;
 for(let j=0;j<count;j++)rotated(t+j*360/count,()=>{
 let phi=t+j*360/count;
 if(im){
 rect(c,58,-4.9,18,9.8,4.6,'#bd642c','#874825',1);rect(c,60,-3.2,14,6.4,3,'#ffb965');
 }else{
 rect(c,dc?54:49,-8,dc?22:26,16,4,'#613e2c','#24354b');
 for(let k=0;k<3;k++)for(let n of [-1,1])circle(c,(dc?58:54)+k*7,3.8*n,3.4,'#ec9143','#eabb88',.6);
 }
 if(!dc&&!small){
   const v=-cos(2*(phi-F));
   if(Math.abs(v)>.14){const x=im?67:62;circle(c,x,0,4.2,'#fff');if(v>0)circle(c,x,0,2,dark);else{line(c,[[x-2,-2],[x+2,2]],dark,1.35);line(c,[[x-2,2],[x+2,-2]],dark,1.35)}}
 }
 if(dc&&!S.hideCurrent){
   // Keep the cross for inward current upright, even as its slot rotates.
   c.save();c.translate(65,0);c.rotate(-phi*rad);
   currentSymbol(c,0,0,windingCurrent(phi),7.5,j===0&&!small);c.restore()
 }

 });
 if(im)circle(c,0,0,68,null,'#cd642941',13);
 if(dc){
 for(let j=0;j<12;j++){
   const a=t+j*30+15;
   const dist=Math.abs(mod(a+90,180)-90);
   const hot=!S.unpowered&&dist<15+dcHalf;
   sector(21,37,a-14,a+14,hot?'#ffb763':'#e68a3e','#763e1a',.85);
   if(hot){
     const edge=180*Math.round(a/180);
     wheel(c,0,0,35.3,Math.max(edge-dcBrushAngle,a-14),Math.min(edge+dcBrushAngle,a+14),'#007968',2.6)
   }
 }
 for(let j=0;j<2;j++){
   rotated(j*180,()=>{const edge=37*cos(dcBrushAngle);
     path(c,[...seq(-dcBrushAngle,dcBrushAngle,v=>at(v,37)),[edge,8],[52,8],[52,-8],[edge,-8]],'#122034','#fff',.8);
   });
   if(amps)rect(c,(j?-44.5:44.5)-8.5,-9,17,18,2,null,j?outlet:inlet,2.1);
   txt(c,j?'−':'+',j?-44.5:44.5,0,15,'white',750)
 }
 if(!small)dcHitTargets(ox,oy,sc,t)
 }
 }else if(!srm){
 for(let i=0;i<4;i++){
 const a=t+i*90,n=i%2===0;
 if(sync){
 for(let k=0;k<3;k++)line(c,seq(-1,1,q=>at(a+45+(16+k*9)*q,30+k*14+(43-k*14)*q*q),.05),'#324961',6)
 }else{
 if(id==='ipm'){for(const z of [-1,1])path(c,[at(a,34),at(a+z*32,72),at(a+z*39,65),at(a+z*9,28)],n?red:ice,'#294363',1.1)}
 else if(wf){sector(29,65,a-35,a+35,'#334f70');for(const z of [-1,1])for(let k=0;k<5;k++)circle(c,...at(a+z*26,33+k*6),3.2,copper,'#794925');sector(30,70,a-15,a+15,'#b6c6d6');sector(67,80,a-34,a+34,n?'#e9826f':'#649bd6')}
 else sector(59,80,a-39,a+39,n?red:ice,'#344b68',1);
 pole(a,(wf||id==='ipm')?56:69,n,10)
 }
 }
 }
 // Rotating index mark, separate from the field marker.
 circle(c,0,0,21,darkmetal,'#435566');circle(c,0,0,16,grad(c,[-13,-15],[13,15],bright),'#f3f9fc',.9);
 line(c,[[0,0],at(t,17)],'#f6feff',5);line(c,[[0,0],at(t,17)],dark,2.5);
 if(!srm&&!dc){
 line(c,[at(t,22),at(t,46)],dark,3);
 line(c,[at(F,22),at(F,95)],'#fff',4.4);arrow(c,at(F,22),at(F,95),blue,2.7,9);circle(c,...at(t,44),4,dark,'white',1.2);
 if(!small&&!torque)spinner(c,0,0,151,F-44,F+2,blue,flux?4.4:3);
 }else if(S.rpm>0&&!torque)spinner(c,0,0,152,212,303,blue,3);
 if(dc&&flux)for(const x of [-25,0,25])for(const y of [-92,84]){
   arrow(c,[x,y-6],[x,y+9],blue,3.2,8);
 }
 if(torque){
   if(dc)for(const s of [-1,1])arrow(c,[-29*s,-88*s],[29*s,-88*s],forceGreen,4,11);
   else spinner(c,0,0,152,t-74,t+3,forceGreen,4.3);
 }
 c.restore();
 if(!small){
 const legend=torque?'緑の矢印は'+(dc?'導体に働く力の向き':'軸を回す力の向き'):flux&&dc?'青い矢印は磁界の向き　｜　上が N 極、下が S 極':dc?'⊙ 手前へ　 ⊗ 奥へ　｜　黄色の輪は同じ導体':srm?'橙色の巻線に通電　｜　鉄の歯が近づく':amps?'⊙ 手前へ　 ⊗ 奥へ　｜　外側は固定子の巻線':bl?'通電中　'+phases[S.k]+'　｜　灰色は開放':'青い矢印は磁界の位置　｜　黒い線は回転子の目印';
 txt(c,legend,w/2,oy+sc*169,clamp(w/36,11,14),'#365270',550)
 }
 let a=t+90*Math.round((35-t)/90);
 const pin=im?t+15*Math.round((32-t)/15):wr?t+20*Math.round((32-t)/20):dc?t+30*Math.round((32-t)/30):sync?t+45+90*Math.round((-10-t)/90):id==='ipm'?a+22:wf?a+26:a;
 if(dc)return [A(226,112),A(337.5,138),A(123,29),A(pin,74),A(180,44.5),A(0,44.5)];
 return [A(srm?230:218,dc?111:115),A(318,131),A(143,dc?31:13),A(pin,im?67:wf?46:sync?57:id==='ipm'?50:srm?64:wr||dc?63:71)];
}
