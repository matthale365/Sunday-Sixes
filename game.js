/* Sunday Sixes. The simulation only talks to the screen through G (state, prompts, tips, sounds) and act(),
   so the same code serves one player, a shared phone, or a linked phone that just mirrors G. World units are yards: x 0..32 across, y 0..100 between goal lines (end zones reach -10 and 110).
   Team 0 always attacks +y, team 1 attacks -y. toS()/toW() are the only screen mapping, so a landscape
   version only has to change those two and the camera. */
{
const $=s=>document.querySelector(s),R=Math.random,rnd=(a,b)=>a+R()*(b-a),cl=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,TAU=Math.PI*2;
const n2=v=>Math.round(v*100)/100,pickOf=a=>a[R()*a.length|0],shuffle=a=>{a=[...a];for(let i=a.length;i>1;){const j=R()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- Teams ---------- */
const TEAMS=`ARI|Arizona|Cardigans|#a3203f|#f2c230|#1c1c20
ATL|Atlanta|Flappers|#1d1d21|#c8202f|#c8202f
BAL|Baltimore|Crows|#3a2378|#d0a83a|#17151d
BUF|Buffalo|Dollars|#1d4fa8|#d8283a|#d8283a
CAR|Carolina|Kittens|#2394d2|#17191c|#17191c
CHI|Chicago|Teddies|#14284a|#e0662a|#e0662a
CIN|Cincinnati|Tabbies|#ee6a22|#1a1a1a|#1a1a1a
CLE|Cleveland|Orange|#5a3420|#f26a21|#f26a21
DAL|Dallas|Cowgirls|#1b3f86|#b9c4cf|#8fa3b8
DEN|Denver|Ponies|#f0641e|#17305c|#17305c
DET|Detroit|Kitties|#2a86c8|#b8c0c6|#4b545b
GB|Green Bay|Snackers|#1f4a34|#f5bd2a|#f5bd2a
HOU|Houston|Texters|#13294b|#c22339|#c22339
IND|Indy|Foals|#1c4f9c|#f4f6f8|#101a2c
JAX|Jacksonville|Housecats|#127a86|#d3a23c|#16181a
KC|Kansas City|Chefs|#d6242f|#f7bb33|#f7bb33
LV|Vegas|Traders|#1b1c1e|#aeb6bb|#7c868c
LAC|L.A.|Phone Chargers|#2f8fd6|#ffc93a|#152a57
LAR|L.A.|Lambs|#2347a6|#f7cd2e|#f7cd2e
MIA|Miami|Porpoises|#12979c|#f5803a|#f5803a
MIN|Minnesota|Bikings|#57309a|#f7c43a|#f7c43a
NE|New England|Parrots|#1a2f58|#cb2438|#cb2438
NO|New Orleans|Halos|#1a1a1a|#cdb27a|#cdb27a
NYS|New York|Shorties|#2147a0|#cf2436|#cf2436
NYJ|New York|Jetskis|#1c6a4a|#f2f5f3|#15181a
PHI|Philly|Beagles|#0f5a5c|#b7bfc4|#17191b
PIT|Pittsburgh|Stealers|#1b1b1b|#f8bf2c|#f8bf2c
SF|San Fran|29ers|#b8202a|#c9a566|#1c1a1a
SEA|Seattle|Seagulls|#16315a|#7cc83e|#7cc83e
TB|Tampa Bay|Buckets|#c4242c|#4a423c|#f08a3c
TEN|Tennessee|Tightens|#4a93d6|#16294a|#16294a
WAS|Washington|Commuters|#6e1f2c|#f5b52e|#f5b52e`.split('\n').map((l,i)=>{const[ab,city,nick,c1,c2,c3]=l.split('|');return{i,ab,city,nick,c1,c2,c3,name:city+' '+nick}});
const lum=h=>{const n=parseInt(h.slice(1),16);return(.3*(n>>16)+.59*(n>>8&255)+.11*(n&255))/255};
const cdist=(a,b)=>{const p=parseInt(a.slice(1),16),q=parseInt(b.slice(1),16);return hyp((p>>16)-(q>>16),(p>>8&255)-(q>>8&255),(p&255)-(q&255))};
const inkOn=c=>lum(c)>.55?'#10241a':'#fff';
/* pat: 0 shoulder caps, 1 double hoops, 2 centre panel, 3 solid with collar */
const kits=t=>[
 {n:'Home',body:t.c1,trim:t.c2,hel:t.i%2?t.c1:t.c2,str:t.i%2?t.c2:t.c1,pants:t.i%3?'#eef0ee':t.c2,pat:t.i%4},
 {n:'Away',body:'#f7f8f6',trim:t.c1,hel:t.i%2?t.c1:t.c2,str:t.i%2?t.c2:t.c1,pants:t.c1,pat:(t.i+1)%4},
 {n:lum(t.c3)<.16?'Blackout':t.i%2?'Throwback':'Color rush',body:t.c3,trim:cdist(t.c3,t.c1)<60?t.c2:t.c1,hel:cdist(t.c3,t.c1)<60?t.c2:t.c1,str:'#fff',pants:t.c3,pat:(t.i+2)%4}];

/* ---------- Saved options ---------- */
const O={qlen:2,diff:1,sound:1,coast:1,routes:1,side:0,pen:1,turf:0,ball:0,trail:1,num:12,team:27,kit:0,seen:0,picked:0};
try{const v=JSON.parse(localStorage.getItem('sixes')||'{}');if(v.seen&&v.picked==null)v.picked=1;Object.assign(O,v)}catch(e){}
const save=()=>{try{localStorage.setItem('sixes',JSON.stringify(O))}catch(e){}};
const TURF=[['Grass','#33944a','#2c8641'],['Night','#1f6b49','#1a5f40'],['Snow','#dfe9ec','#d2dfe3'],['Mud','#7d7a45','#72703f']],BALL=[['Leather','#8a4522'],['White','#f4f1ea'],['Pink','#f0529c']];

/* ---------- Playbooks. Offsets are [sideways, downfield] from each player's start ---------- */
const FORM=[['OL',-1.5,-.9],['OL',1.5,-.9],['WR',-12,-.7],['WR',12,-.7],['FB',3,-6.2],['QB',0,-5.6]];
const PASS=[
 {n:'Slants',a:[[0,3],[8,11],[12,15]],b:[[0,3],[-8,11],[-12,15]],f:[[4,4],[7,9]]},
 {n:'Go long',a:[[0,40]],b:[[0,40]],f:[[-3,9],[-6,13]]},
 {n:'Curls',a:[[0,12],[2,9.5]],b:[[0,12],[-2,9.5]],f:[[7,7.5]]},
 {n:'Crossers',a:[[0,5],[20,9]],b:[[0,10],[-20,14]],f:[[-2,8],[-2,11]]},
 {n:'Post corner',a:[[0,11],[8,28]],b:[[-3,9],[2,22]],f:[[6,7]]},
 {n:'Outs',a:[[3,1],[3,9],[-3,9.5]],b:[[-3,1],[-3,9],[3,9.5]],f:[[-3,11],[-3,20]]},
 {n:'Wheel',a:[[0,6],[10,8]],b:[[-3,4],[-12,20]],f:[[8,5],[9,14],[9,36]]},
 {n:'Back screen',a:[[0,30]],b:[[0,9],[-6,12]],f:[[6,1.2],[8,2]]},
 {n:'Stop and go',a:[[0,8],[.4,6.5],[0,34]],b:[[0,6],[-9,7]],f:[[-6,8]]}];
const RUNS=[
 {n:'Up the gut',run:1,f:[[-2.6,3],[-3,8],[-3,28]]},
 {n:'Sweep right',run:1,f:[[5,1],[8,7],[8,28]]},
 {n:'Sweep left',run:1,f:[[-8,1.5],[-12,7],[-12,28]]},
 {n:'Off tackle',run:1,f:[[1,3],[1.6,8],[4,28]]},
 {n:'Counter',run:1,f:[[2,1],[-5,6],[-7,28]]}];
const DFORM=[['DL',-1.7,1.3],['DL',1.7,1.3],['LB',0,5.2],['CB',-12,5.5],['CB',12,5.5],['S',0,14]];
const z=(u,v)=>['z',u,v],r='r';
const DEFS=[
 {n:'Man lock',d:'Cover everyone',j:[r,r,'m4','m2','m3',z(0,16)]},
 {n:'Short zone',d:'Stops quick throws',j:[r,r,z(0,7),z(-9,7),z(9,7),z(0,17)]},
 {n:'Deep shell',d:'Stops the bomb',j:[r,r,z(0,9),z(-9,17),z(9,17),z(0,22)]},
 {n:'Backer blitz',d:'Fast pressure',j:[r,r,r,'m2','m3',z(0,11)]},
 {n:'Safety blitz',d:'All-out risk',j:[r,r,'m4','m2','m3',r]},
 {n:'Run stuff',d:'Packs the middle',j:[r,r,z(0,2),z(-7,4),z(7,4),z(0,8)]},
 {n:'QB spy',d:'Contains scrambles',j:[r,r,'s','m2','m3',z(0,15)]}];
const SPD={OL:5.4,DL:6,LB:7,CB:8.1,S:8.2,WR:8,FB:7.7,QB:6.9},SK=['#f0c7a0','#c98d5f','#8d5a37','#5d3822'];

/* ---------- Canvas, camera ---------- */
const cv=$('#stage'),cx=cv.getContext('2d');let W=390,H=800,S=11,D=1,field=null;
const cam={y:50,an:.6,f:1,x:0,z:1};
const toS=(x,y)=>cam.f>0?[(x+1)*S,H*cam.an-(y-cam.y)*S]:[(FW+1-x)*S,H*cam.an+(y-cam.y)*S];
const toW=(a,b)=>cam.f>0?[a/S-1,cam.y-(b-H*cam.an)/S]:[FW+1-a/S,cam.y+(b-H*cam.an)/S];
const FW=32;
function size(){const b=$('#app').getBoundingClientRect();if(!b.width)return;W=b.width;H=b.height;D=Math.min(2,devicePixelRatio||1);cv.width=W*D;cv.height=H*D;S=W/(FW+2);paintField()}
function paintField(){
 const k=S*D,c=field=document.createElement('canvas');c.width=(FW+2)*k;c.height=140*k;const g=c.getContext('2d');g.scale(k,k);g.translate(1,120);
 const t=TURF[O.turf],line=O.turf==2?'#2d6fa8':'#fff';
 g.fillStyle=t[2];g.fillRect(-1,-120,FW+2,140);
 for(let i=0;i<24;i++){g.fillStyle=i%2?t[1]:t[2];g.fillRect(-1,-110+i*5,FW+2,5)}
 for(let i=0;i<2600;i++){g.fillStyle=i%2?'rgba(255,255,255,.045)':'rgba(0,0,0,.06)';g.fillRect(rnd(-1,FW+1),rnd(-112,12),.12,.5)}
 const ez=(top,tm)=>{const a=tm?TEAMS[tm.t]:null,col=a?a.c1:'#d93a22';g.fillStyle=col;g.fillRect(0,top,FW,10);g.save();g.beginPath();g.rect(0,top,FW,10);g.clip();g.fillStyle='rgba(255,255,255,.07)';for(let i=-10;i<FW;i+=4){g.beginPath();g.moveTo(i,top+10);g.lineTo(i+2,top+10);g.lineTo(i+12,top);g.lineTo(i+10,top);g.fill()}
  g.translate(FW/2,top+5);g.fillStyle=lum(col)>.6?'#10241a':'#fff';g.font='10px "Alfa Slab One",serif';const s=a?a.nick:'Sixes',w=g.measureText(s).width;const q=Math.min(.55,(FW-3)/w);g.scale(q,q);g.textAlign='center';g.textBaseline='middle';g.fillText(s,0,.6);g.restore()};
 ez(-110,G&&G.tm?G.tm[1]:null);ez(0,G&&G.tm?G.tm[0]:null);
 g.fillStyle=line;g.fillRect(-1,-111,1,122);g.fillRect(FW,-111,1,122);g.fillRect(-1,-111,FW+2,1);g.fillRect(-1,10,FW+2,1);
 for(let y=0;y<=100;y+=5)g.fillRect(0,-y-.11,FW,y%100?.2:.42);
 for(let y=1;y<100;y++)if(y%5)for(const x of[.3,10.5,20.7,30.9])g.fillRect(x,-y-.06,.8,.12);
 g.font='3.6px "Alfa Slab One",serif';g.textAlign='center';g.textBaseline='middle';g.globalAlpha=.85;
 for(let y=10;y<100;y+=10)for(const s of[0,1]){g.save();g.translate(s?FW-4:4,-y);g.rotate(s?-Math.PI/2:Math.PI/2);g.fillText(String(y>50?100-y:y).split('').join(' '),0,.15);g.restore()}
 g.globalAlpha=1;
 /* stands behind each end */
 for(const[a,b]of[[-120,9],[11,9]]){g.fillStyle='#173c2a';g.fillRect(-1,a,FW+2,b);for(let y=0;y<b;y+=1.15)for(let x=-.5;x<FW+1;x+=1.05){g.fillStyle=pickOf(['#e9e4da','#d93a22','#f1c33d','#3a6fb8','#8a4d8f','#222','#fff']);g.beginPath();g.arc(x+rnd(-.2,.2),a+y+.6,.38,0,TAU);g.fill();g.fillStyle=pickOf(SK);g.beginPath();g.arc(x,a+y+.35,.2,0,TAU);g.fill()}}
 /* goalposts */
 for(const y of[-110.6,10.6]){g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=.5;g.beginPath();g.moveTo(11.6,y+.6);g.lineTo(21.6,y+.6);g.stroke();g.strokeStyle='#ffd23c';g.lineWidth=.45;g.beginPath();g.moveTo(11,y);g.lineTo(21,y);g.stroke();for(const x of[11,21]){g.fillStyle='#ffe88a';g.beginPath();g.arc(x,y,.5,0,TAU);g.fill()}}
}
/* Player seen from above, facing up at angle 0. o:{ph,num,skin,ball,down,dive} */
function sprite(g,x,y,a,s,k,o={}){
 const up=o.lift||0;g.save();g.translate(x,y);
 g.fillStyle='rgba(0,0,0,.26)';g.beginPath();g.ellipse(s*(.22+up*.9),s*(.3+up*1.1),s*1.15,s*.85,0,0,TAU);g.fill();
 g.translate(0,-s*up*.45);s*=1+up*.24;g.rotate(a);g.scale(s,s);const sw=o.down?0:Math.sin(o.ph||0),ln=.09,ol='rgba(12,20,16,.75)';g.lineWidth=ln;g.strokeStyle=ol;g.lineCap='round';
 const lay=o.down||o.dive;
 for(const d of[-1,1]){const f=lay?.95:-sw*d*.62+.1;g.fillStyle=k.pants;g.beginPath();g.ellipse(d*.36,f,.27,lay?.7:.5,0,0,TAU);g.fill();g.stroke();g.fillStyle='#1b1b1b';g.beginPath();g.ellipse(d*.36,f+(lay?.62:-.36*(1-Math.abs(f)*.2)),.2,.24,0,0,TAU);g.fill()}
 for(const d of[-1,1]){const tuck=o.ball&&d>0,f=lay?-1.25:tuck?-.35:sw*d*.6-.3,ex=lay?.55:tuck?.62:.98;g.strokeStyle=ol;g.lineWidth=.45;g.beginPath();g.moveTo(d*.95,.02);g.lineTo(d*ex,f);g.stroke();g.strokeStyle=o.skin||SK[1];g.lineWidth=.3;g.beginPath();g.moveTo(d*.95,.02);g.lineTo(d*ex,f);g.stroke();g.fillStyle=k.trim;g.beginPath();g.arc(d*ex,f,.17,0,TAU);g.fill()}
 g.lineWidth=ln;g.strokeStyle=ol;
 const body=()=>{g.beginPath();g.moveTo(-.75,-.5);g.quadraticCurveTo(0,-.62,.75,-.5);g.quadraticCurveTo(1.28,-.38,1.2,.12);g.quadraticCurveTo(1.05,.5,.62,.5);g.quadraticCurveTo(0,.72,-.62,.5);g.quadraticCurveTo(-1.05,.5,-1.2,.12);g.quadraticCurveTo(-1.28,-.38,-.75,-.5);g.closePath()};
 body();g.fillStyle=k.body;g.fill();g.save();body();g.clip();g.fillStyle=k.trim;
 if(k.pat==0){g.fillRect(-1.4,-1,.52,2);g.fillRect(.88,-1,.52,2)}else if(k.pat==1)for(const d of[-1,1]){g.fillRect(d*.92-.07,-1,.14,2);g.fillRect(d*.68-.05,-1,.1,2)}else if(k.pat==2)g.fillRect(-.42,-1,.84,2);else{g.beginPath();g.arc(0,-.1,.68,0,TAU);g.fill()}
 g.fillStyle='rgba(0,0,0,.16)';g.fillRect(-1.4,.28,2.8,.6);g.restore();body();g.stroke();
 
 if(o.ball){g.save();g.translate(.62,-.42);g.rotate(.35);ball(g,0,0,.36,0);g.restore()}
 const hy=lay?-.72:-.2;g.strokeStyle='#e8ebe8';g.lineWidth=.13;g.beginPath();g.arc(0,hy-.1,.56,-2.45,-.7);g.stroke();
 g.strokeStyle=ol;g.lineWidth=ln;g.fillStyle=k.hel;g.beginPath();g.ellipse(0,hy,.5,.57,0,0,TAU);g.fill();g.stroke();
 g.fillStyle=k.str;g.fillRect(-.085,hy-.53,.17,1.06);
 if(s>19&&o.num!=null){g.font='10px "Alfa Slab One",serif';g.textAlign='center';g.save();g.scale(.044,.044);g.lineWidth=2.6;g.lineJoin='round';g.strokeStyle='#10241a';g.strokeText(o.num,0,15.5);g.fillStyle='#fff';g.fillText(o.num,0,15.5);g.restore()}
 g.rotate(-a);g.fillStyle='rgba(255,255,255,.42)';const hx=Math.sin(a)*-hy,hz=-Math.cos(a)*-hy;g.beginPath();g.ellipse(hx-.18,hz-.2,.17,.11,-.7,0,TAU);g.fill();
 g.restore()}
function ball(g,x,y,s,a){g.save();g.translate(x,y);g.rotate(a);g.fillStyle=BALL[O.ball][1];g.strokeStyle='rgba(20,10,5,.8)';g.lineWidth=s*.2;g.beginPath();g.moveTo(0,-s*1.35);g.quadraticCurveTo(s*1.25,0,0,s*1.35);g.quadraticCurveTo(-s*1.25,0,0,-s*1.35);g.closePath();g.fill();g.stroke();g.strokeStyle=O.ball==1?'#a33':'#fff';g.lineWidth=s*.16;g.beginPath();g.moveTo(0,-s*.5);g.lineTo(0,s*.5);for(const q of[-.3,0,.3]){g.moveTo(-s*.25,q*s);g.lineTo(s*.25,q*s)}g.stroke();g.restore()}

/* ---------- Sound ---------- */
let AC;const wake=()=>{if(O.sound&&!AC)try{AC=new(window.AudioContext||webkitAudioContext)}catch(e){}if(AC&&AC.state=='suspended')AC.resume().catch(()=>{})};
function tone(f,d,type='square',v=.05,to=f,at=0){if(!O.sound||!AC||AUTO)return;const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d)}
function hiss(d,v,f){if(!O.sound||!AC||AUTO)return;const n=AC.sampleRate*d|0,b=AC.createBuffer(1,n,AC.sampleRate),q=b.getChannelData(0);for(let i=0;i<n;i++)q[i]=(R()*2-1)*Math.sin(Math.PI*Math.min(1,i/n*1.02));const s=AC.createBufferSource(),l=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;l.type='bandpass';l.frequency.value=f;l.Q.value=.6;g.gain.value=v;s.connect(l).connect(g).connect(AC.destination);s.start()}
const sfx={whistle(){for(let i=0;i<7;i++)tone(2300+(i%2)*170,.05,'square',.025,2300,i*.045)},hit(){tone(130,.14,'triangle',.3,45);hiss(.1,.4,500)},kick(){tone(210,.13,'triangle',.35,60)},pass(){hiss(.2,.22,1700)},grab(){tone(420,.06,'triangle',.2,300)},dive(){tone(260,.12,'triangle',.12,120)},jump(){tone(240,.2,'triangle',.16,520)},push(){tone(150,.06,'triangle',.22,90);hiss(.05,.2,400)},cheer(){hiss(1.8,.45,950)},click(){tone(600,.03,'square',.03)}};

/* ---------- Game state ---------- */
let G=null,P=[],B={m:'none',x:16,y:50,h:0},AUTO=false,paused=false,parts=[];
const dir=t=>t?-1:1,own=(t,y)=>t?100-y:y,yl=own,human=t=>!AUTO&&(G.mode==3||(G.mode==2?t==G.holder:t==0));
let ME=0;const mineT=()=>G.mode==3?ME:G.mode==2?G.holder:0,mine=t=>!AUTO&&t==mineT(),guest=()=>G&&G.mode==3&&ME==1;
const PLAYS=[...PASS,...RUNS,...DEFS];
const rel=(t,u,v)=>[cl(G.bx+u*dir(t),1.4,FW-1.4),G.los+v*dir(t)];
const d2=(a,b)=>hyp(a.x-b.x,a.y-b.y),live=()=>G.st=='live',T=t=>TEAMS[G.tm[t].t];
function newGame(mode,a,b){
 G={mode,tm:[a,b],kit:[kits(TEAMS[a.t])[a.k],kits(TEAMS[b.t])[b.k]],score:[0,0],q:1,clock:O.qlen*60,st:'coin',t:0,off:0,los:50,bx:16,down:1,fd:60,holder:0,pc:25,run:false,tired:[{},{}],stats:[0,1].map(()=>({pass:0,rush:0,sack:0,pick:0,first:0})),q8:[],pend:[null,null],tp:[[0,''],[0,'']],ban:[0,'','',0],fx:[],pz:0,rk:0,gid:R()*1e9|0,toss:null};clearCtrl();shut();if(seen.fin)closeDlg();for(const k in seen)delete seen[k];
 P=[];B={m:'none',x:16,y:50,h:0};cam.y=50;cam.f=mode==2?-1:1;paintField();
 for(let i=0;i<3;i++)for(const t of[0,1]){const p=mk(t,'WR',12+i*4,50-dir(t)*3,i);p.hx=p.x;p.hy=p.y}
}
function mk(t,role,x,y,slot){const st=G.tired?cl((G.tired[t][role+slot]??1),.3,1):1;return{t,role,slot,x,y,vx:0,vy:0,a:t?Math.PI:0,sp:SPD[role]||7.5,stam:st,num:role=='QB'&&t==0?O.num:(role=='QB'?7:role=='WR'?80+slot*3+t:role=='FB'?33+t:role=='OL'?64+slot*7:role=='DL'?91+slot*4:role=='LB'?52+t:role=='S'?31:21+slot),skin:SK[(slot*7+t*3+role.length*5)%4],ph:R()*6,stun:0,down:0,dive:0,eng:null,imm:0,wi:0,rt:rnd(.12,.42),tx:x,ty:y}}
const after=(t,fn)=>G.q8.push([t,fn]);
let uidN=0;function banner(a,b='',t=1.8){G.ban=[++uidN,a,b,t]}
/* questions for a player: play cards, kick meter, either-or. The answer comes back through act() */
function prompt(t,q,cb){G.pend[t]={...q,id:++uidN,cb}}
function fx(n,x,y,t){if(AUTO)return;G.fx.push([++uidN,n,x,y,t]);if(G.fx.length>6)G.fx.shift()}
const ord=n=>['','1st','2nd','3rd','4th'][n];
const spot=y=>y==50?'the 50':(y<50?T(0).ab:T(1).ab)+' '+Math.round(y<50?y:100-y);

/* pass the phone in shared-phone games */
function holderFor(t,fn){if(G.mode==2&&!AUTO&&G.holder!=t){G.st='wait';dialog(`<h2>Pass the phone</h2><p>${T(t).name}, you're up. Hand it over, then tap Ready.</p><button class="go" id="dOk">Ready</button>`);$('#dOk').onclick=()=>{closeDlg();G.holder=t;cam.f=dir(t);fn()}}else fn()}

/* ---------- Drives and rules ---------- */
function series(t,y){y=t?cl(y,1,99.5):cl(y,.5,99);holderFor(t,()=>{G.off=t;G.los=y;G.down=1;G.fd=t?Math.max(0,y-10):Math.min(100,y+10);G.pat=false;toSelect()})}
function lineup(){
 const o=G.off,d=1-o;P=[];
 FORM.forEach(([r,u,v],i)=>{const[x]=rel(o,u,v),L=x<FW/2;const p=mk(o,r,L?-2-i*.6:FW+2+i*.6,G.los-dir(o)*(6+i),i);[p.hx,p.hy]=[G.bx+[-3,3,-2,2,0,0][i],G.los-dir(o)*(8+[0,0,2.5,2.5,3.6,-.8][i])];P.push(p)});
 DFORM.forEach(([r,u,v],i)=>{const p=mk(d,r,i%2?-2-i*.5:FW+2+i*.5,G.los+dir(o)*(7+i),i);[p.hx,p.hy]=rel(o,u*.6,v+3);P.push(p)});G.rk++;
 B={m:'none',x:G.bx,y:G.los,h:0}}
const offP=()=>P.filter(p=>p.t==G.off),defP=()=>P.filter(p=>p.t!=G.off);
function toSelect(){
 G.st='select';G.t=0;G.pc=10;G.kick=null;G.play=G.dp=null;G.flag=null;G.run=false;G.pend=[null,null];clearCtrl();lineup();const o=G.off,d=1-o;
 if(human(o)){const y=yl(o,G.los),opts=shuffle([pickOf(RUNS),...shuffle(PASS).slice(0,2)]),x=!G.pat&&(G.down==4||(G.clock<20&&G.q%2==0))?[...(G.down==4?['punt']:[]),...(y>=48?['fg']:[])]:[];
  prompt(o,{k:'sheet',n:G.pat?'Go for two':'Pick a play',o:opts.map(p=>PLAYS.indexOf(p)),x,yd:Math.round(117-y)},v=>{if(v=='punt')return punt();if(v=='fg')return tryFG(false);G.play=opts[v];G.tPick=G.t;if(!G.dp)tip(o,'Waiting for the defense');set()})}
 else{const p=botPlay(),b=!G.pat&&G.down==4&&bot4th();if(b)return after(1.6,()=>b=='fg'?tryFG(false):punt());G.play=p}
 if(human(d)){const opts=shuffle(DEFS).slice(0,3);prompt(d,{k:'sheet',n:'Pick a defense',o:opts.map(p=>PLAYS.indexOf(p)),x:[]},v=>{G.dp=opts[v];set()})}
 else G.dp=pickOf(DEFS);
 if(!human(o)&&!human(d))after(AUTO?.1:1.2,toPre)
}
const set=()=>{if(G.play&&G.dp)toPre()};
function botPlay(){const toGo=Math.abs(G.fd-G.los);return R()<(toGo<=3?.6:toGo>=9?.25:.4)?pickOf(RUNS):pickOf(PASS)}
function bot4th(){const y=yl(G.off,G.los),toGo=Math.abs(G.fd-G.los),late=G.q>=4&&G.clock<45&&G.score[G.off]<G.score[1-G.off];if(y>=63&&!(late&&G.score[1-G.off]-G.score[G.off]>3))return'fg';if(late||(toGo<=2&&y>50))return null;return'punt'}
function toPre(){
 if(G.st!='select')return;G.pend=[null,null];G.st='pre';G.t=0;G.rk++;const o=G.off;
 offP().forEach((p,i)=>{const f=FORM[i];[p.hx,p.hy]=rel(o,f[1],f[2]);const k='..abf.'[i],rt=G.play[k];p.path=rt?rt.map(q=>rel(o,f[1]+q[0],f[2]+q[1])):null;p.wi=0});
 defP().forEach((p,i)=>{const f=DFORM[i];p.job=G.dp.j[i];[p.hx,p.hy]=rel(o,f[1],f[2]);if(p.job[0]=='z'&&Math.abs(p.job[1])<8&&i>2)[p.hx,p.hy]=rel(o,p.job[1],Math.min(p.job[2],14))});
 B={m:'spot',x:G.bx,y:G.los,h:0};
 clearCtrl();if(human(o)){setCtrl(o,offP()[5]);tip(o,G.play.run?'Snap, then tap the glowing back to hand off':'Snap, then tap ahead of a receiver to throw')}
 if(human(1-o)){setCtrl(1-o,defP()[2]);tip(1-o,'Tap a teammate to switch to him')}
 G.botSnap=Math.min(rnd(1.9,3.2),Math.max(1.9,G.pc-.3))}
const ready=()=>G.st=='pre'&&(G.t>2.2||P.every(p=>hyp(p.x-p.hx,p.y-p.hy)<.4));
function snap(){
 if(!ready())return;G.flag=null;
 if(O.pen){const a=R()<.03,b=R()<.03;
  if(a){if(R()<.5)return foul('False start',G.off,5);G.flag={n:'Holding',t:G.off,y:10}}
  else if(b){if(R()<.5)return foul('Offside',1-G.off,5);G.flag={n:'Pass interference',t:1-G.off,y:12}}}
 G.st='live';G.t=0;G.run=false;G.runT=0;G.thrown=false;G.crossed=false;G.tgt=null;G.qbv=0;G.clkRun=!G.pat;U.forEach(u=>{u.touched=false;u.head=null});
 P.forEach(p=>{p.vx=p.vy=0;p.tx=p.x;p.ty=p.y});const q=offP()[5];B={m:'air',k:'snap',x0:G.bx,y0:G.los,x1:q.x,y1:q.y,x:G.bx,y:G.los,t:0,T:.3,pk:.6,h:0,to:q};fx('click')}
/* penalties walked off before the snap */
function foul(n,t,y){G.st='dead';fx('whistle');banner('Flag: '+n,`${T(t).nick}, ${y} yards`,2.2);const o=G.off,s=t==o?-1:1;
 let nl=G.los+dir(o)*y*s;if(t==o&&yl(o,nl)<1)nl=G.los-dir(o)*yl(o,G.los)/2;if(t!=o&&yl(o,nl)>99)nl=G.los+dir(o)*(100-yl(o,G.los))/2;
 G.los=nl;if(!G.pat&&yl(o,G.los)>=yl(o,G.fd)){G.down=1;G.fd=own(o,Math.min(100,yl(o,G.los)+10))}
 G.next=toSelect;after(2.2,()=>leave())}
function leave(){G.st='leave';G.t=0;P.forEach((p,i)=>{p.hx=p.x<FW/2?-3:FW+3;p.hy=p.y;p.down=0;p.eng=null});after(.95,()=>advance(G.next))}
/* move on, unless the period has ended */
function advance(fn,force){
 if(!force&&G.q>4&&G.score[0]!=G.score[1])return final();
 if(!force&&G.clock<=0){G.q++;G.clkRun=false;
  if(G.q==3){G.clock=O.qlen*60;banner('Halftime','',2);G.st='wait';return after(2,()=>kickoff(G.first))}
  if(G.q>4){if(G.score[0]!=G.score[1]||G.q>5)return final();G.clock=O.qlen*60;banner('Overtime','Next score wins',2);G.st='wait';return after(2,()=>kickoff(R()<.5?0:1))}
  G.clock=O.qlen*60;banner(`Quarter ${G.q}`,'',1.6)}
 fn()}
function endPlay(kind,ct,y){
 if(!live())return;const o=G.off,car=B.by;G.st='dead';G.t=0;clearCtrl();P.forEach(p=>{G.tired[p.t][p.role+p.slot]=Math.min(1,p.stam+.5)});fx('whistle');
 G.clkRun=kind=='tackle'&&!G.kick;let a='',b='',next;const yy=yl(ct,y),f=G.flag;
 if(f&&!G.kick&&!G.pat){
  if(f.t==o&&ct==o&&kind!='inc'&&yl(o,y)>yl(o,G.los)){let nl=own(o,Math.max(1,yl(o,G.los)-Math.min(f.y,yl(o,G.los)/2)));G.los=nl;G.clkRun=false;banner('Flag: Holding',`${T(o).nick}, 10 yards. Repeat ${ord(G.down)} down`,2.4);G.next=toSelect;return after(2.3,leave)}
  if(f.t!=o&&!(kind=='td'&&ct==o)){const nl=Math.min(99,Math.max(yl(o,G.los)+f.y,ct==o&&kind!='inc'?yl(o,y):0));banner('Flag: '+f.n,`${T(f.t).nick}. Automatic first down`,2.4);G.clkRun=false;G.next=()=>series(o,own(o,nl));return after(2.3,leave)}}
 const st=G.stats[o];if(!G.kick&&ct==o&&kind!='inc'){const gn=(kind=='td'?100:yy)-yl(o,G.los);st[G.thrown?'pass':'rush']+=Math.round(gn);st[G.thrown?'cmp':'car']=(st[G.thrown?'cmp':'car']||0)+1}else if(kind=='inc')st.inc=(st.inc||0)+1
 if(G.pat){const ok=kind=='td'&&ct==o;if(ok)G.score[o]+=2;banner(ok?'Two points!':'No good','',1.8);next=()=>kickoff(o)}
 else if(kind=='td'){G.score[ct]+=6;a='Touchdown!';b=T(ct).name;fx('cheer');burst(car);next=()=>patTry(ct);G.force=true}
 else if(kind=='inc'){a=G.note||'Incomplete';G.note='';next=downNext(G.los)}
 else if(G.kick){if(yy<=0||kind=='touchback'){a='Touchback';next=()=>series(ct,own(ct,G.kick=='punt'?20:25))}else{a='Down at '+spot(y);next=()=>series(ct,y)}}
 else if(ct!=o){a='Intercepted!';b=T(ct).nick+' ball';next=()=>series(ct,yy<=0?own(ct,20):y)}
 else if(yy<=0){G.score[1-o]+=2;a='Safety';b=T(1-o).nick+' get 2';fx('cheer');next=()=>kickoff(o)}
 else{const gn=Math.round(yy-yl(o,G.los)),sk=!G.run&&!G.thrown&&gn<0;if(sk)G.stats[1-o].sack++;a=sk?'Sacked!':gn==0?'No gain':gn>0?`Gain of ${gn}`:`Loss of ${-gn}`;const was=G.down;next=downNext(y);if(yy>=yl(o,G.fd)){b='First down';st.first++}}
 if(next.tod){b='Turnover on downs'}
 if(!G.pat)banner(a,b,1.9);G.next=next;const force=G.force;G.force=false;
 after(1.55,()=>{G.st='leave';G.t=0;P.forEach(p=>{p.hx=p.x<FW/2?-3:FW+3;p.hy=p.y;p.down=0;p.eng=null});after(.95,()=>advance(next,force))})}
function downNext(y){const o=G.off,bx=cl(B.by?B.by.x:G.bx,11,21);
 if(yl(o,y)>=yl(o,G.fd))return()=>{G.bx=bx;series(o,y)};
 if(G.down>=4){const f=()=>series(1-o,y);f.tod=1;return f}
 return()=>{G.bx=y==G.los?G.bx:bx;G.down++;G.los=y;toSelect()}}
function patTry(t){G.off=t;G.pat=true;G.los=own(t,98);G.bx=16;G.fd=own(t,100);
 const go2=()=>{toSelect()},kick=()=>{G.los=own(t,85);tryFG(true)};
 if(human(t)){G.st='wait';P=[];G.rk++;prompt(t,{k:'ask',n:'Extra point or two?',o:['Kick for 1','Go for 2']},v=>v?go2():kick())}else if(G.q>=4&&G.score[1-t]-G.score[t]==2)go2();else kick()}
/* ---------- Kicks ---------- */
function kickForm(t){lineup();const o=G.off;offP().forEach((p,i)=>{const f=[[-1.4,-.7],[1.4,-.7],[-4,-.7],[4,-.7],[1.3,-6.6],[-1.5,-8.6]][i];[p.hx,p.hy]=rel(o,...f)});defP().forEach((p,i)=>{[p.hx,p.hy]=rel(o,(i-2.5)*2.4,1.6+(i>3?4:0))})}
function tryFG(pat){const o=G.off;G.pend=[null,null];G.fg=true;G.pat=pat;G.st='pre0';G.t=0;G.clkRun=false;clearCtrl();kickForm();B={m:'spot',x:G.bx,y:G.los-dir(o)*6.6,h:0};
 const dist=Math.round(100-yl(o,G.los)+17),w=cl(.36-(dist-20)*.0062,.05,.36);
 const go=err=>{fx('kick');const good=Math.abs(err)<=w;G.fgGood=good;G.st='fly';B={m:'air',k:'fg',x0:B.x,y0:B.y,x:B.x,y:B.y,x1:good?16+err/w*3.6:16+Math.sign(err)*rnd(6.5,9),y1:own(o,110.6),t:0,T:1.7,pk:9,h:0}};
 if(human(o))after(1.2,()=>prompt(o,{k:'meter',n:`${dist}-yard ${pat?'extra point':'field goal'}. Stop it in the green`,w,v:1.6+dist*.028},go));else after(1.7,()=>go(R()<cl(1.22-dist*.0088,.2,.97)?rnd(-.7,.7)*w:w+.1))}
function fgDone(){B={m:'none',x:B.x1,y:B.y1,h:0};const o=G.off,ok=G.fgGood;if(ok)G.score[o]+=G.pat?1:3;fx('whistle');if(ok)fx('cheer');banner(ok?'It is good!':'No good',ok?`${T(o).nick} +${G.pat?1:3}`:'',1.7);G.st='dead';const y=G.los,pat=G.pat;G.fg=false;if(!pat)G.clock=Math.max(0,G.clock-4);
 G.next=()=>{G.pat=false;if(pat||ok)kickoff(o);else series(1-o,own(1-o,Math.max(20,yl(1-o,y))))};after(1.7,leave)}
function kickoff(kt){holderFor(1-kt,()=>{G.pat=false;G.off=1-kt;G.kt=kt;G.kick='kickoff';G.los=own(kt,35);G.bx=16;G.down=0;setKick(1.1)})}
function punt(){const kt=G.off;G.pend=[null,null];G.st='wait';holderFor(1-kt,()=>{G.off=1-kt;G.kt=kt;G.kick='punt';setKick(1.2)})}
function setKick(wait){const kt=G.kt,rt=1-kt,dk=dir(kt),pn=G.kick=='punt';P=[];G.pend=[null,null];clearCtrl();G.st='pre0';G.t=0;G.clkRun=false;G.run=true;G.runT=0;G.thrown=false;G.flag=null;
 const ky=G.los-dk*(pn?10:5.5);
 for(let i=0;i<6;i++){const k=i==5,x=k?G.bx:3.5+i*6.25,p=mk(kt,k?'QB':['CB','LB','DL','LB','CB'][i],x,(k?ky-dk*2:G.los-dk*1),i);p.lane=k?0:x-16;p.hx=p.x;p.hy=p.y;p.a=kt?Math.PI:0;P.push(p)}
 const deep=pn?own(rt,cl(yl(rt,G.los)-41,5,70)):own(rt,6);
 for(let i=0;i<6;i++){const ret=i==0,x=ret?16:[0,9,23,5,16,27][i],y=ret?deep:deep+dir(rt)*(i<3?11:24),p=mk(rt,ret?'WR':['','FB','WR','LB','OL','LB'][i],x,y,i);p.ret=ret;p.hx=p.x;p.hy=p.y;p.a=rt?Math.PI:0;P.push(p)}
 B={m:'spot',x:G.bx,y:ky,h:0};G.rk++;
 const go=e=>{fx('kick');const q=1-Math.abs(e)*2;let d=pn?rnd(33,38)+q*10:rnd(55,58)+q*9;let ly=ky+dk*d;const x1=cl(16+rnd(-7,7),4,FW-4);
  if(yl(rt,ly)<-8)ly=own(rt,-8);G.st='live';G.t=0;B={m:'air',k:'kick',x0:G.bx,y0:ky,x:G.bx,y:ky,x1,y1:ly,t:0,T:pn?3.1:3.5,pk:15,h:0};
  if(human(rt)){setCtrl(rt,P.find(p=>p.ret));tip(rt,'Drag anywhere to move. Tap a teammate to block with him')}
  if(human(kt)){setCtrl(kt,P.filter(p=>p.t==kt&&p.slot<5).sort((a,b)=>Math.abs(a.x-x1)-Math.abs(b.x-x1))[0]);tip(kt,'Chase him down. Tap a teammate to switch')}};
 banner(pn?'Punt':'Kickoff',T(kt).nick+' kicking',1.6);
 if(human(kt)&&G.mode!=2)after(.7,()=>prompt(kt,{k:'meter',n:'Stop it in the green for a deep kick',w:.12,v:2.3},go));else after(wait+.4,()=>go(rnd(-.3,.3)))}

/* ---------- Control ---------- */
const U=[0,1].map(()=>({c:null,touched:false,head:null,sv:null,sp:false})),clearCtrl=()=>U.forEach(u=>{u.c=null;u.touched=false;u.head=null}),isC=p=>U[p.t].c==p,myC=()=>G&&U[mineT()].c;const joy={on:false,id:null,x:0,y:0,dx:0,dy:0};const keys={};
function setCtrl(t,p){const u=U[t];if(u.c==p)return;u.c=p;u.touched=false;u.head=null;if(p&&B.by==p){const s=hyp(p.vx,p.vy);u.head=s>1?[p.vx/s,p.vy/s]:null}}
function stick(){let x=0,y=0;if(joy.on){x=joy.dx;y=-joy.dy}else{x=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);y=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)}const m=hyp(x,y);if(!m)return null;const q=Math.min(1,m);return[x/m*q*cam.f,y/m*q*cam.f]}
function tapField(me,x,y){const c=U[me].c;
 if(G.st=='pre'||live()){
  if(live()&&B.by&&B.by==c){if(c.role=='QB'&&!G.thrown&&!G.crossed&&!G.kick&&me==G.off)throwTo(c,x,y);return}
  if(!human(me)||(G.st=='pre'&&me==G.off))return;
  let best=null,bd=4.5;for(const p of P)if(p.t==me&&p!=c&&!p.down){const d=hyp(p.x-x,p.y-y);if(d<bd){bd=d;best=p}}if(best&&!(B.m=='air'&&B.k=='pass'&&me==G.off)){setCtrl(me,best);if(lineman(best)&&!G.kick)tip(me,'Tap Push fast to beat your blocker')}}}
