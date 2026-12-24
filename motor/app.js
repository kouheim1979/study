'use strict';
const $=id=>document.getElementById(id);
const icons={
 zoom:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5M7 10.5h7M10.5 7v7"/>',
 motor:'<path d="m12 2 8.7 5v10L12 22l-8.7-5V7z M3.6 7.1 12 12l8.4-4.9M12 12v10M7.4 4.7l8.6 5"/>',
 drive:'<rect x="8" y="8" width="8" height="8" rx="2"/><path d="M2 4h9v4m2 8v4h9M2 12h6m8 0h6"/><circle cx="3" cy="4" r="1.4"/><circle cx="21" cy="20" r="1.4"/>',
 history:'<path d="M3 4v5h5M3.5 9a9 9 0 1 1-.1 6M12 7v5l3 2"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 5.2 2L12 13v.5m0 3.2v.15"/>',
 compare:'<path d="M12 2v20M9 5H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h5m6 0h5a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-5"/>',
 down:'<path d="m6 9 6 6 6-6"/>',tag:'<path d="M4 3h8l9 9-9 9-9-9V4a1 1 0 0 1 1-1Z"/><circle cx="8" cy="8" r="1.2"/>',
 expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/>',shrink:'<path d="M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5"/>',
 play:'<path d="M7 4.8a1 1 0 0 1 1.5-.8l11.1 7.2a1 1 0 0 1 0 1.6L8.5 20a1 1 0 0 1-1.5-.8Z" fill="currentColor" stroke="none"/>',
 pause:'<rect x="5.5" y="4" width="4.4" height="16" rx="1.2" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4.4" height="16" rx="1.2" fill="currentColor" stroke="none"/>',
 step:'<path d="M6 5v14l10-7Z" fill="currentColor" stroke="none"/><path d="M18 6v12" stroke-width="2.3"/>',again:'<path d="M3 5v5h5M3.5 10a8.6 8.6 0 1 1 .5 6"/>',
 book:'<path d="M12 6c-3-2-6.5-2.5-10-1v14c3-1.5 7-1 10 1 3-2 7-2.5 10-1V5c-3.5-1.5-7-1-10 1v14"/>',
 audio:'<path d="M3 9v6h4l5 4V5L7 9H3m13-.5c2 2 2 5 0 7m3-10c4 4 4 9 0 13"/>',stop:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
 tune:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',bulb:'<path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9Zm1 4h4"/>',info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.2"/>',layers:'<path d="m2 7 10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5"/>'
};
function icon(key,size=20){return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[key]+'</svg>'}
function button(id,key,label,n=20,show=false){let el=$(id);el.innerHTML=icon(key,n)+(show?'<span>'+label+'</span>':'');el.setAttribute('aria-label',label);el.title=label}
function thumb(m){
 if(m.m)return icon('drive',24);
 let id=m.id,im=id==='im',srm=id==='srm',rings='';
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>'<g transform="rotate('+(360*i/n)+')">'+fn(i)+'</g>').join('');
 const dot=(r,f)=>'<circle r="'+r+'" fill="'+f+'"/>';
 const long=(x,y,w,h,f,rx=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+f+'" rx="'+rx+'"/>';
 const cu='#de7b30',metal='#70859d';
 if(im||id==='wr'||id==='dc')rings=repeat(im?18:id==='wr'?9:12,()=>long(-1.4,-14,2.8,im?4.5:6,cu))+dot(8,id==='dc'?cu:metal)+dot(6,id==='wr'?cu:'#dce4ef');
 else if(id==='syn')rings=repeat(4,()=>'<path d="M-10-9Q0 6 10-9M-7-12Q0-2 7-12" stroke="#3e556b" stroke-width="1.9" fill="none"/>');
 else if(id==='ipm')rings=repeat(4,i=>'<path d="M-8-10 0-6 8-10" stroke="'+(i%2?ice:red)+'" stroke-width="3.7" fill="none"/>');
 else if(srm||id==='wf')rings=repeat(4,()=>long(-4.5,-15,9,13,metal)+(srm?'':long(-7,-12,14,5,cu)));
 else rings=repeat(id==='spm'?4:6,i=>'<path d="'+(id==='spm'?'M-10-10Q0-18 10-10':'M-6-12Q0-15 6-12')+'" stroke="'+(i%2?ice:red)+'" stroke-width="5.3" fill="none"/>');
 return '<svg class="thumb" viewBox="-22 -22 44 44" aria-hidden="true">'+dot(20,'#536b86')+dot(18,'#dae3ef')+repeat(srm?6:18,()=>long(-1.4,-20,2.8,4.5,'#8396af'))+dot(15,srm?'#f3f6fa':'#bfcddb')+rings+dot(5,'#3b546c')+dot(3,'#e2edf7')+'</svg>'
}
let mode=0,m=motors[0],d=drives[0],view=0,part=-1,chapter=0,showTags=true,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,start=false,speed=1,clock=0,freq=50,load=50,voice=null,comp=null,expanded=false;
let rotorShift=0,fieldShift=0;
const current=()=>mode===1?d:m;
const btn=(s,v,active=false)=>'<button data-val="'+v+'" class="'+(active?'active':'')+'" aria-pressed="'+active+'">'+s+'</button>';
const seconds=()=>mode===1?15:start?12:4;
const slow=0.06;
const fmt=n=>Math.round(n).toLocaleString('ja-JP');
function resetParams(){load=50;freq=m.id==='dc'?24:50}
function stateOf(motor,time,starting=false,fr=freq,L=load,shift=false){
 const id=motor.id,im=['wr','im'].includes(id),dc=id==='dc',sr=id==='srm',bl=id==='bldc',lag=(id==='syn'?36:60)*L/100,ns=dc?0:fr*(sr?15:30),steady=dc?3000*fr/24-3*L:ns*(im?1-(.002+L*.00036):1);
 let a=starting?clamp(time/9):1,avg=starting?(time<=9?time*time/18:time-4.5):time,theta=steady*avg*slow+(shift?rotorShift:0),field=im?time*ns*slow+(shift?fieldShift:0):theta+lag/2;
 if(dc||sr)field=0;
 const sector=Math.floor((theta+(bl?75:0)+1e-6)/30),k=mod(sector,6);
 if(bl)field=sector*30-15;
 let rpm=steady*a,n=im?ns:ns*a;
 return {theta:mod(theta,360),field:mod(field,360),rpm,ns:n,slip:im?100*(1-rpm/ns):0,k,lag,start:starting,progress:starting?time/12:mod(time,4)/4,step:Math.min(2,Math.floor(time/4))}
}
function liveState(){return stateOf(m,clock,start,freq,load,true)}
function changeInputs(f,l){
 const prev=liveState();freq=f;load=l;
 const next=liveState();rotorShift=mod(rotorShift+prev.theta-next.theta,360);fieldShift=mod(fieldShift+prev.field-next.field,360)
}
function driveState(){
 let p=clamp(clock/15),s=Math.min(2,Math.floor(p*3)),k=d.id;
 let ramp=clamp(p*1.5),n=k==='cyclo'?300:k==='res'||k==='pwm'?1470:k==='pulse'?750:1500;
 let rpm=n*ramp,theta=(p<2/3?clock*clock/20:clock-5)*slow*n;
 if(k==='mg'){rpm=n*clamp((p-1/3)*3);theta=n*slow*(clock<5?0:clock<=10?(clock-5)**2/10:clock-7.5)}
 if(k==='six'||k==='pulse'){theta=clock*48;rpm=n}
 return {theta:mod(theta,360),step:s,progress:p,rpm,k:mod(Math.floor(theta/30+1e-6),6)}
}
function metrics(S){
 let v=S.rpm,F=fmt;
 if(mode===1){
 let stage=String(S.step+1)+' / 3',q=d.id,values={pony:['始動機',S.step===2?'切':'入','主機電源',S.step===2?'入':'切'],damper:['始動機','なし','直流励磁',S.step===2?'入':'切'],res:['外部抵抗',(3-Math.floor(clamp(S.progress*4,0,3)))+' 段','すべり',(100-v/15).toFixed(1)+'%'],mg:['発電機',S.step===0?'加速中':'発電中','主機電源','直流'],scr:['点弧角',Math.round((1-clamp(S.progress*1.4))*75+8)+'°','転流','電源'],lci:['転流方式',S.step<2?'断続':'負荷','界磁','励磁中'],cyclo:['入力','50 Hz','出力','10 Hz'],pwm:['出力周波数',F(50*clamp(S.progress*1.5))+' Hz','極数','4 極'],six:['ステップ',S.k+1+' / 6','通電相',phases[S.k]],pulse:['励磁相','BCA'[S.k%3]+' 相','軸の角度',Math.floor(S.theta)+'°']}[q];
 return [[values[0],values[1]],q==='scr'?['平均電圧比',F(100*cos((1-clamp(S.progress*1.4))*75+8)),'%']:q==='six'||q==='pulse'?['機械角の刻み','30','°']:['主機の速度',F(v),'rpm'],[values[2],values[3]]]
 }
 let val=['回転子速度',F(v),'rpm'];
 if(m.id==='dc')return [['直流電圧',freq,'V'],val,['負荷',load,'%']];
 if(m.id==='bldc')return [['ステップ',S.k+1+' / 6'],val,['通電相',phases[S.k]]];
 if(m.id==='srm')return [['励磁相',srmPhase(S)+' 相'],val,['回転子突極','4','極']];
 return [['同期速度',F(S.ns),'rpm'],val,['im','wr'].includes(m.id)?['すべり',S.slip.toFixed(1),'%']:['負荷角（電気角）',F(S.lag),'°']]
}
function menuHTML(){
 let data=mode===0?motors:drives,last='';
 return data.map(el=>{let h=el.group!==last?(last?'</div>':'')+'<div class="group"><h3>'+el.group+'</h3>':'';last=el.group;return h+'<button class="entry '+(el===current()?'active':'')+'" data-route="'+el.id+'" aria-pressed="'+(el===current())+'">'+thumb(el)+'<span>'+el.short+(el.sub?'<small>'+el.sub+'</small>':'')+'</span></button>'}).join('')+'</div>'
}
function route(id,init=false){
 const toCurrent=id==='dc-flow'||id==='dc-connect',toMotor=id==='dc-connect';
 const toThree=id==='dc-3coil';
 if(toCurrent||toThree)id='dc';
 stopVoice();if($('box').open)$('box').close();if(expanded)full(false);
 if(id==='history')mode=2;
 else if(motors.some(x=>x.id===id)){mode=0;m=motors.find(x=>x.id===id);view=m.id==='dc'?1:0;resetParams();if(m.id==='dc')showTags=true}
 else if(drives.some(x=>x.id===id)){mode=1;d=drives.find(x=>x.id===id)}
 else{route('im');return}
 rotorShift=fieldShift=0;part=-1;chapter=0;clock=0;start=false;playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!init&&location.hash!=='#'+id)history.pushState({},'','#'+id);
 document.querySelector('main').className='wrap'+(mode===2?' timepage':'');
 $('history').hidden=mode!==2;
 $('tabs').innerHTML=[['motor','モーター図鑑'],['drive','駆動回路'],['history','歴史年表']].map(([i,name],k)=>btn(icon(i)+name,k,mode===k)).join('');
 if(mode===2){$('history').innerHTML='<h1>モーターの歴史</h1><p class="desc">電気で回す実験から、圧延ロールの速度を自在に変える技術へ。各年代の図を開いて動きを確かめられます。</p>'+historyRows.map(([year,name,p,...ids])=>'<div class="hist"><span class="year">'+year+'</span><div class="event"><h3>'+name+'</h3><p class="desc">'+p+'</p>'+ids.map(link).join('')+'</div></div>').join('')+references()}
 else{
 $('side').innerHTML=menuHTML();$('title').textContent=current().title;$('titlebutton').className=current().title.length>12?'long':current().title.length>9?'medium':'';$('abbr').textContent=current().abbr;$('abbr').hidden=!current().abbr;$('english').textContent=current().en;$('down').innerHTML=icon('down',22);$('titlebutton').disabled=innerWidth>1030;
 $('titlebutton').title=mode?'駆動回路を選ぶ':'モーターを選ぶ';
 button('compare',mode?'motor':'compare',mode?'主機を見る':'比較する',18,true);
 button('start','again',mode?'最初から':'始動を見る',17,true);
 $('art').setAttribute('aria-label',current().title+'の動作模式図');
 $('tip').innerHTML=icon('bulb',17)+'<span>'+current().tip+'</span>';
 $('extras').innerHTML='<details><summary>'+(mode?'回路の見方とモデルの前提':'計算式と実機での使われ方')+'</summary><p>'+current().eq+'</p>'+(mode?'':'<p>'+m.example+'</p>')+'<p>図の回転・波形・始動時間・負荷特性は学習用の模式表現です。表示値は動作例で、機器の選定や保護設定用の値ではありません。</p></details>'+references();
 if(!mode){
 const links=({wf:['pony','damper','lci','cyclo'],dc:['mg','scr'],wr:['res'],im:['pwm','cyclo']})[m.id]||[m.drive];
 $('extras').insertAdjacentHTML('afterbegin','<div class="related"><h2>'+icon('drive',18)+'関連する駆動回路</h2>'+links.map(link).join('')+'</div>')
 }
 toolsUI();controls();lesson();adjust();draw()
 }
 window.scrollTo(0,0);if(toThree)openThreeCoils();else if(toCurrent)openCurrent(toMotor?3:0)
}
function link(id){const el=[...motors,...drives].find(x=>x.id===id);return '<button class="outline" data-route="'+id+'">'+el.short+'</button>'}
function references(){return '<details><summary>参考資料・関連リンク</summary>'+sources.map(([name,url])=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+name+'</a>').join('')+'</details>'}
function toolsUI(){
 if(!mode){$('views').className='seg';$('views').innerHTML=['立体図','断面図','分解図'].map((name,i)=>btn(name,i,view===i)).join('')}
 else{$('views').className='';$('views').innerHTML='<h2>'+icon('drive')+'動作回路</h2>'}
 $('labels').hidden=!!mode;button('labels','tag','部品名',17,true);$('labels').classList.toggle('active',showTags);$('labels').setAttribute('aria-pressed',showTags);button('expand',expanded?'shrink':'expand',expanded?'縮小':'拡大');
 dcDiagramTools();buildTags()
}
function buildTags(){
 const names=mode||!showTags?[]:partsForView().map(p=>p[0]);
 if(view===1&&names.length){if(['wr','wf'].includes(m.id))names[2]='回転軸';if(m.id==='im')names[2]='回転軸'}
 $('tags').innerHTML=names.map((v,i)=>'<button data-part="'+i+'" class="part '+(part===i?'active':'')+'">'+v+'</button>').join('')
 electricalLesson.setup()
}
function controls(){
 button('play',playing?'pause':'play',playing?'一時停止':'再生',22);
 button('step','step','コマ送り',23);$('start').classList.toggle('active',start);
 $('speed').innerHTML=[.25,.5,1,2].map(s=>btn(s+'×',s,speed===s)).join('')
}
function lesson(){
 let e=current(),info=part>=0?(view===1&&part===2&&m.id!=='dc'?axle:partsForView()[part]):null;
 const audio='speechSynthesis' in window?'<button id="listen" class="icon"></button>':'';
 $('lesson').innerHTML='<div class="bar"><h2>'+icon(info?'tag':'book',21)+(info?'部品の役割':mode?'動作の流れ':'回るしくみ')+'</h2>'+audio+'</div>'+(info?'<div class="partinfo"><h3>'+info[0]+'</h3><p>'+info[1]+'</p><button class="active" id="backlesson">'+icon('book',17)+'解説に戻る</button></div>':e.steps.map(([a,b],i)=>'<div class="accordion"><button data-chapter="'+i+'" class="acchead '+(i===chapter?'active':'')+'" aria-expanded="'+(chapter===i)+'"><span class="num">'+(i+1)+'</span><span class="text">'+a+'</span>'+icon('down',17)+'</button>'+(i===chapter?'<p>'+b+'</p>':'')+'</div>').join(''));
 if($('listen')){button('listen','audio','この解説を読み上げる',19);$('listen').onclick=()=>speak((info||e.steps[chapter]).join('。'))}
 if($('backlesson'))$('backlesson').onclick=()=>{part=-1;stopVoice();buildTags();lesson();draw()}
}
function bar(el){el.style.setProperty('--value',100*(Number(el.value)-Number(el.min))/(Number(el.max)-Number(el.min))+'%')}
function range(id,name,val,min,max,unit){
 return '<label class="line" for="'+id+'"><span>'+name+'</span><b id="'+id+'val">'+val+' '+unit+'</b></label><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" value="'+val+'"><div class="ends"><span>'+min+' '+unit+'</span><span>'+max+' '+unit+'</span></div>'
}
function adjust(){
 if(mode){
 $('adjust').innerHTML='<h2>'+icon('motor')+'関連するモーター</h2><div style="margin:15px 0 10px">'+link(d.m)+'</div><p class="sub" style="line-height:1.8">回路は電力とトルクの流れを示した概念図です。実際の結線や操作手順とは異なります。</p>';return
 }
 const dc=m.id==='dc',single=['srm','bldc'].includes(m.id);
 $('adjust').innerHTML='<div class="bar"><h2>'+icon('tune')+'運転条件</h2><button class="quiet" id="restore">'+icon('again',15)+'リセット</button></div>'+range('freq',dc?'電機子電圧':m.id==='srm'?'1 相の励磁周波数':m.id==='bldc'?'電気周波数':'電源周波数',freq,dc?6:10,dc?24:60,dc?'V':'Hz')+(single?'<p class="sub" style="margin-top:16px;line-height:1.8">コマ送りで次の励磁パターンを確認できます。</p>':range('load','負荷率',load,0,100,'%'));
 $('restore').onclick=()=>{changeInputs(m.id==='dc'?24:50,50);adjust();draw()};
 for(const id of ['freq','load'])if($(id)){bar($(id));$(id).oninput=e=>{let v=+e.target.value;changeInputs(id==='freq'?v:freq,id==='load'?v:load);bar(e.target);$(id+'val').textContent=v+' '+(id==='load'?'%':dc?'V':'Hz');draw()}}
}
function stopVoice(){if(voice){voice=null;window.speechSynthesis.cancel()}if($('listen')){button('listen','audio','この解説を読み上げる');$('listen').classList.remove('active')}}
function speak(text){
 if(voice){stopVoice();return}
 const u=voice=new SpeechSynthesisUtterance(text);u.lang='ja-JP';u.rate=.95;
 u.onend=()=>{if(voice===u)stopVoice()};u.onerror=()=>{if(voice===u){stopVoice();$('tip').textContent='このブラウザでは日本語を読み上げられません。画面の解説をご覧ください。'}};
 button('listen','stop','読み上げを停止',18);$('listen').classList.add('active');speechSynthesis.speak(u)
}

