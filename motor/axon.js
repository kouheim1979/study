'use strict';
const rad=Math.PI/180,R2=Math.PI*2,cos=a=>Math.cos(a*rad),sin=a=>Math.sin(a*rad),clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),mod=(a,n)=>((a%n)+n)%n;
const blue='#205bef',dark='#18304d',red='#ef5545',ice='#2783ea',copper='#ed813c';
const steel=['#37475b','#899baa','#d5e1ea','#96a7bb','#596b82','#435872','#97adc2','#354860'],bright=['#4a5a6f','#a8bdcf','#fcffff','#c6d5e2','#8fa2b7','#51667e','#293c50','#aebfd0','#53677f'],bronze=['#622610','#bf561c','#ffc488','#ee8d4b','#c55c20','#9d400e','#f59c54','#8b3316'],paint=['#1b3051','#4b75aa','#89accc','#547eb0','#325d93','#274b7c','#19365b','#2f537a','#193050'],iron=['#17263b','#627991','#40566e','#253e56','#172942'];
const fill=(c,v)=>{if(v){c.fillStyle=v;c.fill()}},stroke=(c,v,w=1)=>{if(v){c.strokeStyle=v;c.lineWidth=w;c.stroke()}};
function path(c,p,f,s,w,closed=true){if(!p.length)return;c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);if(closed)c.closePath();fill(c,f);stroke(c,s,w)}
function line(c,p,s,w=1){path(c,p,null,s,w,false)}
function circle(c,x,y,r,f,s,w){c.beginPath();c.arc(x,y,r,0,R2);fill(c,f);stroke(c,s,w)}
function rect(c,x,y,w,h,r,f,s,b){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);fill(c,f);stroke(c,s,b)}
function txt(c,t,x,y,size=14,color=dark,weight=600,align='center'){c.fillStyle=color;c.font=weight+' '+size+'px -apple-system,BlinkMacSystemFont,"Segoe UI","Hiragino Sans","Yu Gothic",sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(t,x,y)}
function grad(c,p,q,colors){const g=c.createLinearGradient(...p,...q);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function shadow(c,x,y,w,h,opacity=.24){c.save();c.translate(x,y);c.scale(w,h);let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(26,53,91,'+opacity+')');g.addColorStop(1,'rgba(56,88,139,0)');circle(c,0,0,1,g);c.restore()}
function arrow(c,p,q,col,w=2,size=8){const a=Math.atan2(q[1]-p[1],q[0]-p[0]);line(c,[p,q],col,w);tip(c,q,a,col,size)}
function tip(c,p,a,col,size=9){c.save();c.translate(...p);c.rotate(a);path(c,[[1,0],[-size,size*.53],[-size*.78,0],[-size,-size*.53]],col);c.restore()}
function seq(a,b,fn,step=3){const n=Math.max(1,Math.ceil(Math.abs(b-a)/step));return Array.from({length:n+1},(_,i)=>fn(a+(b-a)*i/n))}
function wheel(c,x,y,r,a,b,col,width){c.beginPath();c.arc(x,y,r,a*rad,b*rad);stroke(c,col,width)}
function spinner(c,x,y,r,a,b,col,width){wheel(c,x,y,r,a,b,col,width);tip(c,[x+r*cos(b),y+r*sin(b)],(b+90)*rad,col,width*2.8)}
function surface(canvas,ratio=2){
 const bounds=canvas.getBoundingClientRect(),w=bounds.width,h=bounds.height,d=Math.min(window.devicePixelRatio||1,ratio);if(!w||!h)return;
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
 const c=canvas.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);c.lineJoin='round';c.lineCap='round';return {c,w,h,d}
}
const statCache={};
function axon(ctx,w,h,m,state,split){
 const id=m.id,dc=id==='dc',srm=id==='srm',wf=id==='wf',ring=wf||id==='wr',pm=['ipm','spm','bldc'].includes(id),t=state.theta;
 const sc=Math.min(w/(split?638:532),h/(split?398:349))*(state.start?.92:1),origin=[w*.51,h*(state.start?.46:.49)],tilt=split?-17:-20,ky=.635,kx=.773;
 let c=ctx;
 c.save();c.translate(...origin);c.scale(sc,sc);
 shadow(c,15,126,201,33,.17);shadow(c,0,138,131,17,.095);
 c.rotate(tilt*rad);
 const P=(x,a=0,r=0)=>[x*kx+r*ky*cos(a),r*sin(a)],M=(p)=>[origin[0]+sc*(p[0]*cos(tilt)-p[1]*sin(tilt)),origin[1]+sc*(p[0]*sin(tilt)+p[1]*cos(tilt))];
 const fr=split?28:-106,ba=split?234:112,ro=split?-262:-124,rb=split?-54:107;
 const arc=(x,r,a,b)=>seq(a,b,v=>P(x,v,r)),band=(x,r,R,a=0,b=360,f='#999',s=null,l=.6)=>path(c,[...arc(x,R,a,b),...arc(x,r,b,a)],f,s,l);
 function side(u,v,r,a,b,f,s,l=.6){path(c,[...arc(u,r,a,b),...arc(v,r,b,a)],f,s,l)}
 function lid(x,r,f,s,l=.6){c.beginPath();c.ellipse(x*kx,0,r*ky,r,0,0,R2);fill(c,f);stroke(c,s,l)}
 function block(u,v,r,R,a,f,s='#23374b',l=.6){path(c,[P(u,a,r),P(v,a,r),P(v,a,R),P(u,a,R)],f,s,l)}
 const sheen=(r,colors)=>grad(c,[0,-r],[0,r],colors);
 function cylinder(x,y,r,pal,face='#8295a9'){
 side(x,y,r,-90,90,sheen(r,pal),'#162d4480');lid(x,r,Array.isArray(face)?grad(c,P(x,235,r),P(x,55,r),face):face,'#2b3d4d')
 }
 function wire(p,z=5){const colors=['#572308','#a34213','#ea7936','#ffa967','#ffda93'];
 for(let j=0;j<5;j++)line(c,p.map(([x,y])=>[x,y-j*.05*z]),colors[j],z*[1,.84,.55,.3,.1][j])}
 function stable(name,fn){
 const key=[w,h,ctx.canvas.width,id,split,state.start].join(';');let item=statCache[name];
 if(!item||item.key!==key){const canvas=document.createElement('canvas');canvas.width=ctx.canvas.width;canvas.height=ctx.canvas.height;item=statCache[name]={key,canvas};c=canvas.getContext('2d');c.setTransform(ctx.getTransform());c.lineJoin='round';c.lineCap='round';fn();c=ctx}
 c.save();c.resetTransform();c.drawImage(item.canvas,0,0);c.restore()
 }
 function stator(back){
 const a=back?90:36,b=back?285:90;
 if(back){
 band(ba+3,78,125,36,285,sheen(118,paint),'#1b3655');
 side(fr,ba,79,90,270,sheen(85,iron),'#152d43');
 for(let j=90;j<270;j+=15){line(c,[P(fr,j,79),P(ba,j,79)],'#102030',2);line(c,[P(fr,j+.95,79),P(ba,j+.95,79)],'#a5bfd8',.8)}
 if(split&&!dc){for(let j=95;j<270;j+=15) {line(c,[P(fr,j,80),P(ba,j,80)],'#c26830',2.5);line(c,[P(fr,j-1,80),P(ba,j-1,80)],'#ffbd81',.7)}}
 side(fr,ba+2,125,270,285,'#547eb3','#26496e');for(let j=270;j<285;j+=4){
 block(fr+9,ba-8,125,131,j,'#395d8b');side(fr+9,ba-8,131,j,j+1.4,'#6694c2','#27466e');block(fr+9,ba-8,124,131,j+1.4,'#274972');
 line(c,[P(fr+9,j,131),P(ba-8,j,131)],'#b0d4ec',.85)}
 }else{
 side(fr,ba,124,36,90,sheen(120,paint),'#1c3451');
 for(let j=38;j<88;j+=4.4){
 block(fr+10,ba-9,123,132,j,'#193153');
 side(fr+10,ba-9,132,j,j+1.6,'#5a83b2','#254673');
 block(fr+10,ba-9,124,132,j+1.6,'#234170');
 band(fr+10,124,132,j,j+1.6,'#8baacf');
 line(c,[P(fr+11,j,132),P(ba-10,j,132)],'#a8c9ed',.9)
 }
 side(fr,fr+9,128,36,90,'#365c8f','#173453');side(ba-9,ba+2,128,36,90,'#375f91','#163059');
 for(const x of [fr,fr+9,ba-8,ba+1])line(c,arc(x,128,36,90),'#769cc6',1.2)
 }
 const cut=back?285:36;
 block(fr,ba,80,114,cut,back?'#7b8b9f':'#c3d4e0');
 for(let x=fr+1;x<ba;x+=2)line(c,[P(x,cut,81),P(x,cut,114)],back?'#37495f':'#6f869b',.5);
 block(fr,ba+2,113,125,cut,back?'#33598c':'#789cc5');
 if(!dc){
 for(let j=0;j<4;j++)wire([P(fr,cut,87+j*4.4),P(ba,cut,87+j*4.4)],4.9);
 for(let j=0;j<3;j++)wire([P(ba,cut,88+j*6),P(ba+6,cut+2,87+j*6),P(ba+10,cut+5,85+j*6),P(ba+7,cut+7,83+j*6)],5)
 }else block(fr,ba,79,95,cut,back?'#de4c3a':'#2f76c4');
 band(fr,78,126,a,b,grad(c,P(fr,225,125),P(fr,45,125),['#8296aa','#e1ebf1','#8198ad','#bccbd8','#69849e']),'#3f576e');
 band(fr-1,113,127,a,b,grad(c,P(fr,225,127),P(fr,45,127),['#81a6d2','#4c76ad','#2e568d','#1c416e']),'#234062');
 for(const r of [79,111,113,125,127])line(c,arc(fr-1,r,a,b),r===79||r===113?'#1d395f':'#ddebf7',.75)
 for(let j=45;j<285;j+=30)if(j>a&&j<b){let [x,y]=P(fr-1,j,120);c.save();c.translate(x,y);c.scale(ky,1);circle(c,0,0,4,'#132b47','#aac1d3',.6);circle(c,0,0,3,grad(c,[-2,-3],[1,3],bright));circle(c,0,0,1.5,'#24374d');c.restore()}
 if(dc){
 for(const ang of [90,270]){let start=Math.max(a,ang-64),end=Math.min(b,ang+64);if(end>start){band(fr-1,79,96,start,end,ang===90?'#2e78cf':'#d84c3b','#35404f');band(fr-2,96,107,start,end,'#45566e')}}
 }else{
 const step=srm?60:15;
 for(let j=srm?60:45;j<285;j+=step){if(j<a||j>=b)continue;
 const size=srm?18:5.5;band(fr-2,81,105,j-size,j+size,'#2d3e4e','#64768b');
 for(let k=-1;k<2;k++){const ang=j+k*(srm?7:2.7);
 wire(seq(0,180,t0=>P(fr-3-(srm?21:15)*sin(t0),ang+(srm?8:3)*sin(t0),94-10*cos(t0)),12),srm?10:5.7);
 }
 line(c,[P(fr,j+size+1,79),P(fr,j+size+1,105)],'#f7ffff',.85)
 }
 }
 }
 stable('back',()=>stator(true));
 if(split){c.setLineDash([4,5]);line(c,[P(-380),P(342)],'#84a1c3',1);c.setLineDash([])}
 cylinder(rb-10,split?30:193,19,bright,steel);
 if(!split)cylinder(139,165,20,steel,bright);
 if(id==='im')cylinder(rb-6,rb+2,74,bronze,bronze);
 cylinder(ro,rb-4,srm?46:74,steel,bright);
 if(!srm)for(let x=ro+1;x<rb-5;x+=2.1){
 line(c,arc(x,74,-90,90),'#13243b66',.47);line(c,arc(x+.68,74,-86,86),'#f8fdff60',.48)
 }
 if(id==='im'){
 for(let j=0;j<24;j++){
 let a=mod(t+j*15+180,360)-180;if(a< -101||a>93)continue;
 const points=(off)=>seq(0,1,q=>P(ro+(rb-ro-4)*q,clamp(a+9*q+off,-90,90),74.5),.08);
 path(c,[...points(-3),...points(3).reverse()],sheen(74,bronze),'#673110',.65);
 line(c,points(-1.6),'#ffca8e',1.1);
 if(state.start&&state.progress<.77){let q=mod(state.progress*9+j/24,1);if(sin(2*(a-state.field))<0)q=1-q;circle(c,...P(ro+(rb-ro-4)*q,a+9*q,75),2.1,'#ffea90')}
 }
 cylinder(ro-8,ro-1,75,bronze,bronze);lid(ro-8,63,sheen(63,bright),'#56301d');
 band(ro-9,64,74,0,360,grad(c,P(ro-9,210,75),P(ro-9,30,75),['#bd571f','#ffd19b','#e97833','#a03e13','#ffb061']),'#7c3817');
 for(let j=0;j<24;j++)band(ro-9.5,66,71,t+j*15-2.4,t+j*15+2.4,'#99471e','#ffb572',.7);
 }else if(id==='wr'||dc){
 for(let j=0;j<(dc?12:18);j++){let a=mod(t+j*(dc?30:20)+180,360)-180;
 if(a>-89&&a<89)side(ro,rb-3,74.7,a-5,a+5,sheen(74,bronze),'#4b2d1d');
 band(ro-1,39,71,a-8,a+8,'#293952','#688499');
 for(let k=-1;k<=1;k++)wire(seq(0,1,p=>P(ro-3-10*sin(180*p),a+k*4+17*p,68-29*p),.1),4.8)
 }
 }else if(id==='spm'||id==='bldc'){
 for(let j=0;j<4;j++){let a=mod(t+j*90+180,360)-180,col=j%2?['#193c82','#83caff','#357deb','#18438d']:['#9e2836','#ff9e84','#df4741','#902f35'];
 if(a>=-131&&a<=131)side(ro,rb-3,76,Math.max(-90,a-40),Math.min(90,a+40),sheen(76,col),'#18304a');
 band(ro-2,60,76,a-40,a+40,j%2?ice:red,'#223b52')
 }
 }else if(wf||srm){
 if(wf)cylinder(ro,rb-4,74,iron,iron);
 const angles=Array.from({length:4},(_,i)=>mod(t+90*i+180,360)-180).sort((a,b)=>cos(a)-cos(b));
 for(const a of angles){
 let b=wf?34:17;
 if(a-b<90&&a+b>-90){
 let e=a>0?a-b:a+b;
 block(ro,rb-3,43,73,e,sheen(75,iron));
 if(wf)for(let k=0;k<4;k++)wire([P(ro,e,47+k*5),P(rb-3,e,47+k*5)],6);
 side(ro,rb-3,74,Math.max(a-b,-90),Math.min(90,a+b),sheen(74,bright),'#243951')
 }
 band(ro,36,74,a-b,a+b,sheen(74,bright),'#243950');
 if(wf)for(let k=0;k<5;k++)wire(arc(ro-5,42+k*5,a-29,a+29),5.5)
 }
 }else{
 for(let j=0;j<4;j++)for(const sign of [-1,1]){
 const a=t+j*90;if(id==='ipm')path(c,[P(ro-2,a,34),P(ro-2,a+sign*33,65),P(ro-2,a+sign*39,59),P(ro-2,a+sign*8,28)],j%2?ice:red,'#1c3455',1.5);
 else for(let k=0;k<3;k++)line(c,seq(0,1,q=>P(ro-2,a+45+sign*(16+k*9)*q,29+k*13+(37-k*13)*q*q),.1),'#243a51',4);
 }
 }
 for(const r0 of [25,29])band(ro-10,r0-1,r0,0,360,'#4e6277');
 for(let j=0;j<8;j++){let p=P(ro-10,t+j*45,id==='im'?48:29);
 c.save();c.translate(...p);c.scale(ky,1);circle(c,0,0,3.4,'#324762','#e1eff9',.85);circle(c,0,.6,2.1,'#18293a');c.restore()}
 stable('front',()=>stator(false));
 let end=split?-361:-246;
 cylinder(ro-25,ro-10,32,steel,bright);cylinder(ro-28,ro-24,28,bright,steel);cylinder(end,ro-27,19.5,bright,bright);
 if(ring||dc){
 cylinder(ro-89,ro-27,26,iron,iron);
 if(dc){
 cylinder(ro-83,ro-32,28,bronze,bronze);
 for(let j=0;j<12;j++){const a=t+j*30;line(c,[P(ro-83,a,21),P(ro-83,a,28)],'#30262a',1.2);if(cos(a)>0)line(c,[P(ro-83,a,28),P(ro-32,a,28)],'#30262a',1.6)}
 } else for(let j=0;j<(wf?2:3);j++){const x=ro-40-j*18;cylinder(x-10,x,29,bronze,bronze);lid(x-10,24,'#23394c')}
 if(dc){
   const x=(ro-59)*kx+17;
   // A carbon brush on the near cylindrical contact surface. Its opposite is hidden in this projection.
   path(c,[[x-10,-6],[x+9,-6],[x+21,-3],[x+21,10],[x+2,10],[x-10,6]],'#13243b','#12243c');
   path(c,[[x-10,-6],[x+9,-6],[x+21,-3],[x+2,-3]],'#7c8c9f');
   rect(c,x+2,-3,19,13,1,'#36435a','#11253c',.7);txt(c,'+',x+11.4,3.5,11,'white');
   line(c,[[x+16,-3],[x+23,-13],[x+25,-21],[x+35,-23]],'#ad4c30',2.8)
 }else for(const s of [-1,1]){const x=(ro-59)*kx;rect(c,x-10,s===1?27:-44,20,17,2,sheen(44,iron),'#203040');line(c,[[x,s*44],[x-3,s*52],[x-15,s*55]],'#495469',3)}
 }
 band(end-.3,16,19,0,360,sheen(19,steel));lid(end-.65,5.6,'#25344c','#d4e6f0',.8);
 let phase=t-45;if(cos(phase)>0)side(end+4,end+(ring||dc?23:66),19.7,phase-9,phase+9,'#27384b','#a6bac9');
 band(end-1,7,16,phase-8,phase+8,'#185ded');
 // The instructional overlays belong to the moving frame, not the cached housing.
 const guide=state.guide;
 if(srm&&guide){
  for(let j=1;j<=4;j++)if('ACB'[j%3]===srmPhase(state)){
   const a=60*j;
   band(fr-8,79,108,a-17,a+17,'#ffad2780','#ec8b0c',2);
   const p=P(fr-12,a,94);
   circle(c,...p,11,guide==='field'?blue:inlet,'white',1.5);
   txt(c,srmPhase(state),p[0],p[1]+.5,15,'white',730);
  }
 }else if(guide==='current'){
  if(dc){
   const p=[(ro-59)*kx+28,3];
   circle(c,...p,14,null,inlet,2.8);
  }else for(let i=0;i<3;i++){
   phasePin(c,P(fr-10,[45,105,153][i],103),i,phaseCurrent(state,i,id==='bldc'),11);
  }
 }else if(guide==='field'){
  if(dc){
   for(const a of [90,270]){
    const [p,q]=a===90?[64,89]:[89,64];
    arrow(c,P(fr-12,a,p),P(fr-12,a,q),blue,4,10);
   }
  }else{
   const a=state.field,pts=arc(fr-10,122,a-64,a+1),q=pts.at(-1),p=pts.at(-2);
   line(c,pts,'#fff',8);line(c,pts,blue,4.6);
   tip(c,q,Math.atan2(q[1]-p[1],q[0]-p[0]),blue,13);
  }
 }
 if((state.rpm>0&&guide!=='field')||guide==='force'){
 const col=guide==='force'?forceGreen:blue;
 const x=end*kx-1;let pts=seq(110,313,a=>[x+cos(a)*27,sin(a)*40]);line(c,pts,'#fff',6);line(c,pts,col,guide==='force'?4.6:3.1);let q=pts.at(-1),p=pts.at(-2);tip(c,q,Math.atan2(q[1]-p[1],q[0]-p[0]),col,11)
 }
 c.restore();
 const target1=dc?P(fr-2,228,91):P(fr-13,srm?240:split?240:225,96);
 const points=[target1,P(ba-21,285,108),id==='im'?P(ro-10,151,69):(ring||dc)?P(ro-60,12,28):P(end+32,320,18),P(ro+(rb-ro)*.67,-20,74)];
 if(id==='ipm'||id==='syn'){
 const a=id==='syn'?45:21;
 points[3]=P(ro-2,t+a-90*Math.round((t+a)/90),id==='syn'?57:50)
 }
 if(id==='im')points[3]=P(ro+(rb-ro-4)*.67,t+6-15*Math.round((t+27)/15),74.5);
 if(dc){
   points[2]=P(ro-73,45,28);
   points.push([(ro-59)*kx+19,1]);
 }
 return points.map(M)
}