/* every button, tap and answer from either player lands here */
function act(t,c){const two=G.mode==2;switch(c.k){
 case'snap':if(G.st=='pre'&&G.off==t&&human(t))snap();break;case'dive':dive(t);break;case'jump':jump(t);break;case'push':push(t);break;case'tap':if(isFinite(c.x)&&isFinite(c.y))tapField(t,+c.x,+c.y);break;
 case'ans':{const q=G.pend[t];if(!q||q.id!=c.id)return;let v=c.v;if(q.k=='meter'){if(!isFinite(v))return;v=cl(+v,-1,1)}else if(!(Number.isInteger(v)&&v>=0&&v<q.o.length)&&!(q.x&&q.x.includes(v)))return;G.pend[t]=null;q.cb(v);break}
 case'call':if(G.toss&&!G.toss.call&&G.toss.u<1&&(two||t==G.toss.by)&&(c.v=='Heads'||c.v=='Tails'))G.toss.call=c.v;break;
 case'recv':{const s=G.toss;if(!s||s.win==null||!(two||t==s.win||!human(s.win)))return;const w=human(s.win)||two?(c.v?s.win:1-s.win):s.win;G.toss=null;G.first=w;G.st='wait';kickoff(1-w);break}
 case're':if(G.st=='final'){const[a,b]=G.tm;begin(G.mode,a,b)}break;
 case'pz':G.pz=c.v?G.pz|1<<t:G.pz&~(1<<t);break}}
