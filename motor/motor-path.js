'use strict';
// The end view and the equivalent circuit share the same right-hand positive brush.
const connectionLesson={
 name:'モーター',headline:'電源からモーターへ',
 options:['端子とブラシ','銅片とコイル','回す力'],
 titles:['２本の線はどこへ？','銅片の先をたどる','電流が軸を回す'],
 next:['銅片につながるコイルを見る','コイルが軸を回す様子を見る','回路全体で電流をたどる'],
 texts:[
   '電源の赤い線は右の端子から黒い＋ブラシへ。ブラシの先は、回転する銅色の輪（整流子）に触れています。電流はコイルを通り、左の−ブラシから青い線で電源に戻ります。',
   '回転を止め、１つのコイルだけを黄色で示します。銅片 A から左下の ⊗ で奥へ入り、裏側で折り返し、右上の ⊙ から手前へ出て銅片 B へ。そこから別のコイルを通り、−ブラシに戻ります。',
   '上の N 極から下の S 極へ向かう磁界の中で、電流が流れる導線は上で右、下で左に力を受けます。両方の力が回転子を時計回りに回し、中心の軸がその力をロールに伝えます。'
 ],
 off:[
   '電源を切って停止した状態です。黒いブラシは銅片に触れたままです。通電すると、固定したブラシから回転する側へ電流を渡せます。',
   '電流が流れていなくても、銅片 A と B は黄色で示した１本の銅線でつながっています。通電すると、奥へ入る位置と手前に出る位置を確認できます。',
   '電源を切って停止した状態です。永久磁石の磁界は残っています。巻線の電流がゼロなので、電流によって軸を回す力は生まれません。'
 ]
};
function showConnection(v){
 const i=v.phase, s=connectionLesson, msg=(v.on?s.texts:s.off)[i];
 $('flowHeadline').textContent=s.titles[i];
 $('flowOn').setAttribute('aria-checked',String(v.on));
 $('flowOn').innerHTML='<span>電源 '+(v.on?'ON':'OFF')+'</span><i></i>';
 $('flowPlay').disabled=!v.on;
 $('flowReading').innerHTML='<p>'+msg+'</p>';
 $('flowNext').innerHTML=icon(i===2?'drive':'layers',18)+s.next[i];
 $('flowArt').setAttribute('aria-label',s.titles[i]+'　'+msg);
 $('modelNote').textContent=[
 '下の回路図は上のモーターの中身です。断面図では手前の配線と奥の巻線を重ね、端子を左右に広げて表示しています。',
 '点線は奥側の折り返しです。２極の重ね巻きで、１巻き分の接続を示した模式図です。ほかのコイルの配線は省略しています。',
 '永久磁石式の例です。矢印は力の向きです。電源の切り替えでは加速や惰性で回る時間を省いています。'
 ][i];
}
function paintConnection(c,w,h,v){
 const {phase:p,t,on}=v;
 const wire=p===1,force=p===2;
 // Lock at a brush-centred snapshot to show one complete winding without visual overlap.
 const theta=wire?-20:-15+24*t;
 const X=180,Y=173,scale=.822;
 const ink='#132d4d',mute='#596d87',send='#d74229',ret='#185dc8',teal='#007962',yellow='#ffce30',gray='#8796a9',edge='#d4dfec';
 const label=(a,x,y,size=13,col=ink,weight=690)=>txt(c,a,x,y,size,col,weight);
 c.save();c.scale(w/360,h/391);
 function trace(pts,color,width=3,lit=on,gap=34){
   line(c,pts,'#ffffffed',width+2.7);
   line(c,pts,color,width);
   if(!lit)return;
   let pos=mod(t*41,gap);
   for(let i=1;i<pts.length;i++){
     const u=pts[i-1],dx=pts[i][0]-u[0],dy=pts[i][1]-u[1],len=Math.hypot(dx,dy);
     if(len<.05)continue;
     for(;pos<len;pos+=gap)circle(c,u[0]+dx*pos/len,u[1]+dy*pos/len,3.2,color,'#fff',1.1);
     pos-=len
   }
 }
 function pointer(x,y,a,col,r=9){
   if(!on)return;
   tip(c,[x,y],a*rad,col,r)
 }
 function tag(name,x,y,width,color=ink,pts=[]){
   if(pts.length){
     line(c,pts,'white',3.7);line(c,pts,color,1.35);
     circle(c,...pts.at(-1),2.5,color,'white',1)
   }
   rect(c,x-width/2,y-11,width,22,6,'#fffffff7',edge,1);
   label(name,x,y+.4,12.7,color,730)
 }
 function terminal(x,y){
   rect(c,x-10,y-6,20,12,2,grad(c,[x,y-6],[x,y+6],['#ac661e','#ffdf8c','#e09b3e']),'#8e541f',1);
   circle(c,x,y,4.1,'#f4ede5','#714925',1.1);
   line(c,[[x-2.1,y+2.1],[x+2.1,y-2.1]],'#6a5441',1.25)
 }
 function brush(x,y,sg){
   const g=grad(c,[x,y-9],[x,y+9],['#4d627b','#263952','#101f34']);
   rect(c,x-11,y-9,22,18,2.3,g,'white',.85);
   label(sg===1?'＋':'−',x,y+.5,16,'white',780)
 }
 function block(x,y,ww,hh){
   rect(c,x,y,ww,hh,2,grad(c,[x,y],[x+ww,y],['#db722b','#ffc585','#eb8c3c']),'#975024',1)
 }
 // Reuse the atlas's rotor, poles, slots, shaft and commutator geometry.
 c.save();c.translate(X,Y);c.scale(scale,scale);
 c.save();c.translate(-172,-172);
 front(c,344,344,m,{theta,field:0,rpm:0,hideCurrent:wire||!on,unpowered:!on},true);
 c.restore();
 if(wire)circle(c,0,0,61,null,'#f1f6ff99',41);
 c.restore();
 // Two separately insulated leads are in front of the rotor, on the brush holder.
 const z=23;
 for(const sg of [-1,1]){
   const color=sg>0?send:ret;
   const a=[[X+sg*54,z],[X+sg*162,z],[X+sg*162,Y],[X+sg*144,Y],[X+sg*52,Y]];
   trace(sg>0?a:a.slice().reverse(),color,p===0?3.9:2.9);
   pointer(X+sg*117,z,0,color);pointer(X+sg*162,73,90*sg,color);
   pointer(X+sg*111,Y,180,color);pointer(X+sg*73,Y,180,color);
   terminal(X+sg*129,Y);
   brush(X+sg*41,Y,sg);
   if(on)line(c,[[X+sg*30,Y-5],[X+sg*30,Y+5]],teal,2.6);
 }
 rect(c,X-54,z-16,108,32,8,'#fff','#b8cce2',1);
 label(on?'直流電源':'電源 OFF',X,z+.5,13.2,on?ink:mute,720);
 for(const sg of [-1,1]){
   circle(c,X+sg*54,z,11,sg>0?send:ret);
   label(sg>0?'＋':'−',X+sg*54,z+.4,16,'white',780)
 }
 if(p===0){
   for(const sg of [-1,1]){
     const suffix=sg>0?'＋':'−',color=sg>0?send:ret;
     tag(suffix+'端子',X+sg*129,132,55,color,[[X+sg*129,143],[X+sg*129,162]]);
     tag(suffix+'ブラシ',X+sg*126,250,76,ink,[[X+sg*116,240],[X+sg*66,213],[X+sg*41,184]]);
   }
   if(on)spinner(c,X,Y,124,232,304,blue,2.8)
 }
 if(wire)exposeCoil();
 if(force)showForce();
 // This region follows the same terminal positions as the end view.
 rect(c,6,300,348,85,10,'#ffffff',edge,1);
 if(force)transmission();else circuit();
 c.restore();

 function exposeCoil(){
   const point=(a,r)=>[X+r*cos(a),Y+r*sin(a)];
   const entry=point(theta+180,53.4),exit=point(theta,53.4);
   const A=point(theta+15,24.5),B=point(theta-15,24.5);
   const sideA=[A,point(27,37),...seq(40,148,a=>point(a,42)),entry];
   const rear=seq(theta+180,theta+360,a=>point(a,53.4+10*clamp(1-Math.abs(a-180)/20)),2);
   const sideB=[exit,point(-25,38),B];
   const link=on?ret:'#956224';
   for(const pts of [sideA,rear,sideB]){
     line(c,pts,'#6e4a1a',9.2);line(c,pts,yellow,7.6);
     if(pts===rear){
       c.save();c.setLineDash([4,4]);line(c,pts,link,2.8);c.restore()
     }else line(c,pts,link,3.1)
   }
   if(on){
     const poly=[...sideA,...rear,...sideB],gap=28;
     let n=mod(t*35,gap);
     for(let j=1;j<poly.length;j++){
       const x=poly[j-1][0],y=poly[j-1][1],dx=poly[j][0]-x,dy=poly[j][1]-y,d=Math.hypot(dx,dy);
       if(d<.01)continue;
       for(;n<d;n+=gap)circle(c,x+dx*n/d,y+dy*n/d,3.2,'white',link,1.45);
       n-=d
     }
   }
   // The stationary return lead crosses in front of the hidden end turn. No junction here.
   line(c,[[X-74,Y],[X-53,Y]],'white',8);
   line(c,[[X-74,Y],[X-51,Y]],ret,2.9);
   pointer(X-73,Y,180,ret,9);
   pointer(...point(98,42),188,link,10);
   pointer(...point(256,53.4),346,link,10);
   for(const [pos,name] of [[A,'A'],[B,'B']]){
     circle(c,...pos,7.1,'#ffe9ba','#94501a',.95);
     label(name,pos[0],pos[1]+.25,11.5,'#6a2e06',760)
   }
   currentSymbol(c,...entry,on?-1:0,8.4,true);
   currentSymbol(c,...exit,on?1:0,8.4,true);
   tag(on?'手前へ':'巻線',299,119,66,ink,[[274,129],[253,144],[exit[0]+9,exit[1]-4]]);
   tag(on?'奥へ':'巻線',56,234,58,ink,[[79,225],[106,205],[entry[0]-9,entry[1]+6]]);
   tag('裏の線',55,93,61,ink,[[80,100],[110,111],point(230,53.4)]);
   tag('表の線',303,250,61,ink,[[278,244],[247,228],point(62,42)])
 }


 function circuit(){
   const r=on?ret:gray,g=on?teal:gray;
   const y=344,left=101,right=259;
   // Each winding symbol represents a series of coils, except for the highlighted single turn.
   const winding=(x0,x1,yy,k)=>seq(0,1,a=>[x0+(x1-x0)*a,yy-9*Math.abs(sin(180*k*a))],.015);
   for(const sg of [-1,1]){
     const q=sg>0?send:ret,lead=[[X+sg*159,y],[X+sg*112,y]];
     trace(sg>0?lead:lead.reverse(),q,3.1);
     pointer(X+sg*142,y,180,q,8.8);
     brush(X+sg*102,y,sg);
     block(sg>0?258:89,y-11,13,22);
     if(on)line(c,[[X+sg*91,y-6],[X+sg*91,y+6]],teal,2.25)
   }
   label('回路図',40,317,12.6,mute);
   label('銅片',95,321,11.7,'#924516');label('銅片',265,321,11.7,'#924516');
   if(!wire){
     for(const bottom of [true,false]){
       const yy=bottom?373:324,co=bottom?g:r;
       const pts=[[right,y],[right-13,y],[right-13,yy],...winding(212,148,yy,6),[left+13,yy],[left+13,y],[left,y]];
       trace(pts,co,2.65,on,36);
       pointer(226,yy,180,co);pointer(123,yy,180,co)
     }
     label('コイル',180,345,13.4,ink);
     label('ブラシ',73,371,11.7,mute);label('ブラシ',287,371,11.7,mute)
   }else{
     const top=324;
     const single=[[244,y],[244,top],...winding(232,190,top,4),[177,top]];
     trace([[right,y],[244,y]],r,3);line(c,single,yellow,9);line(c,single,r,3.2);
     pointer(189,top,180,r,8.5);
     trace([[170,top],...winding(157,127,top,3),[115,top],[115,y],[left,y]],r,2.7);
     trace([[right,y],[244,y],[244,373],...winding(211,149,373,6),[115,373],[115,y],[left,y]],g,2.8);
     pointer(219,373,180,g);pointer(131,373,180,g);
     for(const [x,yy,letter] of [[264.5,y,'A'],[173,top,'B']]){
       circle(c,x,yy,8,'#ffe9ba','#94501a',1);label(letter,x,yy+.5,12,'#69310b',760)
     }
     label('同じコイル',207,347,12.3,'#834812');
     label('ほかの巻線',62,371,11.6,mute,600);
     line(c,[[96,370],[115,373]],mute,1.1)
   }
 }
 function showForce(){
   if(on){
     for(const side of [-1,1]){
       const y=Y+side*66,a=[X+side*24,y],b=[X-side*27,y];
       arrow(c,a,b,'#fff',8.2,17);arrow(c,a,b,teal,4.7,12.5);
       const dx=side===-1?116:-116;
       tag(side===-1?'右に力':'左に力',X+dx,side===-1?88:258,63,teal,[[X+dx*.8,side===-1?91:255],[X+dx*.45,y],b])
     }
     spinner(c,X,Y,125,212,272,teal,3.5)
   }
   tag('回転軸',55,99,65,ink,[[83,104],[111,114],[X-8,Y-8]]);
   tag('回転子',302,247,63,ink,[[278,242],[254,228],[X+41,Y+39]]);
 }
 function transmission(){
   const y=347;
   // Simplified side elevation of a mechanically coupled output shaft and roll.
   const drum=(x,l,r,colors,face)=>{
     rect(c,x,y-r,l,2*r,2,grad(c,[x,y-r],[x,y+r],colors),'#475979',.85);
     c.beginPath();c.ellipse(x+l,y,r*.32,r,0,0,R2);fill(c,face);stroke(c,'#3e5572',.85)
   };
   drum(23,312,5,bright,'#6d849d');
   drum(39,30,12,bronze,'#dc853f');
   drum(78,59,20,steel,'#748aa2');
   for(let k=0;k<12;k++){
     const a=theta+k*30;
     if(cos(a)<0)continue;
     const yy=y+17*sin(a);
     line(c,[[75,yy],[140,yy]],'#834325',3.5);line(c,[[75,yy-0.4],[140,yy-0.4]],'#f9a04f',2.2)
   }
   drum(140,86,5,bright,'#72829c');
   drum(192,18,11,iron,'#526781');
   drum(235,69,20,steel,'#9baebd');
   const q=mod(theta,90);
   for(let pos=q;pos<360;pos+=90){
     if(cos(pos)<0)continue;
     const yy=y+18*sin(pos);
     line(c,[[237,yy],[303,yy]],'#294761',1.6)
   }
   drum(304,26,5,bright,'#bccbd8');
   label('回転子',107,314,12.7);label('回転軸',177,323,12.7);
   label('ロール',270,314,12.7);
   line(c,[[177,332],[177,340]],mute,1.1);
   label('軸でつないで力を伝える',180,377,12.2,mute);
   if(on)for(const x of [151,320]){
     const pts=seq(320,64,a=>[x+cos(a)*7,y+sin(a)*16],6);
     line(c,pts,'white',4.4);line(c,pts,teal,2.4);
     const z=pts.at(-1),b=pts.at(-2);tip(c,z,Math.atan2(z[1]-b[1],z[0]-b[0]),teal,7.2)
   }
 }
}