function labelLines(c,w,h,pts){
 const mobile=w<510,cut=view===1,split=view===2;
 const top=mobile?.105:.16,btm=cut?(mobile?.775:.74):split?.864:.82;
 const coords=[[.133,split?.13:top],[.865,split?.1:top],[.135,btm],[.865,split?.785:btm]];
 if(isDC())coords.push(...(cut?[[.109,.455],[.891,.455]]:[[split?.36:.49,.088]]));
 Array.from($('tags').children).forEach((el,i)=>{
 let x=clamp(w*coords[i][0],el.offsetWidth/2+5,w-el.offsetWidth/2-5),y=h*coords[i][1];
 if(start&&i>1&&i<=3)y-=h*.028;
 el.style.left=x+'px';el.style.top=y+'px';
 const p=pts[i],q=[x+(i%2?-1:1)*Math.min(Math.abs(p[0]-x)*.42,w*.083),y];
 if(cut&&isDC()&&i>=4){
   const sign=i===4?-1:1,unit=Math.abs(p[0]-w/2)/44.5;
   const yy=p[1]-17*unit;
   const guide=[[x,y],[w/2+sign*115*unit,yy],[p[0]+sign*14*unit,yy],[p[0],p[1]-8*unit]];
   line(c,guide,'#ffffffed',3.6);line(c,guide,blue,1.55);
   circle(c,...guide.at(-1),2.6,blue,'white',1);
   if(i===part)rect(c,p[0]-9*unit,p[1]-10*unit,18*unit,20*unit,3,null,blue,1.8);
   return;
 }
 let path1=[[x,y],q,p];if(split&&i===3)path1=[[x,y],[w*.55,y],p];
 line(c,path1,'#ffffffe0',3.2);line(c,path1,i===part?blue:'#627b9d',i===part?1.95:1.2);
 if(i===part)circle(c,...p,11,'#235eed42',blue,1.2);
 circle(c,...p,mobile?3.1:4,blue,'white',1.6)
 })
}
let prevStats='';
function draw(){
 if(mode===2)return;
 let S=mode===1?driveState():liveState();
 if((mode||start)&&chapter!==S.step&&part<0){chapter=S.step;stopVoice();lesson()}
 let surf=surface($('art'));if(!surf)return;const {c,w,h}=surf;
 if(mode===1)diagram(c,w,h,d,S);
 else{
 S.guide=electricalLesson.active();
 const pts=view===1?front(c,w,h,m,S):axon(c,w,h,m,S,view===2);
 if(showTags)labelLines(c,w,h,pts);
 electricalLesson.frame(S);
 }
 const readings=metrics(S).map(([name,n,unit])=>'<div class="reading"><span>'+name+'</span><b>'+n+(unit?'<em>'+unit+'</em>':'')+'</b></div>').join('');
 if(prevStats!==readings){$('readings').innerHTML=readings;prevStats=readings}
 let text='';
 if(start){
 const f=clamp(clock/9);
 text=m.id==='wr'?['外部抵抗を全段投入','抵抗を順に短絡','外部抵抗なしで運転'][S.step]:m.id==='im'?['回転磁界が導体を横切る','誘導電流で加速','すべりを残して運転'][S.step]:m.id==='dc'?'整流子で切り替えながら'+(f===1?'定常運転':'加速'):m.id==='bldc'||m.id==='srm'?'励磁を切り替えながら'+(f===1?'定常運転':'加速'):'インバータ出力　'+(freq*f).toFixed(1)+' Hz'
 }
 if($('caption').textContent!==text)$('caption').textContent=text;
 const progress=mode||start?clock/seconds():!playing&&clock>0&&mod(clock,4)===0?1:mod(clock,4)/4;
 $('seek').value=clamp(progress)*1000;bar($('seek'));
 let e=mode||start?(clamp(progress)*seconds()).toFixed(1)+' / '+seconds()+' s':'低速表示';
 if($('elapsed').textContent!==e)$('elapsed').textContent=e
}
function full(flag){
 expanded=flag;$('viewer').classList.toggle('big',flag);document.body.classList.toggle('lock',flag);toolsUI();draw()
}
function popup(title,body,narrow=false){
 stopVoice();const dlg=$('box');dlg.className=narrow?'narrow':'';
 $('boxbody').innerHTML='<div class="boxtitle"><h2>'+title+'</h2><button class="icon" id="dismiss" aria-label="閉じる">'+icon('close')+'</button></div><div class="boxpad">'+body+'</div>';
 $('dismiss').onclick=()=>dlg.close();if(!dlg.open)dlg.showModal();dlg.scrollTop=0
}
function compare(){
 comp={pair:[m,m.id==='im'?motors[2]:motors[m.id==='ipm'?3:0]],time:0,run:true};
 const col=i=>'<div><select aria-label="比較するモーター '+(i+1)+'" id="choice'+i+'">'+motors.map(x=>'<option value="'+x.id+'" '+(comp.pair[i]===x?'selected':'')+'>'+x.short+'</option>').join('')+'</select><canvas id="compare'+i+'"></canvas><div id="facts'+i+'"></div></div>';
 popup('断面で比較する','<div class="comp">'+col(0)+col(1)+'</div><div class="comparebar"><button class="outline" id="compplay"></button><button class="outline" id="compreset">頭出し</button></div><p class="sub" style="margin:15px 0 0">交流は 50 Hz、直流機は 24 V、負荷率は 50% の例。青い矢印は磁界、黒い線は回転子の目印です。</p>');
 const facts=i=>{let x=comp.pair[i],S=stateOf(x,0,false,x.id==='dc'?24:50,50);
 $('facts'+i).innerHTML='<h2>'+fmt(S.rpm)+' rpm</h2><h3>回転子</h3><p>'+x.rot+'</p><h3>回るしくみ</h3><p>'+x.action+'</p><button class="outline" data-route="'+x.id+'">この機種を開く</button>'};
 for(let i=0;i<2;i++){facts(i);$('choice'+i).onchange=e=>{comp.pair[i]=motors.find(x=>x.id===e.target.value);comp.time=0;facts(i);drawPair()}}
 button('compplay','pause','一時停止',17,true);$('compplay').onclick=()=>{comp.run=!comp.run;button('compplay',comp.run?'pause':'play',comp.run?'一時停止':'再生',17,true)};
 $('compreset').onclick=()=>{comp.time=0;drawPair()};drawPair()
}
function drawPair(){comp.pair.forEach((x,i)=>{let surf=surface($('compare'+i));if(surf)front(surf.c,surf.w,surf.h,x,stateOf(x,comp.time,false,x.id==='dc'?24:50,50),true)})}
function guide(){popup('操作ガイド','<h3>機種を選ぶ</h3><p>パソコンは左の一覧、スマホは上の機種名をタップして切り替えます。「比較する」で 2 機種を同時に動かせます。</p><h3>電流から回転まで</h3><p>図の下で「電流」「磁界」「回す力」を選ぶと、図の目印と解説が一緒に変わります。「入る」は電源からモーターへ、「戻る」はその逆です。棒の長さは各相の電流の大きさの目安です。U・V・W は各相の巻線の一部を示します。直流機では「転流で止める」を押すと断面図で電流の反転を観察できます。コマ送りでその先へ進みます。</p><h3>部品と磁界を追う</h3><p>立体図は手前の外装と固定子の一部を切り欠いた図です。部品名を押すと役割が分かります。分解図では回転子を軸方向に引き出します。断面図では青い矢印が磁界の位置、黒い線が回転子の目印です。⊙ は手前、⊗ は奥へ流れる電流です。ブラシ付き直流電動機の「電流をたどる」で、電源の２本の線がどこに入るかを見られます。「モーター」では通電の有無を切り替え、端子、巻線、回す力を順に確認できます。「3コイル」では銅片 A・B・C と配線を確かめ、コイル②の転流を追えます。「転流を拡大」では、黄色い輪で同じ導体を追い、銅片の接触と電流の変化を確かめられます。</p><h3>始動と転流を見る</h3><p>「始動を見る」で停止から 12 秒の例を再生。コマ送りは再生を止めて少し進めます。下のバーは再生位置です。通常の回転は実速度の 1/100 を 1× としたスロー表示です。</p><h3>主機と駆動回路</h3><p>駆動回路では解説の見出しを押すと、その場面で一時停止します。色付きの線は通電経路の例、灰色の太線は機械軸です。</p><h3>モデルの前提</h3><p>構造や磁束、電流、トルク特性を簡略化しています。回転速度の数値は説明用の条件に基づく例です。端末内の読み上げ機能が使える場合はスピーカーのボタンで解説を聞けます。</p>',true)}
function toggle(){if((mode||start)&&clock>=seconds()){if(start){const a=liveState();start=false;clock=0;rotorShift=a.theta;fieldShift=a.field}else clock=0}playing=!playing;controls();draw()}
function moveFrame(){
 playing=false;
 if(mode===1&&['six','pulse'].includes(d.id))clock=mod(clock+.625,15);
 else if(isDC()&&!start&&view===1){
   const angle=liveState().theta;
   const until=mod(-angle,15);
   clock+=(until<.01?15:until)/liveState().rpm/slow;
 }
 else if(!mode&&!start&&['bldc','srm'].includes(m.id))clock+=30/(stateOf(m,clock).rpm*slow);
 else if(mode||start)clock=clock>=seconds()?0:Math.min(seconds(),clock+(mode?.25:.15));
 else clock+=.1;
 controls();draw()
}
electricalLesson.bind();
button('help','help','使い方',19,true);
$('help').onclick=guide;$('brand').onclick=()=>route('im');$('compare').onclick=()=>mode?route(d.m):compare();
$('titlebutton').onclick=()=>popup(mode?'駆動回路を選ぶ':'モーターを選ぶ',menuHTML(),true);
$('tabs').onclick=e=>{let b=e.target.closest('button');if(b)route([m.id,d.id,'history'][+b.dataset.val])};
$('views').onclick=e=>{let b=e.target.closest('button');if(!b)return;part=-1;stopVoice();view=+b.dataset.val;toolsUI();lesson();draw()};
$('labels').onclick=()=>{showTags=!showTags;part=-1;stopVoice();toolsUI();lesson();draw()};
$('expand').onclick=()=>full(!expanded);$('play').onclick=toggle;$('step').onclick=moveFrame;
$('speed').onclick=e=>{let b=e.target.closest('button');if(b){speed=+b.dataset.val;controls()}};
$('start').onclick=()=>{stopVoice();part=-1;chapter=0;playing=true;start=!mode;clock=0;rotorShift=fieldShift=0;buildTags();controls();lesson();draw()};
$('seek').oninput=()=>{playing=false;let p=+($('seek').value)/1000;clock=(mode||start?0:Math.max(0,Math.floor((clock-1e-7)/4))*4)+p*seconds();controls();draw()};
$('box').onclose=()=>{if($('box').open)return;comp=null;dcMovie=null;flowLesson=null;$('box').classList.remove('contactBox','currentBox');if(['#dc-flow','#dc-connect','#dc-3coil'].includes(location.hash))history.replaceState({},'','#dc');draw()};
$('art').addEventListener('click',handleDCTouch);
$('box').onclick=e=>{if(e.target===$('box'))$('box').close()};
function showPart(i){
 stopVoice();part=part===i?-1:i;
 if(part>=0&&(expanded||innerWidth<810)){
   const info=part===2&&view===1&&m.id!=='dc'?axle:partsForView()[part];
   const more=isDC()?'<div class="dcLinks"><button class="outline active" data-study="connect">'+icon('drive',17)+'電流をたどる</button><button class="outline active" data-study="dc">'+icon('zoom',17)+'転流を拡大</button></div>':'';
   popup(info[0],'<p>'+info[1]+'</p>'+more,true);part=-1
 }
 buildTags();lesson();draw()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const a=b.dataset;
 if(a.route){route(a.route);return}
 if(a.study==='connect'){openCurrent(3);return}
 if(a.study==='path'){openCurrent();return}
 if(a.study==='three'){openThreeCoils();return}
 if(a.study==='dc'){openDCMovie();return}
 if(a.part!==undefined){showPart(+a.part);return}
 if(a.chapter!==undefined){
 stopVoice();chapter=+a.chapter;
 if(mode||start){clock=seconds()*(chapter+.26)/3;playing=false;controls()}
 lesson();draw()
 }
});
window.addEventListener('keydown',e=>{if($('box').open||mode===2)return;if(e.key==='Escape'&&expanded)full(false);if(['BUTTON','INPUT','SELECT'].includes(e.target.tagName))return;if(e.code==='Space'){e.preventDefault();toggle()}if(e.key==='ArrowRight')moveFrame()});
window.addEventListener('popstate',()=>route(location.hash.slice(1)||'im',true));
window.addEventListener('resize',()=>{$('titlebutton').disabled=innerWidth>1030;if(comp)drawPair();if(dcMovie)paintMovie();if(flowLesson)paintFlow();draw()});
new ResizeObserver(()=>draw()).observe($('stage'));
route(location.hash.slice(1)||'im',true);
let last=0;
function tick(now){
 requestAnimationFrame(tick);if(now-last<30)return;
 let dt=Math.min(.12,(now-last)/1000);last=now;
 if(document.hidden)return;
 if($('box').open){if(flowLesson)flowTick(dt);if(dcMovie)movieTick(dt);if(comp&&comp.run){comp.time+=dt;drawPair()}return}
 if(!playing||mode===2)return;
 clock+=dt*speed;
 if((mode||start)&&clock>=seconds()){clock=seconds();playing=false;controls()}
 draw()
}
requestAnimationFrame(tick);