const outQ=[];let outN=0;function cmd(c){if(!G)return;if(guest()){outQ.push([++outN,c]);if(outQ.length>12)outQ.shift()}else act(mineT(),c)}
function throwTo(q,x,y,err=0){
 const fb=offP()[4],o=G.off;
 if(G.play.run&&hyp(fb.x-x,fb.y-y)<3.4&&(fb.y-G.los)*dir(o)<.5&&d2(q,fb)<11){B={m:'air',k:'pitch',x0:q.x,y0:q.y,x:q.x,y:q.y,x1:fb.x,y1:fb.y,to:fb,t:0,T:.12+d2(q,fb)*.035,pk:.8,h:0};q.fol=.25;fx('pass');return}
 let dx=x-q.x,dy=y-q.y,d=hyp(dx,dy)||1;if(d>48){dx*=48/d;dy*=48/d;d=48}
 const sp=hyp(q.vx,q.vy)>4?1.5:1,e=d*.018*sp+err;x=q.x+dx+rnd(-e,e);y=q.y+dy+rnd(-e,e);
 G.thrown=true;B={m:'air',k:'pass',x0:q.x,y0:q.y,x:q.x,y:q.y,x1:x,y1:y,t:0,T:Math.max(.42,d/23),pk:.8+d*.11,h:0};q.a=Math.atan2(dx,dy);q.fol=.25;fx('pass');
 let bt=1e9;for(const p of offP())if(p.slot>1&&p.slot<5){const t=hyp(p.x-x,p.y-y);if(t<bt){bt=t;G.tgt=p}}if(bt>9)G.tgt=null;if(U[q.t].c==q)U[q.t].c=null}
