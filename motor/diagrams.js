'use strict';
function diagram(c,w,h,d,S){
 const k=d.id,step=S.step,t=S.progress,xs=Math.min(w/555,h/334),orange='#d5611a',off='#bdcadd',steelLine='#687c92',font=18;
 c.save();c.translate(w/2,h/2);c.scale(xs,xs);c.translate(-275,-164);
 const label=(s,x,y,col=dark,size=font)=>txt(c,s,x,y,size,col);
 function flow(points,on=true,color=blue){
 line(c,points,on?color:off,3);
 if(!on)return;
 c.save();c.lineDashOffset=-t*680;c.setLineDash([3,16]);line(c,points,'white',2);c.restore();
 }
 const way=(x,y,X,Y,on=true,color=blue)=>{flow([[x,y],[X,Y]],on,color);if(on)tip(c,[X,Y],Math.atan2(Y-y,X-x),color,8)};
 function shaft(x,y,len){rect(c,x,y-6,len,12,2,grad(c,[0,y-6],[0,y+6],bright),steelLine)}
 function unit(x,y,tag,desc,theta,on=true,size=38){
 let col=on?blue:steelLine;
 circle(c,x,y,size+4,'white',col,2);circle(c,x,y,size-3,'#e4edf8',off);
 for(let j=0;j<4;j++)wheel(c,x,y,size-8,j*90+theta,j*90+theta+54,on?(j%2?ice:orange):steelLine,5);
 label(tag,x,y,col,size*.54);label(desc,x,y+size+24,dark,17);
 }
 function box(x,y,tag,name,W=81,on=true){
 rect(c,x-W/2,y-32,W,64,9,on?'#eff5ff':'#f0f4f7',on?'#618be6':off,1.7);
 label(tag,x,y,on?blue:steelLine,19);label(name,x,y+53,dark,16)
 }
 function sline(text,y,col='#3d5877'){label(text,275,y,col,17)}
 function spark(fn,color,y=247,amp=35,x=39,X=511){
 const pts=seq(0,1,p=>[x+(X-x)*p,y-fn(p)*amp],.002);
 line(c,pts,color,2.1)
 }
 function grid(){rect(c,23,182,504,133,12,'#ffffffc9','#dbe6f4');for(let i=0;i<=10;i++)line(c,[[39+47.2*i,202],[39+47.2*i,292]],'#e2ebf7',1);for(let y of [205,247,289])line(c,[[39,y],[511,y]],y===247?'#bdcde3':'#e3ebf5')}
 if(k==='pony'){
 const starter=step<2,main=step===2;label('三相交流',275,18);flow([[275,35],[275,52],[116,52],[116,73]]);flow([[275,52],[353,52],[353,73]]);
 for(const [x,on] of [[116,starter],[353,main]]){line(c,[[x,99],[on?x:x-22,73]],on?blue:steelLine,3);for(let y of [73,99])circle(c,x,y,3.4,'white',blue,1.8);way(x,101,x,132,on);label(on?'入':'切',x+23,86,on?blue:steelLine,16)}
 shaft(148,180,336);unit(116,180,'IM','始動用電動機',S.theta,starter,40);unit(353,180,'SM','同期主電動機',S.theta,true,46);
 label('同じ軸',227,160,steelLine,16);unit(487,180,'負荷','ロール',S.theta,true,29);
 sline(['始動機のトルクで主機も加速','主機を励磁し、電源と同期を合わせる','始動機を切っても直結軸は回転'][step],295,blue);
 }else if(k==='mg'){
 box(63,115,'AC','三相電源',64);way(95,115,130,115);shaft(200,115,77);unit(170,115,'M','交流機',t*960,true,35);unit(309,115,'G','直流発電機',t*960,true,35);way(350,115,421,115,step>0,orange);
 label('直流',386,94,orange,16);unit(465,115,'M','直流主機',S.theta,step>0,39);shaft(508,115,28);
 rect(c,114,45,248,144,11,null,'#648ed8',1.4);label('MG セット',238,26,blue);
 box(310,259,'界磁','電圧調整',86,step>0);flow([[354,259],[375,259],[375,196],[340,196],[340,150]],step>0,orange);
 label('軸で直結',233,96,steelLine,15);label(step===0?'発電機を加速':step===1?'電圧を上げる':'連続して発電',131,252,blue,18)
 }else if(k==='damper'||k==='res'){
 const res=k==='res';
 box(78,66,'三相交流','50 Hz',108);way(132,66,217,66);unit(269,66,res?'IM':'SM',res?'巻線形回転子':'制動巻線付き',S.theta,true,46);shaft(321,66,94);unit(460,66,'負荷','ロール',S.theta,true,38);
 if(res){
 flow([[218,88],[184,99],[184,145],[57,145],[57,252],[113,252]],true,orange);
 flow([[418,252],[495,252],[495,170],[345,170],[345,96],[309,93]],true,orange);
 for(let i=0;i<3;i++){
 const X=114+i*101,skip=i<Math.floor(clamp(t*4,0,3));
 flow([[X,252],...Array.from({length:9},(_,j)=>[X+10+j*10,252+(j%2?9:-9)]),[X+101,252]],!skip,orange);
 flow([[X,252],[X,209],[X+101,209],[X+101,252]],skip,orange);
 label('R'+(i+1),X+50,282,skip?steelLine:orange,17)
 }
 }else{
 box(83,231,'直流','励磁電源',89,step===2);
 way(128,231,220,231,step===2,orange);box(273,231,'界磁','回転子の磁極',102,step===2);
 flow([[274,199],[274,165],[192,165],[192,96],[228,93]],step===2,orange);
 label(step===2?'同期運転':'誘導で加速',435,234,blue);label(step===2?'すべり 0':'すべりあり',435,260,steelLine,16)
 }
 }else if(k==='six'||k==='pulse'){
 const six=k==='six',idx=S.k,plus=phases[idx][0],minus=phases[idx][3];
 label(six?'直流 ＋':'各相の電源 ＋',275,14,blue);line(c,[[42,36],[508,36]],blue,3);
 if(six){line(c,[[42,217],[508,217]],orange,3);for(let x of [139,300,461])line(c,[[x-5,217],[x+5,217]],'#f7fbff',4);label('−',27,217,orange,22)}
 const node=cols=>{let x=cols[0],y=cols[1];circle(c,x,y,3.6,'white',cols[2],1.8)};
 function sw(x,y,on,col){let cl=on?col:steelLine;line(c,[[x,y+20],[on?x:x+19,y-20]],cl,3.3);node([x,y+20,cl]);node([x,y-20,cl]);}
 for(let i=0;i<3;i++){
 const x=93+i*161,p=six?'UVW'[i]:'BCA'[i],hi=six?p===plus:idx%3===i,lo=six?p===minus:false,on=hi||lo,color=lo?orange:blue;
 label(p,x-24,124,on?color:steelLine);sw(x,80,hi,blue);way(x,36,x,58,hi);flow([[x,101],[x,124]],hi);
 if(six){sw(x,173,lo,orange);flow([[x,124],[x,153]],lo,orange);way(x,193,x,217,lo,orange)}
 let X=six?x+46:x;flow(lo?[[X,243],[X,124],[x,124]]:[[x,124],[X,124],[X,243]],on,color);
 circle(c,x,124,4,on?color:off);let q=seq(0,1,z=>[X+9*sin(1440*z),243+41*z],.008);
 flow(lo?q.reverse():q,on,color);
 if(six)flow(lo?[[300,298],[X,298],[X,284]]:[[X,284],[X,298],[300,298]],on,color);
 else{line(c,[[X,284],[X,300]],on?blue:off,3);label('−',X,311,steelLine,22)}
 }
 if(six)circle(c,300,298,4,dark)
 }else{
 const lci=k==='lci',scr=k==='scr',cyc=k==='cyclo',pwm=k==='pwm',a=(1-clamp(t*1.4))*75+8;
 box(54,78,'AC','三相電源',68);
 if(lci||pwm){
 way(88,78,132,78);box(173,78,'AC/DC','整流',82);
 const on=!lci||step===2||t*18%1<.68;flow([[214,78],[239,78]],on);
 if(lci){
 line(c,seq(0,1,q=>[239+66*q,78-10*Math.abs(sin(q*720))],.01),on?blue:off,2.4)
 }else{line(c,[[239,78],[305,78]],blue,3);line(c,[[271,78],[271,94]],blue,2);line(c,[[256,94],[286,94]],blue,2);line(c,[[256,100],[286,100]],blue,2);line(c,[[271,100],[271,113]],blue,2)}
 label(lci?'直流リアクトル':'直流母線',272,25,steelLine,16);way(305,78,331,78,on);
 box(371,78,'DC/AC','インバータ',80);way(412,78,449,78,on,orange);unit(488,78,pwm?'IM':'SM',pwm?'誘導機':'同期機',S.theta,true,35)
 }else{
 way(88,78,179,78);box(259,78,scr?'AC / DC':'AC / AC',scr?'サイリスタ整流':'サイクロコンバータ',158);way(338,78,438,78,true,orange);unit(480,78,cyc?'SM':'DC',cyc?'同期機':'直流主機',S.theta,true,38)
 }
 grid();
 if(lci){
 const gap=step<2;const f=x=>clamp((x-.4)*9);const q=p=>mod(p*2+t*3,1);
 spark(p=>1-f(q(p)),blue,284,69);
 spark(p=>gap?f(q(p)-.27):f(q(p)),orange,284,69);
 sline(gap?'電流をゼロにしてから次の相へ':'電流が重なりながら次の相へ',161,blue);
 }else if(scr){
 spark(p=>cos(mod(720*p+t*600,60)-30+a),blue,256,45);line(c,[[39,256-43*cos(a)],[511,256-43*cos(a)]],orange,2);
 sline('青は出力電圧　　橙は平均電圧',161)
 }else if(cyc){
 spark(p=>sin(360*p-t*360)*.82+.16*sin(10800*p-t*10800),blue);
 spark(p=>sin(360*p-t*360)*.82,orange);sline('青は合成波形　　橙は基本波',161)
 }else{
 spark(p=>sin(p*360-t*360)>Math.abs(mod(p*32,2)-1)*2-1?1:-1,blue);
 spark(p=>sin(p*360-t*360),orange);sline('青はスイッチ電圧　　橙は正弦波指令',161)
 }
 }
 c.restore()
}