const JT=.6; /* seconds in the air */
const canAct=(t,busy)=>{const p=U[t].c;return p&&live()&&!(p.dive>0||p.down>0||p.stun>0||p.jump>0||(p.eng&&!busy))?p:null};
/* lunge: a tackle on defense, a dive for extra yards with the ball. A tackle bends a little toward the runner */
function dive(t){const p=canAct(t);if(!p)return;const c=B.by;if(c==p&&p.role=='QB'&&!G.crossed&&!G.kick&&G.t<.4)return;if(c!=p&&(c?c.t:G.off)==t)return;
 if(c&&c.t!=t){const dx=c.x+c.vx*.16-p.x,dy=c.y+c.vy*.16-p.y;if(hyp(dx,dy)<4.8){const d=(Math.atan2(dx,dy)-p.a+Math.PI*3)%TAU-Math.PI;if(Math.abs(d)<1.25)p.a+=cl(d*.6,-.5,.5)}}
 p.dive=.4;p.vx=Math.sin(p.a)*11;p.vy=Math.cos(p.a)*11;fx('dive')}
function jump(t,q){const p=q||canAct(t);if(!p||lineman(p)||p.stam<.35||p.jc>0)return;p.stam-=.35;p.jump=JT;p.jc=JT+.35;fx('jump')}
const lineman=p=>p.role=='OL'||p.role=='DL';
/* linemen hammer this: it wears down the blocker, or holds a rusher longer. Free linemen shove whoever is close */
function push(t){const p=canAct(t,1);if(!p||!lineman(p))return;const w=p.stam>.05?1:.4,e=p.eng;p.stam=Math.max(0,p.stam-.018);p.ph+=1;fx('push');
 if(e){const a=Math.atan2(e.x-p.x,e.y-p.y);if(p.shed!=null){p.shed-=.36*w;p.won=1;p.x+=Math.sin(a)*.16*w;p.y+=Math.cos(a)*.16*w}else if(e.shed!=null){e.shed=Math.min(e.s0,e.shed+.2*w);e.x+=Math.sin(a)*.2*w;e.y+=Math.cos(a)*.2*w}return}
 const q=P.filter(m=>m.t!=t&&m!=B.by&&!m.down&&d2(m,p)<1.9).sort((a,b)=>d2(a,p)-d2(b,p))[0];if(q&&!(q.stun>0)){const d=d2(q,p)||1;q.x+=(q.x-p.x)/d*.8;q.y+=(q.y-p.y)/d*.8;q.stun=.3}}

/* ---------- AI ---------- */
const DF=()=>[{s:.93,lag:2.2,brk:.2,err:3.6},{s:1,lag:3.8,brk:.12,err:2.4},{s:1.05,lag:5.5,brk:.09,err:1.2}][O.diff];
const seek=(p,x,y,near=.3)=>{const dx=x-p.x,dy=y-p.y,d=hyp(dx,dy);return d<near?[0,0]:[dx/d*Math.min(1,d/1.2),dy/d*Math.min(1,d/1.2)]};
function runAI(p){const f=dir(p.t);let best=-1e9,out=[0,f];for(let i=-5;i<=5;i++){const a=i*.29,dx=Math.sin(a),dy=Math.cos(a)*f;let s=Math.cos(a)*3.2;const nx=p.x+dx*4,ny=p.y+dy*4;if(nx<1||nx>FW-1)s-=3;for(const q of P)if(q.t!=p.t&&!q.down&&!q.eng){const qx=q.x+q.vx*.3,qy=q.y+q.vy*.3,d=Math.min(hyp(qx-nx,qy-ny),hyp(qx-p.x-dx*2,qy-p.y-dy*2)+.8);if(d<5)s-=(5-d)*(q.stun>0?.2:.75)}for(const q of P)if(q.eng&&q.t!=p.t&&hyp(q.x-p.x-dx*2,q.y-p.y-dy*2)<1.5)s-=1.2;const m=p.hd?dx*p.hd[0]+dy*p.hd[1]:0;s+=m*.5;if(s>best){best=s;out=[dx,dy]}}p.hd=out;return out}
function chase(p,c){const d=d2(p,c),t=Math.min(1.4,d/8.5);return seek(p,c.x+c.vx*t*.85,c.y+c.vy*t*.85,0).map(v=>v)}
function blockAI(p,c){let b=null,bs=1e9;for(const q of P)if(q.t!=p.t&&!q.down&&(!q.eng||q.eng==p)){let taken=P.some(m=>m!=p&&m.mark==q&&m.t==p.t&&d2(m,q)<d2(p,q));const s=d2(p,q)+d2(q,c)*.8+(taken?9:0);if(s<bs){bs=s;b=q}}p.mark=b;if(!b)return[0,dir(p.t)*.5];return seek(p,b.x+(c.x-b.x)*.22+b.vx*.15,b.y+(c.y-b.y)*.22+b.vy*.15,.2)}
function route(p,dt){if(!p.path)return[0,0];const w=p.path[p.wi];if(!w){const l=p.path[p.path.length-1];return seek(p,l[0],l[1],.6)}
 if(hyp(p.x-w[0],p.y-w[1])<.75){p.wi++;return route(p,dt)}const dx=w[0]-p.x,dy=w[1]-p.y,d=hyp(dx,dy);return[dx/d,dy/d]}
function ai(p,dt){
 const c=B.by,o=G.off,f=dir(o);
 if(B.m=='loose'){const mates=P.filter(q=>q.t==p.t&&!q.down).sort((a,b)=>hyp(a.x-B.x,a.y-B.y)-hyp(b.x-B.x,b.y-B.y));if(mates.indexOf(p)<2)return seek(p,B.x,B.y,0);return[0,0]}
 if(B.m=='air'&&B.k=='kick'){
  if(p.t==G.kt){if(p.slot==5)return seek(p,16,G.los+dir(p.t)*14).map(v=>v*.7);const k=cl(1-Math.abs(p.y-B.y1)/45,0,1);const tx=B.x1+p.lane*(1-k*.75);return G.t<rnd(0,.1)?[0,0]:hyp(p.x-B.x1,p.y-B.y1)<4.5?[0,0]:seek(p,tx,B.y1)}
  if(p.ret)return seek(p,B.x1,B.y1,.25);
  const near=P.filter(q=>q.t!=p.t).sort((a,b)=>d2(a,p)-d2(b,p))[0];if(near&&d2(near,p)<6)return blockAI(p,{x:B.x1,y:B.y1});return seek(p,B.x1+(p.x-B.x1)*.55,B.y1+dir(p.t)*(7+(p.slot>2?8:0))).map(v=>v*.7)}
 if(B.m=='air'&&B.k=='pass'){
  if(p.t==o){if(p==G.tgt)return seek(p,B.x1,B.y1,.2);if(p.role=='OL'||p.role=='QB')return[0,0];return route(p,dt)}
  if(B.t>p.rt*(1.6-O.diff*.3)&&hyp(p.x-B.x1,p.y-B.y1)<p.sp*(B.T-B.t)+4&&p.role!='DL')return seek(p,B.x1,B.y1,.2)}
 if(c&&(G.run||c.t!=o||G.kick)){
  if(p==c){if(!human(p.t)&&p.stam>.55&&G.runT>.4&&R()<dt*(.35+O.diff*.35)&&P.some(q=>q.t!=p.t&&!q.eng&&!q.down&&d2(q,p)<2.3))jump(p.t,p);return runAI(p)}if(p.t==c.t)return blockAI(p,c);
  if(G.kick||c.t!=o||d2(p,c)<(G.play.run?3.5:9)||G.runT>p.rt*(G.play.run?2.2:1.5))return chase(p,c)}
 const q=P.find(m=>m.t==o&&m.role=='QB');
 if(p.t==o){
  if(p.role=='OL')return blockAI(p,q);
  if(p.role=='QB')return qbAI(p,dt);
  if(G.play&&G.play.run){if(p.role=='WR')return blockAI(p,{x:p.x*.7+q.x*.3,y:p.y});
   if((p.y-G.los)*f>-2.6)return[0,0];const v=route(p,dt);return G.t<1?[v[0]*.62,v[1]*.62]:v}
  return route(p,dt)}
 /* defense before the ball is out */
 const j=p.job||r,k=DF().lag,g=(x,y)=>{p.tx+=(x-p.tx)*Math.min(1,k*dt);p.ty+=(y-p.ty)*Math.min(1,k*dt);return seek(p,p.tx,p.ty,.15)};
 if(j=='r')return seek(p,q.x+q.vx*.2,q.y+q.vy*.2,0).map(v=>v*(G.play.run?.7:1));
 if(j=='s')return seek(p,q.x,G.los+f*3.5);
 if(j[0]=='m'){const m=P[+j[1]];return g(m.x+m.vx*.12,m.y+m.vy*.12+f*1.3)}
 const[zx,zy]=rel(o,j[1],j[2]);let n=null,nd=7.5;for(let i=2;i<5;i++){const m=P[i],d=hyp(m.x-zx,m.y-zy);if(d<nd){nd=d;n=m}}
 return n?g(n.x+n.vx*.1,n.y+f*1.2):g(zx,zy)}
function qbAI(p,dt){
 if(B.by!=p)return[0,0];const o=G.off,f=dir(o);G.qbv+=dt;const t=G.qbv,E=DF().err;let near=9;for(const d of P)if(d.t!=o&&!d.eng&&!d.down)near=Math.min(near,d2(d,p));
 if(G.play.run){if(t>.35)throwTo(p,P[4].x,P[4].y);return[0,-f*.2]}
 if(G.scr)return runAI(p);
 p.think=(p.think||0)-dt;if((t>1.35||near<2)&&p.think<=0){p.think=.42-O.diff*.1;let b=null,bs=-9;for(let i=2;i<5;i++){const m=P[i];let T=.6,x,y;for(let n=0;n<3;n++){x=m.x+m.vx*T*.95;y=m.y+m.vy*T*.95;T=Math.max(.42,hyp(x-p.x,y-p.y)/23)}if(x<.8||x>FW-.8||yl(o,y)>109)continue;let op=6;for(const d of P)if(d.t!=o)op=Math.min(op,hyp(d.x+d.vx*T*.6-x,d.y+d.vy*T*.6-y));const s=op+cl((y-G.los)*f,-3,14)*.035;if(s>bs){bs=s;b=[x,y,op]}}
  if(b&&(b[2]>4.9-t*.5||(near<2.4&&b[2]>2.3)))return throwTo(p,b[0],b[1],E*.55),[0,0];
  if((t>3.6||near<2.2)&&R()<.3)G.scr=true}
 if(near<3.2){const d=P.filter(q=>q.t!=o&&!q.eng).sort((a,b)=>d2(a,p)-d2(b,p))[0];if(d){const m=d2(d,p)||1;return[(p.x-d.x)/m*.8,(p.y-d.y)/m*.3]}}
 return t<.7?[0,-f*.6]:[0,0]}

/* ---------- Simulation ---------- */
function move(p,v,dt,k=1){const c=B.by==p,mul=(.6+.4*Math.sqrt(p.stam))*k,tx=v[0]*p.sp*mul,ty=v[1]*p.sp*mul,q=Math.min(1,dt*(c?6.5:7.5));p.vx+=(tx-p.vx)*q;p.vy+=(ty-p.vy)*q;p.x+=p.vx*dt;p.y+=p.vy*dt;
 const s=hyp(p.vx,p.vy);p.ph+=s*dt*2.1;if(s>.7){const a=Math.atan2(p.vx,p.vy);let d=(a-p.a+Math.PI*3)%TAU-Math.PI;p.a+=d*Math.min(1,dt*12)}
 if(live()){if(s>p.sp*.4)p.stam=Math.max(0,p.stam-dt/(c||isC(p)?7.5:15)*(p.spr?2:1));else p.stam=Math.min(1,p.stam+dt/7)}}
function face(p,a,dt){let d=(a-p.a+Math.PI*3)%TAU-Math.PI;p.a+=d*Math.min(1,dt*8)}
function hold(p){B={m:'held',by:p,x:p.x,y:p.y,h:0}}
function gotBall(p){hold(p);p.imm=.3;fx('grab');G.run=true;G.runT=0;
 for(const h of[0,1])if(human(h)){if(p.t==h){U[h].c=null;setCtrl(h,p);if(!U[h].head)U[h].head=[0,dir(h)]}else setCtrl(h,P.filter(q=>q.t==h&&!q.down&&!q.eng).sort((a,b)=>d2(a,p)-d2(b,p))[0]||null)}}
function arrive(){
 const k=B.k;if(k=='snap')return hold(B.to);
 if(k=='pitch'){const p=B.to;gotBall(p);const w=p.path&&p.path[p.wi]||[p.x,p.y+dir(p.t)*5],d=hyp(w[0]-p.x,w[1]-p.y)||1;if(isC(p))U[p.t].head=[(w[0]-p.x)/d,(w[1]-p.y)/d];return}
 if(k=='fg')return fgDone();
 const L={x:B.x1,y:B.y1},by=(t,r)=>P.filter(p=>p.t==t&&!p.down&&p.stun<=0&&!p.eng&&d2(p,L)<r+(p.jump>0?.6:0)).sort((a,b)=>d2(a,L)-d2(b,L));
 if(k=='kick'){const g=by(G.off,2.4)[0];if(g)return gotBall(g);const dk=dir(G.kt);B={m:'loose',x:L.x,y:L.y,h:0,vx:rnd(-2,2),vy:dk*rnd(3,6),t:0};return}
 const o=G.off,of=by(o,2.2).filter(p=>p.slot>1&&p.slot<5),df=by(1-o,1.75);const out=L.x<0||L.x>FW||yl(o,L.y)>110;
 if(out){G.note='Out of bounds';return inc()}
 if(of[0]){let p=.94-(df[0]?.32+(df[0].jump>0?.2:0):0)-(df[1]?.14:0)-(d2(of[0],L)>1.6?.12:0);if(R()<p)return gotBall(of[0])}
 if(df[0]&&R()<(of[0]?.3:.5)+(isC(df[0])?.15:0)+(df[0].jump>0?.2:0)){G.stats[1-o].pick++;banner('Intercepted!','',1.2);G.picked=true;return gotBall(df[0])}
 G.note=df[0]?'Broken up':of[0]?'Dropped':'Incomplete';inc()}
function inc(){B={m:'loose',x:B.x1,y:B.y1,h:0,vx:rnd(-3,3),vy:rnd(-3,3),t:0,dead:1};endPlay('inc',G.off,G.los)}
function burst(p){if(p)fx('burst',p.x,p.y,p.t)}
function confetti(p){const t=TEAMS[G.tm[p.t?1:0].t];for(let i=0;i<70;i++)parts.push({x:p.x,y:p.y,vx:rnd(-9,9),vy:rnd(-9,9),t:rnd(1,2.2),c:pickOf([t.c1,t.c2,'#fff']),r:R()*6})}
function step(dt){
 if(!G)return;G.t+=dt;if(G.toss)return tossStep(dt);
 const due=[];G.q8=G.q8.filter(e=>(e[0]-=dt)>0||(due.push(e[1]),false));due.forEach(f=>f());
 const st=G.st;
 if(st=='select'||st=='pre'){G.pc-=dt;if(G.clkRun&&!G.pat){G.clock=Math.max(0,G.clock-dt);if(G.clock<=0){G.pend=[null,null];G.q8=[];G.st='wait';clearCtrl();fx('whistle');return advance(toSelect)}}
  const o=G.off;if(G.pc<=0&&human(o)){G.pend=[null,null];G.q8=[];clearCtrl();return foul('Delay of game',o,5)}
  if(st=='select'&&human(1-o)&&!G.dp&&(human(o)?G.play&&G.t>Math.max(4,G.tPick+1.5):G.pc<=3)){G.dp=pickOf(DEFS);G.pend[1-o]=null;set()}
  if(G.st=='pre'&&!human(G.off)&&G.t>G.botSnap&&ready())snap()}
 if(st!='live'){const ease=st=='leave'?8:9;for(const p of P){if(p.down>0&&st=='dead'){p.vx*=.9;p.vy*=.9;continue}if(st=='dead'||st=='fly'){move(p,[0,0],dt);continue}if(p.hx==null)continue;const s=p.sp;p.sp=ease;move(p,seek(p,p.hx,p.hy,.15),dt);p.sp=s;p.stam=Math.min(1,p.stam+dt*.04);if(hyp(p.vx,p.vy)<.8)face(p,st=='select'?Math.atan2(G.bx-p.x,G.los-p.y+.01):p.t?Math.PI:0,dt)}
  if(B.m=='loose'){B.x+=B.vx*dt;B.y+=B.vy*dt;B.vx*=.95;B.vy*=.95}}
 if(B.m=='air'){B.t+=dt;if(B.k=='pitch'){B.x1=B.to.x;B.y1=B.to.y}const k=Math.min(1,B.t/B.T);B.x=B.x0+(B.x1-B.x0)*k;B.y=B.y0+(B.y1-B.y0)*k;B.h=4*B.pk*k*(1-k)+.8*(1-k);if(k>=1)arrive()}
 if(G.st!='live')return;
 if(!G.pat&&!(G.kick&&B.m=='air'))G.clock=Math.max(0,G.clock-dt);if(G.run)G.runT+=dt;
 for(const u of U){if(u.sv){u.touched=true;u.head=u.sv}else if(u.touched&&u.stop)u.head=[0,0]}
 const df=DF();
 for(const p of P){p.spr=false;for(const k of['stun','imm','fol','jump','jc','hot'])if(p[k]>0)p[k]-=dt;
  if(p.down>0){p.down-=dt;p.vx*=.85;p.vy*=.85;continue}
  if(p.dive>0){p.dive-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.dive<=0){if(B.by==p){p.down=2;return endPlay('tackle',p.t,p.y)}p.down=1}continue}
  if(p.stun>0){move(p,[0,0],dt);continue}
  if(p.jump>0){const s=hyp(p.vx,p.vy);move(p,s>1?[p.vx/s,p.vy/s]:[0,0],dt);continue}
  if(p.eng){const e=p.eng;if(p.shed!=null){const me=isC(p),sv=me&&U[p.t].sv;p.shed-=dt*(me&&!lineman(p)?1.7:1);const c=B.by||(G.kick?{x:B.x,y:B.y}:P.find(m=>m.t==G.off&&m.role=='QB'));const v=sv?sv:seek(p,c.x,c.y,0);p.vx=v[0]*.9;p.vy=v[1]*.9;p.x+=p.vx*dt;p.y+=p.vy*dt+dir(e.t)*.35*dt;face(p,Math.atan2(e.x-p.x,e.y-p.y),dt);p.ph+=dt*7;
    if(p.shed<=0||e.eng!=p||e.down>0){p.eng=null;p.shed=null;p.imm=1.1;if(e.eng==p){e.eng=null;e.stun=p.won?1.1:.45}if(p.won)p.hot=1.3;p.won=0}}
   else{const a=Math.atan2(e.x-p.x,e.y-p.y);p.x=e.x-Math.sin(a)*1.25;p.y=e.y-Math.cos(a)*1.25;face(p,a,dt);p.ph+=dt*7;}continue}
  let v,k=1;const bot=!human(p.t);if(bot&&p.t!=(B.by?B.by.t:G.off))k=df.s;
  if(p.hot>0)k*=1.3;const u=U[p.t];if(u.c==p&&(u.touched||B.by==p)){v=u.head||[0,0];if(u.sp&&p.stam>.04&&(v[0]||v[1])){k*=1.24;p.spr=true}}else v=ai(p,dt);
  if(G.st!='live')return;move(p,v,dt,k)}
 for(const p of P)p.pw=p.eng&&lineman(p)?p.shed!=null?n2(cl(p.shed/(p.s0||1),.02,1)):n2(cl(1-p.eng.shed/(p.eng.s0||1),.02,1)):0;
 /* contact */
 const c=B.by,bt=c?c.t:G.off;
 for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i],b=P[j];if(a.down>0||b.down>0||a.jump>0||b.jump>0)continue;const dx=b.x-a.x,dy=b.y-a.y,d=hyp(dx,dy)||.01;
  if(a.t!=b.t&&d<1.6&&!a.eng&&!b.eng&&a!=c&&b!=c){const bl=a.t==bt?a:b,q=a.t==bt?b:a;const ok=!(B.m=='air'&&B.k=='pass')&&!(bl.role=='QB'&&!G.run)&&(G.run||bl.role=='OL'||(G.play&&G.play.run&&bl.role=='WR'));
   if(ok&&q.imm<=0&&q.dive<=0&&bl.stun<=0&&q.stun<=0){q.eng=bl;bl.eng=q;q.shed=(bl.role=='OL'?(G.play&&G.play.run?rnd(2.6,5.4):rnd(1.7,3.6)):rnd(.9,2.1))*(human(bl.t)?1.25-O.diff*.15:1);q.s0=q.shed;q.won=0;continue}}
  if(d<1.15&&a!=c&&b!=c&&a.eng!=b){const m=(1.15-d)/2/d;a.x-=dx*m;a.y-=dy*m;b.x+=dx*m;b.y+=dy*m}}
 for(const p of P)if(p!=c){p.x=cl(p.x,.2,FW-.2);p.y=cl(p.y,-9.8,109.8)}
 if(B.m=='loose'){B.t+=dt;B.x=cl(B.x+B.vx*dt,.5,FW-.5);B.y+=B.vy*dt;B.vx*=.97;B.vy*=.97;B.h=Math.abs(Math.sin(B.t*7))*Math.max(0,1.2-B.t);const rt=G.off,y=yl(rt,B.y);
  if(y<-9.5||(y<0&&B.t>1.1))return endPlay('touchback',rt,own(rt,0));const g=P.filter(p=>!p.down&&!p.eng&&hyp(p.x-B.x,p.y-B.y)<1.3)[0];
  if(g&&B.t>.2){if(g.t==G.kt)return endPlay(y<=0?'touchback':'tackle',rt,B.y);return gotBall(g)}if(B.t>7)return endPlay('tackle',rt,B.y);return}
 if(!c)return;B.x=c.x;B.y=c.y;
 if(!G.kick&&c.t==G.off&&c.role=='QB'&&!G.crossed&&(c.y-G.los)*dir(c.t)>.3){G.crossed=true;G.run=true;G.runT=0}
 if(yl(c.t,c.y)>=100)return endPlay('td',c.t,c.y);
 if(c.x<.1||c.x>FW-.1||yl(c.t,c.y)<-9.9){c.x=cl(c.x,.1,FW-.1);return endPlay('oob',c.t,c.y)}
 for(const p of P)if(p.t!=c.t&&!p.eng&&p.down<=0&&p.stun<=0&&d2(p,c)<(p.dive>0?1.95:1.32)&&c.imm<=0){
  if(c.jump>0){p.stun=p.dive>0?1.1:.55;p.dive=0;c.imm=.12;if(human(c.t))banner('Jumped him!','',.8);continue}
  const brk=(human(c.t)?.17-O.diff*.03:human(p.t)?df.brk*.8:.12)*(p.dive>0?.35:1)*(.4+c.stam*.8);
  if(R()<brk){p.stun=.95;p.dive=0;c.imm=.5;if(human(c.t))banner('Broken tackle','',.8);continue}
  fx('hit');c.down=2;p.down=1.6;p.a=Math.atan2(c.x-p.x,c.y-p.y);return endPlay('tackle',c.t,c.y)}}

/* ---------- Drawing ---------- */
function draw(dt){
 cx.setTransform(D,0,0,D,0,0);cx.fillStyle='#173c2a';cx.fillRect(0,0,W,H);
 if(!G)return menuScene(dt);
 const flip=cam.f<0,o=G.off,up=(live()&&B.by?B.by.t:G.kick&&B.m=='air'?1-G.kt:o),fw=dir(up)*cam.f;
 let ty=B.y,an=G.st=='select'?.36:fw>0?.66:.42;if(B.m=='air'&&B.k!='snap'&&B.k!='pitch')ty=B.y+(B.y1-B.y)*(B.k=='kick'?.55:.35);if(G.st=='coin'){an=.72;ty=50}if((G.st=='pre'||G.st=='pre0')&&!G.kick)ty=G.los;if(G.fg)an=.72;if(ty==null)ty=G.los;
 const q=1-Math.exp(-dt*(live()?5:3.5));cam.an+=(an-cam.an)*q*.8;{const a=H*cam.an/S,b=H*(1-cam.an)/S;ty=flip?cl(ty,a-20,120-b):cl(ty,b-20,120-a)}cam.y+=(ty-cam.y)*q;
 cx.save();if(cam.sh>0){cam.sh-=dt;cx.translate(rnd(-1,1)*cam.sh*10,rnd(-1,1)*cam.sh*10)}
 if(!flip){const[,y]=toS(0,120);cx.drawImage(field,0,y,(FW+2)*S,140*S)}else{const[,y]=toS(0,-20);cx.save();cx.translate((FW+2)*S,y+140*S);cx.rotate(Math.PI);cx.translate(0,140*S);cx.scale(1,1);cx.translate(0,-140*S);cx.drawImage(field,0,0,(FW+2)*S,140*S);cx.restore()}
 const scr=!G.kick&&!G.fg&&['select','pre','live'].includes(G.st);
 if(scr){for(const[y,c]of[[G.los,'#2c62d8'],[G.fd,'#ffd23c']])if(!(G.pat&&y==G.fd)){const[,b]=toS(0,y);cx.fillStyle=c;cx.fillRect(S,b-1.6,FW*S,3.2)}}
 /* routes */
 const ra=G.st=='pre'?.5:live()?Math.max(0,.5-G.t*.3):0;
 if(scr&&G.play&&O.routes&&ra>0&&mine(o)){cx.lineWidth=2.4;cx.lineCap=cx.lineJoin='round';for(const p of offP())if(p.path){const run=G.play.run&&p.role=='FB';cx.strokeStyle=cx.fillStyle=run?`rgba(255,224,90,${ra+.15})`:`rgba(255,255,255,${ra})`;arrow(cx,[[p.hx,p.hy],...p.path].map(w=>toS(cl(w[0],1,FW-1),w[1])))}}
 if(scr&&G.st=='pre'&&mine(1-o)&&G.dp)for(const p of defP()){if(!p.job)continue;cx.strokeStyle='rgba(255,255,255,.42)';cx.lineWidth=2;const j=p.job,a=toS(p.hx,p.hy);if(j[0]=='z'){const b=toS(...rel(o,j[1],j[2]));cx.setLineDash([5,5]);cx.beginPath();cx.ellipse(b[0],b[1],S*3.6,S*2.5,0,0,TAU);cx.stroke();cx.setLineDash([])}else if(j=='r'){cx.fillStyle=cx.strokeStyle;arrow(cx,[a,toS(p.hx*.6+G.bx*.4,G.los-dir(o)*3)])}}
 /* landing mark */
 if(B.m=='air'&&(B.k=='pass'||B.k=='kick')){const[a,b]=toS(B.x1,B.y1),k=B.t/B.T;cx.strokeStyle='#fff';cx.lineWidth=2.5;cx.beginPath();cx.arc(a,b,S*(2.1-k*1.1),0,TAU);cx.stroke();cx.fillStyle='rgba(255,255,255,.25)';cx.fill()}
 const my=myC();for(const p of[...P].sort((a,b)=>(b.down>0)-(a.down>0)||(a==B.by)-(b==B.by))){const[a,b]=toS(p.x,p.y),me=p==my;if(b<-40||b>H+40)continue;
  if(me){cx.strokeStyle='#fff';cx.lineWidth=3;cx.beginPath();cx.arc(a,b,S*1.55,0,TAU);cx.stroke();cx.strokeStyle='#ffd84a';cx.lineWidth=4;cx.beginPath();cx.arc(a,b,S*1.55,-Math.PI/2,-Math.PI/2+TAU*p.stam);cx.stroke()}
  if(G.play&&G.play.run&&p.role=='FB'&&p.t==o&&mine(o)&&(G.st=='pre'||(live()&&!G.run&&!G.thrown&&B.k!='pitch'))){const u=.5+.5*Math.sin(performance.now()/110);cx.fillStyle=`rgba(255,216,74,${.45+u*.3})`;cx.beginPath();cx.arc(a,b,S*(1.7+u*.35),0,TAU);cx.fill()}
  sprite(cx,a,b,p.a+(flip?Math.PI:0),S*1.28,G.kit[p.t],{ph:p.ph,num:p.num,skin:p.skin,ball:B.by==p,down:p.down>0,dive:p.dive>0,lift:p.jump>0?Math.sin(Math.PI*cl(1-p.jump/JT,0,1)):0});
  if(me&&p.pw>0&&live()){cx.fillStyle='rgba(8,34,20,.8)';cx.fillRect(a-S*2,b-S*2.9,S*4,S*.75);cx.fillStyle='#ffd84a';cx.fillRect(a-S*1.9,b-S*2.8,S*3.8*(1-p.pw),S*.55)}
  if(p.stun>0&&live()){cx.fillStyle='#fff';for(let i=0;i<3;i++){const t=performance.now()/200+i*2.1;cx.fillRect(a+Math.cos(t)*S*1.1-1.5,b-S*1.1+Math.sin(t)*S*.4,3,3)}}}
 if(B.m!='held'&&B.m!='none'){const[a,b]=toS(B.x,B.y),h=B.h||0,s=S*(.44+h*.03);cx.fillStyle='rgba(0,0,0,.3)';cx.beginPath();cx.ellipse(a+h*S*.25,b+h*S*.12,s*.9,s*.6,0,0,TAU);cx.fill();
  if(B.m=='air'){const[c,d]=toS(B.x1,B.y1),an2=Math.atan2(c-a,b-d);if(O.trail&&B.k!='snap'){const[e,f]=toS(B.x0,B.y0),k=Math.max(0,B.t-.16)/B.T,hh=4*B.pk*k*(1-k)+.8*(1-k);cx.strokeStyle='rgba(255,255,255,.5)';cx.lineWidth=s*.8;cx.lineCap='round';cx.beginPath();cx.moveTo(e+(c-e)*k,f+(d-f)*k-hh*S*.35);cx.lineTo(a,b-h*S*.35);cx.stroke()}ball(cx,a,b-h*S*.35,s,B.k=='kick'||B.k=='fg'?B.t*14:an2)}else ball(cx,a,b-h*S*.35,s,B.m=='loose'?(B.t||0)*6:0)}
 for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.97;p.vy*=.97;p.t-=dt;p.r+=dt*5}parts=parts.filter(p=>p.t>0);
 for(const p of parts){const[a,b]=toS(p.x,p.y);cx.save();cx.translate(a,b);cx.rotate(p.r);cx.fillStyle=p.c;cx.globalAlpha=Math.min(1,p.t);cx.fillRect(-4,-2.5,8,5);cx.restore()}
 cx.restore();
 if(joy.on&&joy.show){cx.fillStyle='rgba(8,34,20,.35)';cx.strokeStyle='rgba(255,255,255,.75)';cx.lineWidth=3;cx.beginPath();cx.arc(joy.x,joy.y,52,0,TAU);cx.fill();cx.stroke();cx.fillStyle='#fff';cx.beginPath();cx.arc(joy.x+joy.dx*40,joy.y+joy.dy*40,24,0,TAU);cx.fill()}
}
function arrow(g,pts){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke();const b=pts[pts.length-1],a=pts[pts.length-2],t=Math.atan2(b[1]-a[1],b[0]-a[0]),q=g.lineWidth*3.4;g.beginPath();g.moveTo(b[0]+Math.cos(t)*q,b[1]+Math.sin(t)*q);g.lineTo(b[0]+Math.cos(t+2.3)*q,b[1]+Math.sin(t+2.3)*q);g.lineTo(b[0]+Math.cos(t-2.3)*q,b[1]+Math.sin(t-2.3)*q);g.fill()}
/* title screen: a breakaway, seen close up */
let mt=0;function menuScene(dt){mt+=dt;const still=matchMedia('(prefers-reduced-motion:reduce)').matches;if(still)mt=1.2;const k=2.05,s=S*k,y=(18+mt*6.2)%60;cx.save();cx.translate(-W*.52,0);cx.scale(k,k);const off=(-120+(82-y)+0)*S*0;const top=-(38-y)*S+H/k*.0-30*S;cx.drawImage(field,0,top-0,(FW+2)*S,140*S);cx.restore();
 const a=kits(TEAMS[O.team])[O.kit],o=TEAMS[(O.team+9)%32],b=awayKit(o,a),w=Math.sin(mt*1.3);
 for(const[x,yy,i,kit]of[[.2,.66,1,b],[.8,.61,2,b],[.52,.69,3,b],[.83,.38,4,a]])sprite(cx,W*x+Math.sin(mt*1.1+i)*W*.04,H*yy+Math.sin(mt*.9+i*2)*12,(i==4?-.25:Math.atan2(.5-x,yy-.5)*.7),s*1.15,kit,{ph:mt*11+i*2,num:20+i*11,skin:SK[i%4]});
 sprite(cx,W*(.47+w*.07),H*.48,Math.cos(mt*1.3)*.32,s*1.5,a,{ph:mt*12,num:O.num,skin:SK[2],ball:true})}
const awayKit=(t,k)=>kits(t).slice().sort((a,b)=>cdist(b.body,k.body)-cdist(a.body,k.body))[0];

/* ---------- Interface ---------- */
const scrs=['menu','pick','spin','toss'];let cur='menu';const show=n=>{cur=n;scrs.forEach(s=>$('#'+s).hidden=s!=n);$('#hud').hidden=n!='hud'};
function dialog(h){$('#box').innerHTML=h;$('#dlg').hidden=false}const closeDlg=()=>{$('#dlg').hidden=true};
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const seen={},shut=()=>{$('#sheet').hidden=$('#meter').hidden=true;met=null;if(seen.ask){seen.ask=0;closeDlg()}};
/* show whatever G is asking this player */
function prompts(){const q=G.pend[mineT()];if((q?q.id:0)==seen.q)return;seen.q=q?q.id:0;shut();if(!q)return;const ans=v=>{shut();sfx.click();cmd({k:'ans',id:q.id,v})};
 if(q.k=='sheet')sheet(q,ans);else if(q.k=='meter')meter(q.n,+q.w,+q.v,ans);else{seen.ask=1;dialog(`<h2>${esc(q.n)}</h2><div class="row">${q.o.map((x,i)=>`<button class="${i?'':'go'}">${esc(x)}</button>`).join('')}</div>`);$('#box').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>ans(i))}}
let tipT=0,banT=0,tipN={};function tip(t,s){if(!AUTO)G.tp[t]=[++uidN,s]}
/* tips, banners and sounds that G has queued since last frame */
function news(){const b=G.ban,t=G.tp[mineT()];if(b[0]!=seen.b){seen.b=b[0];if(b[0]){$('#ban b').textContent=b[1];$('#ban span').textContent=b[2];banT=+b[3]||0}}
 if(t[0]!=seen.t){seen.t=t[0];tipN[t[1]]=(tipN[t[1]]||0)+1;if(t[1]&&(tipN[t[1]]<4||/^Wait/.test(t[1]))){$('#hint').textContent=t[1];tipT=4.5}else tipT=0}
 for(const e of G.fx)if(e[0]>(seen.f||0)){seen.f=e[0];if(e[1]=='burst')confetti({x:+e[2],y:+e[3],t:e[4]});else if(Object.hasOwn(sfx,e[1]))sfx[e[1]]();if(e[1]=='hit'){cam.sh=.3;try{navigator.vibrate?.(30)}catch(_){}}}}
let met=null;function meter(txt,w,v,fn){$('#meter').hidden=false;$('#meter span').textContent=txt;const g=$('#meter .ok');g.style.left=(50-w*50*2/2*1)+'%';g.style.width=w*100+'%';met={t:R()*3,v,p:0};$('#meter button').onclick=()=>{if(!met)return;const p=met.p;met=null;$('#meter').hidden=true;fn((p-.5)*2)}}
function sheet(q,cb){$('#sheet').hidden=false;$('#sheet h2').textContent=q.n;const opts=q.o.map(i=>PLAYS[i]).filter(Boolean);const box=$('#cards');box.innerHTML='';
 opts.forEach((p,pi)=>{const b=document.createElement('button'),c=document.createElement('canvas');b.append(c);const s=document.createElement('span');s.innerHTML=`${p.n}<small>${p.j?p.d:p.run?'Run':'Pass'}</small>`;b.append(s);b.onclick=()=>cb(pi);box.append(b);diagram(c,p)});
 const e=$('#extra');e.innerHTML='';for(const k of q.x||[]){const b=document.createElement('button');b.textContent=k=='punt'?'Punt':`Field goal, ${+q.yd} yd`;b.onclick=()=>cb(k);e.append(b)}e.hidden=!e.children.length}
/* cards are drawn the way the play will run on this screen: offense drives up, your defense waits below and faces up */
function diagram(c,p){c.width=220;c.height=275;const g=c.getContext('2d'),fl=p.j?-1:1,X=u=>110+u*7.4*fl,Y=v=>p.j?62+v*8.6:200-v*7.2,cap=w=>[cl(X(w[0]),8,212),cl(Y(w[1]),12,268)];g.fillStyle='rgba(255,255,255,.3)';for(let v=-10;v<30;v+=5)g.fillRect(0,Y(v)-1,220,2);g.fillStyle='#2c62d8';g.fillRect(0,Y(0)-2,220,4);g.lineWidth=5;g.lineCap=g.lineJoin='round';
 if(p.j)DFORM.forEach((f,i)=>{const j=p.j[i],s=[f[1],f[2]];g.strokeStyle=g.fillStyle='rgba(255,255,255,.85)';if(j=='r'||j=='s')arrow(g,[cap(s),cap([f[1]*.4,j=='r'?-4:2])]);else if(j[0]=='z'){const q=cap([j[1],j[2]]);g.fillStyle='rgba(255,216,74,.4)';g.beginPath();g.ellipse(q[0],q[1],34,20,0,0,TAU);g.fill()}else arrow(g,[cap(s),cap([f[1]*(i==2?1:1)+(i==2?3:0),f[2]-3.5])]);g.fillStyle='#d93a22';g.beginPath();g.arc(...cap(s),10,0,TAU);g.fill()});
 else FORM.forEach((f,i)=>{const s=[f[1],f[2]],rt=p['..abf.'[i]];if(rt){g.strokeStyle=g.fillStyle=p.run?'#ffd84a':'#fff';arrow(g,[cap(s),...rt.map(q=>cap([s[0]+q[0],s[1]+q[1]])).filter((q,n,a)=>!n||hyp(q[0]-a[n-1][0],q[1]-a[n-1][1])>4)])}g.fillStyle=i==4&&p.run?'#ffd84a':'#fff';g.strokeStyle='#10241a';g.beginPath();g.arc(...cap(s),10,0,TAU);g.fill()})}
const set1=(e,v)=>{if(e._v!==v){e._v=v;e.textContent=v}},E={};for(const i of['clk','qtr','dn','pc','act','ban','hint','stam','ctl','moves','bT','bJ','bS'])E[i]=$('#'+i);
const set2=set1;function hud(dt){
 for(const t of[0,1]){const e=$('#h'+t),m=T(t);if(e._t!=m){e._t=m;e.style.background=m.c1;e.style.color=inkOn(m.c1);e.querySelector('span').textContent=m.ab}set1(e.querySelector('b'),G.score[t])}
 const c=Math.ceil(G.clock);set1(E.clk,(c/60|0)+':'+String(c%60).padStart(2,'0'));set1(E.qtr,G.q>4?'Overtime':ord(G.q)+' quarter');
 const s=['select','pre','live'].includes(G.st)&&!G.kick;E.dn.hidden=!s;if(s)set1(E.dn,G.pat?'Two-point try':`${ord(G.down)} & ${Math.abs(G.fd-own(G.off,100))<.1?'goal':Math.max(1,Math.round(Math.abs(G.fd-G.los)))} at ${spot(G.los)}`);
 E.pc.hidden=!(G.st=='select'||G.st=='pre');set1(E.pc,'Play clock '+Math.max(0,Math.ceil(G.pc)));E.pc.classList.toggle('hot',G.pc<4&&mine(G.off));
 if(met){met.t+=dt;met.p=.5+.5*Math.sin(met.t*met.v);$('#meter .pt').style.left=met.p*100+'%'}
 const away=G.mode==3&&lost();$('#link').hidden=!(away||(G.pz&~(1<<mineT())&&G.mode==3));if(!$('#link').hidden)set2($('#link'),away?'Connection lost. Waiting for your friend…':'Your friend paused the game');
 if(banT>0)banT-=dt;E.ban.hidden=banT<=0;if(tipT>0)tipT-=dt;E.hint.hidden=tipT<=0||banT>0||!(G.st=='pre'||G.st=='select'||live());
 const pre=G.st=='pre'&&mine(G.off),ctrl=myC(),can=live()&&ctrl;E.act.hidden=!pre;E.moves.hidden=!can;if(can){const me=mineT(),ball=B.by==ctrl,off=(B.by?B.by.t:G.off)==me,ln=lineman(ctrl);E.bT.hidden=off&&!ball;set1(E.bT,ball?'Dive':'Tackle');set1(E.bJ,ln?'Push':'Jump');E.bJ.classList.toggle('dim',!ln&&ctrl.stam<.35)}E.act.style.opacity=pre&&!ready()?.45:1;
 E.stam.hidden=!can;if(can){set1(E.stam.firstElementChild,({QB:'Quarterback',WR:'Receiver',FB:'Fullback',OL:'Lineman',DL:'Lineman',LB:'Linebacker',CB:'Corner',S:'Safety'})[ctrl.role]+'');const u=E.stam.querySelector('u');u.style.transform=`scaleX(${ctrl.stam.toFixed(2)})`;u.style.background=ctrl.stam<.3?'#f0563c':'#ffd84a'}
}
/* team picker */
let pk={};function picker(title,cur,done,back){show('pick');pk={t:cur.t,k:cur.k,done};$('#pick h2').textContent=title;$('#pkBack').onclick=back;
 $('#list').innerHTML=TEAMS.map(t=>`<button data-i="${t.i}"><i class="sw" style="background:${t.c1};border-color:${t.c2}"></i><span><small>${t.city}</small>${t.nick}</span></button>`).join('');
 $('#list').onclick=e=>{const b=e.target.closest('button');if(b){pk.t=+b.dataset.i;pk.k=0;pkDraw();sfx.click()}};pkDraw();$('#list').children[pk.t].scrollIntoView({block:'center'})}
function pkDraw(){[...$('#list').children].forEach((b,i)=>b.setAttribute('aria-pressed',i==pk.t));const t=TEAMS[pk.t];$('#fit h2').textContent=t.name;$('#jer').innerHTML=kits(t).map((k,i)=>`<button aria-pressed="${i==pk.k}"><canvas></canvas>${k.n}</button>`).join('');
 [...$('#jer').children].forEach((b,i)=>{b.onclick=()=>{pk.k=i;pkDraw();sfx.click()};portrait(b.firstChild,kits(t)[i],30)})}
function portrait(c,k,s,a=0){const r=c.getBoundingClientRect();c.width=r.width*2;c.height=r.height*2;const g=c.getContext('2d');g.scale(2,2);sprite(g,r.width/2,r.height/2+2,a,s,k,{ph:.9,num:O.num,skin:SK[2],ball:true})}
$('#pkGo').onclick=()=>pk.done({t:pk.t,k:pk.k});
/* your team is chosen once, then changed in Customize */
const myTeam=()=>({t:O.team,k:O.kit}),chooseTeam=(done,back)=>picker('Pick your team',myTeam(),a=>{O.team=a.t;O.kit=a.k;O.picked=1;save();done(a)},back||(()=>show('menu'))),withTeam=(done,back)=>O.picked?done(myTeam()):chooseTeam(done,back);
function startSolo(){withTeam(spin)}
function startTwo(){withTeam(a=>picker('Player 2, pick a team',{t:(a.t+5)%32,k:1},b=>{if(b.t==a.t&&b.k==a.k)b.k=(b.k+1)%3;begin(2,a,b)},()=>show('menu')))}
let spinId=0;function spin(a){show('spin');const id=++spinId,me=TEAMS[a.t],k=kits(me)[a.k],L=$('#spL');L.style.background=me.c1;L.style.color=inkOn(me.c1);L.querySelector('h2').textContent=me.name;portrait(L.querySelector('canvas'),k,58,.25);$('#spGo').hidden=true;
 const o=shuffle(TEAMS.filter(t=>t.i!=a.t)),n=16,all=Array.from({length:n+6},(_,i)=>o[i%31]),opp=all[n];$('#strip').innerHTML=all.map(t=>`<div style="background:${t.c1};color:${inkOn(t.c1)}"><small>${t.city}</small>${t.nick}</div>`).join('');
 const t0=performance.now(),dur=1300;let last=-1;(function f(){if(id!=spinId)return;const u=Math.min(1,(performance.now()-t0)/dur),p=(1-(1-u)**3.2)*n;$('#strip').style.transform=`translateY(${-42-p*84}px)`;if((p+.5|0)!=last){last=p+.5|0;tone(700,.02,'square',.03)}if(u<1)requestAnimationFrame(f);else{sfx.cheer();const b=$('#spGo');b.hidden=false;const go=()=>{if(id==spinId){spinId++;begin(1,a,{t:opp.i,k:kits(opp).findIndex(q=>q.n==awayKit(opp,k).n)})}};b.onclick=go;setTimeout(go,1100)}})()}
function begin(m,a,b){newGame(m,a,b);const by=m==1?0:1;G.holder=m==2?1:0;G.toss={res:R()<.5?'Heads':'Tails',u:0,call:'',late:0,win:null,by};if(m!=3)ME=0}
function tossStep(dt){const s=G.toss;s.u=Math.min(1,s.u+dt/3.4);if(s.u>=1&&s.win==null){if(!s.call){s.call=s.res=='Heads'?'Tails':'Heads';s.late=1}s.win=s.call==s.res?s.by:1-s.by;fx('grab')}}
let tk='';function tossUI(){const s=G.toss,h=$('#toss h2'),c=$('#coin'),row=$('#toss .row');if(!s)return;const two=G.mode==2,may=t=>two||t==mineT(),u=s.u,turn=(u*13+(s.res=='Heads'?0:.5)-13)*TAU,cs=Math.cos(turn);c.textContent=cs>=0?'Heads':'Tails';c.style.transform=`translateY(${-Math.sin(u*Math.PI)*H*.2}px) scale(${1+Math.sin(u*Math.PI)*.5}) scaleY(${Math.max(.06,Math.abs(cs))})`;
 const k=[G.gid,s.call,s.win].join();if(k==tk)return;tk=k;let b=[];
 if(s.win==null){h.textContent=s.call?`${may(s.by)&&!two?'You':T(s.by).nick} called ${s.call.toLowerCase()}`:may(s.by)?(two?T(s.by).name+', call':'Call')+' it in the air':`${T(s.by).nick} are calling it`;if(!s.call&&may(s.by)){b=[['Heads',{k:'call',v:'Heads'},1],['Tails',{k:'call',v:'Tails'},1]];tone(1500,.25,'sine',.08,2200)}}
 else{const me=human(s.win)&&may(s.win);h.textContent=(s.late?'No call in time. ':'')+s.res+'. '+(me?two?T(s.win).nick+' won the toss':'You won the toss':G.mode==1?T(s.win).nick+' will receive':T(s.win).nick+' are choosing');b=me||two?[['Receive',{k:'recv',v:1},1],['Kick',{k:'recv',v:0}]]:G.mode==1?[['Kick off',{k:'recv',v:1},1]]:[]}
 row.innerHTML='';for(const[l,q,g]of b){const e=document.createElement('button');e.textContent=l;if(g)e.className='go';e.onclick=()=>{sfx.click();cmd(q)};row.append(e)}}
function final(){G.st='final';fx('cheer')}
function finalUI(){const[a,b]=G.score,s=G.stats,w=a==b?null:a>b?0:1;const rw=(n,k)=>`<tr><td>${n}</td><td>${+s[0][k]}</td><td>${+s[1][k]}</td></tr>`;
 dialog(`<h2>${w==null?'It ends in a tie':T(w).name+' win'}</h2><table><tr><td></td><th>${T(0).ab}</th><th>${T(1).ab}</th></tr><tr><td>Score</td><td>${+a}</td><td>${+b}</td></tr>${rw('Passing yards','pass')}${rw('Rushing yards','rush')}${rw('Sacks','sack')}${rw('Interceptions','pick')}</table><button class="go">Rematch</button><button>Main menu</button>`);
 const q=$('#box').querySelectorAll('button');q[0].onclick=()=>{q[0].disabled=true;cmd({k:'re'})};q[1].onclick=()=>{closeDlg();quit()}}
function quit(){spinId++;if(Net.on)Net.bye();if(/^#join-/i.test(location.hash))history.replaceState(null,'',location.pathname+location.search);shut();G=null;ME=0;P=[];clearCtrl();paused=false;banT=0;outQ.length=0;paintField();show('menu')}
const HOW=`<ul><li>Drag anywhere to move. Let go and he keeps running.</li><li>As quarterback, tap the field to throw. Aim ahead of the runner.</li><li>On a run play, tap the glowing back to hand off.</li><li>On defense and returns, tap a teammate to become him.</li><li><b>Tackle</b> lunges at the runner. With the ball, it dives for one more yard.</li><li><b>Jump</b> hops a tackle but burns a lot of stamina.</li><li><b>Sprint</b>: hold it to run faster. It drains stamina twice as fast.</li><li><b>Push</b>: play as a lineman and tap it fast to beat your blocker.</li><li>You have 10 seconds to pick a play and snap it.</li><li>Running drains stamina. Tired players slow down.</li></ul>`;
$('#pause').onclick=()=>{if(!G||G.st=='final'||!$('#dlg').hidden)return;paused=true;cmd({k:'pz',v:1});dialog(`<h2>Paused</h2>${HOW}<button class="go">Resume</button><button>Quit game</button>`);const q=$('#box').querySelectorAll('button');q[0].onclick=()=>{closeDlg();paused=false;cmd({k:'pz',v:0})};q[1].onclick=()=>{closeDlg();quit()}};
function options(title,rows,prev){const d=()=>{dialog(`<h2>${title}</h2>${prev?'<canvas id="pv" style="width:100%;height:120px;border-radius:10px"></canvas><button id="oTeam"></button>':''}${rows.map(([n,k,v],i)=>`<div class="seg"><span>${n}${k=='num'?': '+O.num:''}</span><div>${v.map(([l,x])=>`<button data-k="${k}" data-v="${x}" aria-pressed="${O[k]==x}">${l}</button>`).join('')}</div></div>`).join('')}<button class="go" id="oDone">Done</button>`);
  if(prev){$('#oTeam').textContent=`Change team: ${TEAMS[O.team].name}`;$('#oTeam').onclick=()=>{closeDlg();const again=()=>{show('menu');d()};chooseTeam(again,again)};const c=$('#pv'),r=c.getBoundingClientRect();c.width=r.width*2;c.height=240;const g=c.getContext('2d');g.scale(2,2);g.fillStyle=TURF[O.turf][1];g.fillRect(0,0,r.width,120);g.fillStyle=TURF[O.turf][2];g.fillRect(r.width/2,0,r.width/2,120);sprite(g,r.width*.33,66,0,34,kits(TEAMS[O.team])[O.kit],{ph:.9,num:O.num,skin:SK[2]});ball(g,r.width*.7,60,26,.6)}
  $('#box').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k,sc=$('#box').scrollTop;O[k]=k=='num'?(O.num+ +b.dataset.v+100)%100:+b.dataset.v;save();apply();d();$('#box').scrollTop=sc});$('#oDone').onclick=()=>{closeDlg()}};d()}
function apply(){$('#app').classList.toggle('lefty',!!O.side);paintField()}
$('#mSet').onclick=()=>options('Settings',[['Quarter length','qlen',[['1 min',1],['2 min',2],['3 min',3],['5 min',5]]],['Difficulty','diff',[['Rookie',0],['Pro',1],['Legend',2]]],['Keep running when you let go','coast',[['On',1],['Off',0]]],['Route lines','routes',[['On',1],['Off',0]]],['Penalties','pen',[['On',1],['Off',0]]],['Button side','side',[['Right',0],['Left',1]]],['Sound','sound',[['On',1],['Off',0]]]]);
$('#mCust').onclick=()=>options('Customize',[['Field','turf',TURF.map((t,i)=>[t[0],i])],['Ball','ball',BALL.map((t,i)=>[t[0],i])],['Ball trail','trail',[['On',1],['Off',0]]],['Quarterback number','num',[['-10',-10],['-1',-1],['+1',1],['+10',10]]]],true);
$('#mPlay').onclick=()=>{wake();const go=startSolo;if(!O.seen){O.seen=1;save();dialog(`<h2>How to play</h2>${HOW}<button class="go">${O.picked?'Play':'Pick your team'}</button>`);$('#box .go').onclick=()=>{closeDlg();go()}}else go()};$('#mMulti').onclick=()=>{wake();multi()};
$('#act').addEventListener('pointerdown',e=>{e.preventDefault();wake();if(!G||paused)return;cmd({k:'snap'})});
let sprint=null;const press=(id,fn)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();if(!G||paused)return;fn(e)});
press('#bT',()=>cmd({k:'dive'}));press('#bJ',()=>{const c=myC();if(c)cmd({k:lineman(c)?'push':'jump'})});press('#bS',e=>{sprint=e.pointerId;$('#bS').classList.add('on');try{$('#bS').setPointerCapture(sprint)}catch(_){}});
for(const v of['pointerup','pointercancel'])addEventListener(v,e=>{if(e.pointerId===sprint){sprint=null;$('#bS').classList.remove('on')}});
/* ---------- Two linked phones. The host runs the game; the guest sends its stick and taps and mirrors G ---------- */
const lost=()=>Net.on&&Net.age()>3500;const LET='ABCDEFGHJKMNPQRSTUVWXYZ';let hostPick=null,inSid='',inAck=0,mySid='',guestPick=null,gRk=0,asked=false,lobbyOn=false;
const HOME=Net.inClaude?'https://claude.ai/artifact/FsqNrDKhEoZBtc864BpKQD':location.origin+location.pathname;
function multi(code){dialog(`<h2>Multiplayer</h2><p>Play a friend on two phones. You each call your own offense and defense.</p><button class="go" id="oHost">Create a game</button><div class="seg"><label for="oCode">Have a code?</label><div><input id="oCode" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE"><button id="oJoin">Join</button></div></div><p id="oNote" aria-live="polite"></p><button id="oOne">Share one phone</button><button id="oBack">Back</button>`);
 $('#oHost').onclick=()=>{closeDlg();withTeam(hostLobby)};
 $('#oJoin').onclick=()=>{const c=$('#oCode').value.toUpperCase().replace(/[^A-Z]/g,'');if(c.length!=5)return void($('#oNote').textContent='A game code is five letters.');joinGame(c)};
 $('#oOne').onclick=()=>{closeDlg();startTwo()};$('#oBack').onclick=()=>{Net.close();closeDlg()};if(code){$('#oCode').value=code;joinGame(code)}}
function hostLobby(a){hostPick=a;lobbyOn=true;const code=Array.from(crypto.getRandomValues(new Uint8Array(5)),b=>LET[b%23]).join(''),link=HOME+'#join-'+code.toLowerCase();inSid='';inAck=0;show('menu');
 dialog(`<h2>Invite your friend</h2><div id="qr"></div><p id="bigc">${code}</p><p>They scan this with their camera, or tap Multiplayer and type the code.</p>${Net.inClaude?'<p>Here in Claude, share this artifact with them first.</p>':''}<p id="oNote" aria-live="polite"></p><button class="go" id="oCopy">Copy invite link</button><button id="oBack">Cancel</button>`);
 const qr=()=>{const q=qrcode(0,'M');q.addData(link);q.make();if($('#qr'))$('#qr').innerHTML=q.createSvgTag({cellSize:4,margin:8,scalable:true})};window.qrcode?qr():Net.loadLib('lib/qrcode.js').then(qr).catch(()=>{});
 $('#oCopy').onclick=()=>navigator.clipboard.writeText('Play me at Sunday Sixes! '+link).then(()=>note('Copied. Send it, then keep this screen open.'),()=>note('Could not copy. Read them the code instead.'));$('#oBack').onclick=()=>{lobbyOn=false;Net.close();closeDlg()};
 Net.open('host',code,{note:t=>note(t=='ready'?'Waiting for your friend…':t),data:fromGuest})}
const note=t=>{const e=$('#oNote');if(e)e.textContent=t};
function joinGame(code){mySid=Math.random().toString(36).slice(2,9);guestPick=null;asked=false;gRk=0;outQ.length=0;outN=0;Net.open('guest',code,{note,data:fromHost});try{history.replaceState(null,'','#join-'+code.toLowerCase())}catch(e){}}
function friendLeft(){if(!Net.on)return;Net.close();lobbyOn=false;if(G)quit();else show('menu');dialog('<h2>Your friend left</h2><p>The game has ended.</p><button class="go">Main menu</button>');$('#box .go').onclick=closeDlg}
function fromGuest(d){if(d.bye)return lobbyOn?note('Your friend left. Waiting…'):friendLeft();if(typeof d.sid!='string')return;if(d.sid!=inSid){inSid=d.sid;inAck=0}
 if(lobbyOn){note('Your friend is picking a team…');const h=d.hello;if(!h||!TEAMS[h.t]||![0,1,2].includes(h.k))return;let k=h.k;const mineK=kits(TEAMS[hostPick.t])[hostPick.k];if(cdist(kits(TEAMS[h.t])[k].body,mineK.body)<95)k=kits(TEAMS[h.t]).findIndex(q=>q.n==awayKit(TEAMS[h.t],mineK).n);lobbyOn=false;closeDlg();ME=0;begin(3,hostPick,{t:h.t,k});ME=0;return}
 if(!G||G.mode!=3)return;gRk=d.rk;const v=d.v;let sv=null;if(Array.isArray(v)&&isFinite(v[0])&&isFinite(v[1])){const m=Math.max(1,hyp(v[0],v[1]));sv=[v[0]/m,v[1]/m]}U[1].sv=sv;U[1].stop=!!d.stop;U[1].sp=!!d.sp;
 for(const e of Array.isArray(d.q)?d.q.slice(0,12):[])if(e[0]>inAck&&e[1]){inAck=e[0];if(G)act(1,e[1])}}
const KEY=['gid','st','t','q','clock','score','off','los','bx','down','fd','pc','pat','kick','kt','fg','run','thrown','crossed','tm','toss','ban','pz','fx','rk'],trim=v=>typeof v=='number'&&!Number.isInteger(v)?n2(v):v;
function pack(){const s={};for(const k of KEY)s[k]=trim(G[k]);if(G.toss)s.toss={...G.toss,u:n2(G.toss.u)};if(G.st=='final')s.stats=G.stats;s.tip=G.tp[1];s.ack=inAck;s.sid=inSid;const i=PLAYS.indexOf(G.off==1?G.play:G.dp);s.pl=i;const q=G.pend[1];if(q){const{cb,...o}=q;s.ask=o}s.c=P.indexOf(U[1].c);
 s.P=P.map(p=>[n2(p.x),n2(p.y),n2(p.a),n2(p.vx),n2(p.vy),(p.down>0?1:0)|(p.dive>0?2:0)|(p.stun>0?4:0),n2(p.stam),n2(p.jump>0?p.jump:0),p.pw||0]);
 const b=B;s.B={m:b.m,k:b.k,x:n2(b.x),y:n2(b.y),h:n2(b.h||0),i:P.indexOf(b.by),t:n2(b.t||0)};if(b.m=='air')Object.assign(s.B,{x0:n2(b.x0),y0:n2(b.y0),x1:n2(b.x1),y1:n2(b.y1),T:n2(b.T),pk:n2(b.pk)});
 if(gRk!=G.rk+'/'+G.gid)s.ro=P.map(p=>[p.t,p.role,p.slot,p.num,SK.indexOf(p.skin),n2(p.hx||0),n2(p.hy||0),p.t==1&&p.job||0,p.t==1&&p.path?p.path.map(w=>w.map(n2)):0]);return s}
function fromHost(d){if(d.bye)return friendLeft();
 if(d.lobby){if(asked)return;asked=true;closeDlg();const back=()=>{Net.bye();show('menu')};withTeam(a=>{guestPick=a;show('menu');dialog('<h2>Starting…</h2><p id="oNote"></p>')},back);return}
 const s=d.s;if(!s||!Array.isArray(s.P)||s.sid!=mySid)return;
 if(!G||G.gid!=s.gid){if(!TEAMS[s.tm?.[0]?.t]||!TEAMS[s.tm?.[1]?.t])return;closeDlg();ME=1;newGame(3,s.tm[0],s.tm[1]);P=[];G.rk=-1;cam.f=-1;for(const k in seen)delete seen[k];paused=false}
 const rk=G.rk;for(const k of KEY)if(s[k]!==undefined)G[k]=s[k];else if(k!='rk')G[k]=null;G.rk=rk;if(s.stats)G.stats=s.stats;G.tp[1]=s.tip;G.pend=[null,s.ask||null];while(outQ.length&&outQ[0][0]<=s.ack)outQ.shift();
 if(s.ro&&s.rk!=G.rk){P=s.ro.map((r,i)=>Object.assign(mk(r[0]?1:0,String(r[1]),s.P[i][0],s.P[i][1],r[2]),{num:r[3],skin:SK[r[4]]||SK[0],hx:r[5],hy:r[6],job:r[7]||null,path:r[8]||null}));G.rk=s.rk}
 G.play=G.dp=null;const pl=PLAYS[s.pl];if(pl)pl.j?G.dp=pl:G.play=pl;if(G.rk!=s.rk)return;
 s.P.forEach((q,i)=>{const p=P[i];if(!p)return;p.net=[q[0],q[1],q[2]];p.vx=q[3];p.vy=q[4];p.down=q[5]&1;p.dive=q[5]&2;p.stun=q[5]&4;p.stam=q[6];p.jump=+q[7]||0;p.pw=+q[8]||0});U[1].c=P[s.c]||null;const b=s.B,o=B;B={...b,by:P[b.i]||null};
 if(o.m=='air'&&b.m=='air'&&o.k==b.k&&o.x0==b.x0&&o.t>b.t&&o.t-b.t<.25)B.t=o.t*.85+b.t*.15}
/* between updates the guest glides everything along at its last known speed */
function mirror(dt){if(G.pz||lost())return;G.t+=dt;if(G.toss&&G.toss.win==null)G.toss.u=Math.min(1,G.toss.u+dt/3.4);
 for(const p of P){const n=p.net;if(!n)continue;const s=hyp(p.vx,p.vy);n[0]+=p.vx*dt;n[1]+=p.vy*dt;if(hyp(n[0]-p.x,n[1]-p.y)>5){p.x=n[0];p.y=n[1]}else{p.x+=p.vx*dt;p.y+=p.vy*dt;const q=1-Math.exp(-dt*13);p.x+=(n[0]-p.x)*q;p.y+=(n[1]-p.y)*q}if(p.jump>0)p.jump-=dt;face(p,n[2],dt*1.8);p.ph+=s*dt*2.1}
 if(B.m=='air'){B.t=Math.min(B.T,B.t+dt);const k=B.t/B.T;B.x=B.x0+(B.x1-B.x0)*k;B.y=B.y0+(B.y1-B.y0)*k;B.h=4*B.pk*k*(1-k)+.8*(1-k)}else if(B.by){B.x=B.by.x;B.y=B.by.y}}
let beat=0;setInterval(()=>{if(!Net.on)return;beat++;if(Net.role=='host'){if(lobbyOn)Net.send({lobby:1,n:beat});else if(G&&G.mode==3&&(live()||G.toss||beat%3==0))Net.send({s:pack(),n:beat})}
 else{const sv=U[1].sv;Net.send({n:beat,sid:mySid,hello:guestPick,v:G&&sv?sv.map(n2):null,stop:!O.coast,sp:!!U[1].sp,rk:G?G.rk+'/'+G.gid:'',q:outQ})}},50);
const invited=()=>{const c=/^#join-([a-z]{5})$/i.exec(location.hash);if(c&&!G)multi(c[1].toUpperCase())};addEventListener('hashchange',()=>{if(!Net.on)invited()});
/* touch: first drag becomes the stick wherever it starts, any quick touch is a tap */
const pts=new Map(),pos=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
cv.addEventListener('pointerdown',e=>{if(!G||paused)return;wake();e.preventDefault();const[x,y]=pos(e);try{cv.setPointerCapture(e.pointerId)}catch(_){}pts.set(e.pointerId,{x,y,t:performance.now()});if(!joy.on)Object.assign(joy,{on:true,show:false,id:e.pointerId,x,y,dx:0,dy:0})});
cv.addEventListener('pointermove',e=>{if(e.pointerId!=joy.id||!joy.on)return;const[x,y]=pos(e),dx=x-joy.x,dy=y-joy.y,m=hyp(dx,dy);if(!joy.show&&m<9)return;joy.show=true;const q=Math.min(1,m/42)/(m||1);joy.dx=dx*q;joy.dy=dy*q;if(m>70){joy.x=x-dx/m*70;joy.y=y-dy/m*70}});
const up=(e,ok)=>{const p=pts.get(e.pointerId);if(!p)return;pts.delete(e.pointerId);const[x,y]=pos(e),mine=e.pointerId==joy.id,moved=mine?joy.show:hyp(x-p.x,y-p.y)>16;if(mine)Object.assign(joy,{on:false,id:null,dx:0,dy:0,show:false});if(ok&&G&&!paused&&!moved&&performance.now()-p.t<400){const[a,b]=toW(x,y);cmd({k:'tap',x:+a.toFixed(1),y:+b.toFixed(1)})}};
cv.addEventListener('pointerup',e=>up(e,true));cv.addEventListener('pointercancel',e=>up(e,false));
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=1;if(k==' '&&G&&!paused&&!e.repeat&&!/BUTTON|INPUT/.test(document.activeElement.tagName)){e.preventDefault();cmd({k:G.st=='pre'&&mine(G.off)?'snap':'dive'})}});addEventListener('keydown',e=>{const k=e.key.toLowerCase(),c=G&&!paused&&myC();if(c&&k=='j'&&!e.repeat)cmd({k:lineman(c)?'push':'jump'})});addEventListener('keyup',e=>delete keys[e.key.toLowerCase()]);
document.addEventListener('visibilitychange',()=>{if(document.hidden){for(const k in keys)delete keys[k];if(G&&cur=='hud'&&$('#dlg').hidden)$('#pause').onclick()}});
size();apply();show('menu');const ro=new ResizeObserver(size);ro.observe($('#app'));document.fonts&&Promise.all(['400 20px "Alfa Slab One"','600 20px "Barlow Condensed"'].map(f=>document.fonts.load(f))).then(paintField).catch(()=>{});
let lt=performance.now();(function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,Math.max(0,(t-lt)/1000)||0);lt=t;if(AUTO)return;if(G){const u=U[mineT()];u.sv=paused?null:stick();u.stop=!O.coast;u.sp=!paused&&(sprint!=null||!!keys.shift);
  if(guest())mirror(dt);else if(!G.pz&&!(G.mode==3&&lost())){step(dt/2);if(G)step(dt/2)}}
 if(!G)return draw(dt);const want=G.toss?'toss':'hud';if(cur!=want){show(want);tk=''}
 if((G.st=='final')!=!!seen.fin){seen.fin=G.st=='final';if(seen.fin)finalUI();else closeDlg()}
 draw(G.pz?0:dt);news();prompts();if(G.toss)tossUI();hud(dt)})(lt);
invited();
if(location.hash=='#selftest'||window.SIXES_TEST)window.SS={pre:toPre,run:runAI,ready,sim(n){AUTO=true;const out=[];for(let i=0;i<n;i++){newGame(1,{t:i%32,k:0},{t:(i+7)%32,k:1});G.first=i%2;G.st='wait';kickoff(1-G.first);let s=0,stuck=0;while(G.st!='final'&&s++<200000)step(1/60);out.push({score:G.score,q:G.q,s:s/60|0,st:G.st,stats:G.stats});closeDlg()}AUTO=false;quit();return out},get G(){return G},get P(){return P},get B(){return B},get ctrl(){return myC()},PLAYS,DFORM,FORM,rel,U,cmd,Net,get ME(){return ME},toS,step,series,kickoff,patTry,begin:(m,a,b)=>{spinId++;newGame(m,a,b);G.st='wait'}};
}
