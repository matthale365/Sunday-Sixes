/* Sunday Sixes. The simulation only talks to the screen through G (state, prompts, sounds) and act(),
   so the same code serves one player, a shared phone, or a linked phone that just mirrors G. World units are yards: x 0..32 across, y 0..100 between goal lines (end zones reach -10 and 110).
   Team 0 always attacks +y, team 1 attacks -y. toS()/toW() are the only screen mapping, so a landscape
   version only has to change those two and the camera. */
{
const $=s=>document.querySelector(s),R=Math.random,rnd=(a,b)=>a+R()*(b-a),cl=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,TAU=Math.PI*2;
const n2=v=>Math.round(v*100)/100,pickOf=a=>a[R()*a.length|0],shuffle=a=>{a=[...a];for(let i=a.length;i>1;){const j=R()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};

const FW=32,INK='#20242c',CREAM='#f3ecd8',GOLD='#dfa93a',BRICK='#c5432c',R0=Math.round;
const rgb=h=>{const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255]},mix=(a,b,k)=>{const p=rgb(a),q=rgb(b);return'#'+p.map((v,i)=>R0(v+(q[i]-v)*k).toString(16).padStart(2,'0')).join('')};
const lum=h=>{const n=parseInt(h.slice(1),16);return(.3*(n>>16)+.59*(n>>8&255)+.11*(n&255))/255};
const cdist=(a,b)=>{const p=parseInt(a.slice(1),16),q=parseInt(b.slice(1),16);return hyp((p>>16)-(q>>16),(p>>8&255)-(q>>8&255),(p&255)-(q&255))};
const inkOn=c=>lum(c)>.5?INK:CREAM;
/* ---------- Teams. A kit is seven colours and a pattern; a team is a name, three kits, a skin tone and a running hand ---------- */
const PAL=['#f3ecd8','#b9bec4','#7d848e','#4a505c','#2a2d35','#8a5a34','#c9a877','#ecdcae','#8e2c2c','#c5432c','#ef7d5a','#e58fa8','#dd7a2e','#dfa93a','#f0d46a','#8a8f3c','#2f6b3c','#6fa553','#2a7f86','#7cc4bf','#8fc1d9','#4b78b0','#26406e','#5b3a8c'];
const PARTS=[['body','Jersey'],['trim','Second'],['hel','Helmet'],['str','Stripe'],['pants','Pants'],['glove','Gloves']],PATS=['Shoulders','Stripes','Panel','Yoke','Sash','Hoops'],KITN=['Home','Away','Alternate'],HEX=/^#[0-9a-f]{6}$/i;
/* build another jersey from one the player has made. v gives three different takes */
function suggest(k,to,v=0){const A=[k.body,k.hel,k.trim,k.pants,k.str].find(c=>lum(c)<.8)||k.trim,B=[k.trim,k.hel,k.pants,k.str,k.body].find(c=>cdist(c,A)>70)||mix(A,CREAM,.55),D='#2a2d35',p=n=>(k.pat+n)%4;v%=3;
 if(to==0)return{body:A,trim:B,hel:k.hel,str:k.str,pants:[CREAM,B,A][v],glove:B,pat:p(v)};
 if(to==1)return{body:CREAM,trim:A,hel:k.hel,str:k.str,pants:[A,CREAM,B][v],glove:A,pat:p(1+v)};
 if(v==0&&lum(B)>.8)v=1;if(v==1&&lum(A)<.25)v=2;const E=mix(A,INK,.38);
 return[{body:B,trim:A,hel:A,str:B,pants:B,glove:A,pat:p(2)},{body:D,trim:A,hel:D,str:A,pants:D,glove:A,pat:p(2)},{body:E,trim:lum(B)>.4?B:CREAM,hel:CREAM,str:A,pants:E,glove:CREAM,pat:p(3)}][v]}
const stock=pre=>([name,ab,body,trim,hel,str,pants,glove,pat,v],i)=>{const h={body,trim,hel,str,pants,glove,pat};return{id:pre+i,name,ab,kits:[h,suggest(h,1,v),suggest(h,2,v)],skin:-1,hand:'R'}};
const STOCK=[['Harbor Otters','HAR','#2a7f86','#ef7d5a','#f3ecd8','#2a7f86','#f3ecd8','#ef7d5a',0,0],['Dustwood Scorpions','DUS','#dfa93a','#8e2c2c','#8e2c2c','#dfa93a','#8e2c2c','#8e2c2c',1,1],['Frostlake Yetis','FRO','#8fc1d9','#26406e','#f3ecd8','#26406e','#26406e','#f3ecd8',2,2],['Plumfield Bats','PLU','#5b3a8c','#f0d46a','#2a2d35','#5b3a8c','#2a2d35','#f0d46a',3,0],['Redrock Roosters','RED','#c5432c','#f3ecd8','#c5432c','#dfa93a','#f3ecd8','#f3ecd8',1,1],['Mosswood Moose','MOS','#2f6b3c','#dd7a2e','#8a5a34','#dd7a2e','#c9a877','#dd7a2e',0,0]].map(stock('d'));const BONUS=[['Golden Geese','GEE','#dfa93a','#f3ecd8','#2a2d35','#dfa93a','#2a2d35','#f3ecd8',4,1],['Moonlit Owls','OWL','#26406e','#b9bec4','#2a2d35','#f0d46a','#b9bec4','#f0d46a',5,2]].map(stock('x'));
const cleanName=s=>String(s??'').replace(/[^\p{L}\p{N} .\-]/gu,'').replace(/\s+/g,' ').slice(0,18).trim();
const cleanKit=k=>{const o={};for(const[p]of PARTS)o[p]=HEX.test(k?.[p])?k[p].toLowerCase():CREAM;o.pat=[0,1,2,3,4,5].includes(k?.pat)?k.pat:0;return o};
const cleanTeam=t=>({id:String(t?.id??'').slice(0,24),name:cleanName(t?.name)||'My Team',kits:[0,1,2].map(i=>cleanKit(t?.kits?.[i])),skin:Number.isInteger(t?.skin)&&t.skin>=-1&&t.skin<6?t.skin:-1,hand:t?.hand=='L'?'L':'R',...(t?.ab?{ab:String(t.ab).replace(/[^A-Z0-9]/g,'').slice(0,3)}:{})});
/* what a game needs to know about one side: the team wearing one of its kits */
function side(t,k){const h=t.kits[0],c1=[h.body,h.trim,h.hel,h.pants].find(c=>lum(c)<.8)||h.body,c2=[h.trim,h.hel,h.str,h.pants,CREAM,INK].find(c=>cdist(c,c1)>60)||CREAM,w=t.name.split(' ').pop(),nick=t.name.length<9||w.length<3?t.name:w;
 return dress({name:t.name,nick,ab:t.ab||(q=>naughty(q.slice(0,3))?q[0]+(q.slice(3)+'XX').slice(0,2):q.slice(0,3))(nick.toUpperCase().replace(/[^\p{L}\p{N}]/gu,'')+'XXX'),c1,c2,c3:t.kits[2].body,skin:t.skin,hand:t.hand,kit:{...t.kits[k]}})}
function dress(s){s.kit.hand=s.hand;if(s.pk&2){s.kit.hel=GOLD;if(cdist(s.kit.str,GOLD)<60)s.kit.str=INK}s.kit.star=s.pk&1;s.kit.id=[...PARTS.map(p=>s.kit[p[0]]),s.kit.pat,s.hand,s.kit.star?'s':''].join('');s.seed=[...s.name].reduce((n,c)=>(n*31+c.codePointAt(0))%99991,7);return s}
const cleanCel=c=>Number.isInteger(c)&&c>=0&&c<CELS.length?c:0;
const cleanSide=e=>e&&dress({cel:cleanCel(e.cel),pk:e.pk&127,ti:cl(e.ti|0,0,99),name:kindName(cleanName(e.name)||'Team','Visitors'),nick:kindName(cleanName(e.nick)||'Team','Visitors'),ab:kindName(cleanName(e.ab).slice(0,3)||'TM','VIS'),c1:HEX.test(e.c1)?e.c1:BRICK,c2:HEX.test(e.c2)?e.c2:CREAM,c3:HEX.test(e.c3)?e.c3:INK,skin:Number.isInteger(e.skin)&&e.skin>=-1&&e.skin<6?e.skin:-1,hand:e.hand=='L'?'L':'R',kit:cleanKit(e.kit)});
const far=(t,kit)=>[0,1,2].sort((a,b)=>cdist(t.kits[b].body,kit.body)-cdist(t.kits[a].body,kit.body))[0];/* the kit easiest to tell apart from another */

/* ---------- Saved options ---------- */
const O={ver:0,qlen:1,diff:1,sound:1,coast:1,routes:1,side:0,pen:1,turf:0,ball:0,trail:1,sel:'d0',kit:0,teams:[],near:1,seen:0,picked:0,music:1,vs:70,vm:70,buzz:1,rep:1,cel:0,poff:[],car:{},sea:null,got:[]};
try{const v=JSON.parse(localStorage.getItem('sixes')||'{}');if(v.seen&&v.picked==null)v.picked=1;if(!v.ver&&v.qlen==2)v.qlen=1;delete v.num;if(v.team!=null){delete v.team;v.picked=v.kit=0}Object.assign(O,v);O.teams=(Array.isArray(O.teams)?O.teams:[]).map(cleanTeam)}catch(e){}O.ver=1;if(!O.car||typeof O.car!='object')O.car={};if(!Array.isArray(O.got))O.got=[];if(!Array.isArray(O.poff))O.poff=[];
/* career totals split two ways: carS season games, carR everything else. O.car stays the sum, which is what goals read.
   Games from before the split did not say which kind they were, so they count as regular */
if(!O.carS||typeof O.carS!='object')O.carS={};if(!O.carR||typeof O.carR!='object'){O.carR={...O.car};for(const k of['se','po','ti'])delete O.carR[k]}
if(!(+O.car.g>0))O.mv=1;/* mv: nothing from before the split is left to sort out */
/* ---------- Team name filter. Used on names typed here and on every name that arrives from another phone.
   The lists are stored ROT13 so nobody has to read them. BADS match anywhere in a word, BADW only as a whole word, so Peacocks is fine */
const r13=s=>s.replace(/[a-z]/g,c=>String.fromCharCode((c.charCodeAt(0)-84)%26+97)).split(' '),BADS=r13('shpx fuvg phag avtt snttbg sntbg uvgyre anmv chffl cravf intvan qvyqb juber fyhg ovgpu nffubyr nefrubyr onfgneq wvmm jnaxre ergneq genaa cbea obbo obyybpx cvff zvreqn craqrwb pnoeba fpurvff wvunq greebevfg fhvpvq zbyrfg crqbcuvy cnrqb vaprfg oybjwbo unaqwbo znfgheo pbpxfhpx zbgures rwnphy ubybpnhfg ylapu trabpvq xhxyhkxyna'),BADW=new Set(r13('xxx xvxr xvxrf fcvp fcvpf puvax puvaxf pbba pbbaf qlxr qlxrf phz phzf gvg gvgf gvggl gvggvrf nff nffrf nefr frk frkl nany nahf pbpx pbpxf qvpx qvpxf encr encrf encre encvfg encvfgf tbbx tbbxf cnxv cnxvf ubzb ubzbf snt sntf gjng gjngf jnax jnaxf ubr ubrf chgn chgb chgnf zreqr crqb crqbf xlf avt avtf penc qnza gheq cravf frzra ahqr ahqrf jrgonpx jrgonpxf ornare ornaref furznyr gneq gneqf arteb artebf vfvf fbqbzl betl')),
 LEET={0:'o',1:'i',3:'e',4:'a',5:'s',7:'t',8:'b',9:'g'},LOOK={а:'a',е:'e',о:'o',р:'p',с:'c',х:'x',у:'y',і:'i',к:'k',т:'t',н:'h',ѕ:'s'};
function naughty(name){const t=String(name??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[а-яіѕ]/g,c=>LOOK[c]||c).replace(/scunthorpe|shitake/g,'');
 const words=v=>{const w=v.split(' ').filter(Boolean),o=[];let run='';for(const x of[...w,'  ']){if(x.length==1)run+=x;else{if(run)o.push(run);run='';if(x.trim())o.push(x)}}return o};/* f u c k is read as one word */
 for(const sep of[' ',''])for(const one of['i','l']){const v=t.replace(/[.\-]+/g,sep).replace(/[0-9]/g,d=>d=='1'?one:LEET[d]||d);for(const w of words(v))for(const x of[w,w.replace(/(.)\1\1+/g,'$1$1'),w.replace(/(.)\1+/g,'$1')])if(BADW.has(x)||BADS.some(b=>x.includes(b)))return true}
 return false}
const kindName=(n,alt)=>naughty(n)?alt:n;
/* ---------- Career: totals from every finished game, goals, and what each goal unlocks ---------- */
const C=k=>+O.car[k]||0,yds=()=>C('py')+C('ry');
const GOALS=[['Win your first game',()=>C('w'),1,'ball',6],['Score 10 touchdowns',()=>C('td'),10,'cel',2],['Win 3 games in a row',()=>C('bs'),3,'trail',2],['Gain 1,000 yards',yds,1000,'turf',6],['Grab 10 interceptions',()=>C('pk'),10,'cel',3],['Get 5 sacks',()=>C('sk'),5,'pat',5],['Score 30 points in one game',()=>C('hi'),30,'ball',7],['Win without giving up a point',()=>C('so'),1,'ball',8],['Play an online game',()=>C('on'),1,'ball',9],['Finish a season',()=>C('se'),1,'pat',4],['Make the playoffs',()=>C('po'),1,'cel',4],['Win a championship',()=>C('ti'),1,'team',0],['Win a game on Legend',()=>C('lw'),1,'turf',7],['Score 25 touchdowns',()=>C('td'),25,'cel',5],['Win 25 games',()=>C('w'),25,'trail',3],['Gain 5,000 yards',yds,5000,'turf',8],['Win 3 championships',()=>C('ti'),3,'team',1],
 ['Score 3 touchdowns',()=>C('td'),3,'turf',2],['Play 3 games',()=>C('g'),3,'ball',2],['Win 2 games in a row',()=>C('bs'),2,'turf',4],['Pass for 300 yards',()=>C('py'),300,'ball',4],['Run for 200 yards',()=>C('ry'),200,'turf',3],['Grab 3 interceptions',()=>C('pk'),3,'turf',5],['Win 5 games',()=>C('w'),5,'ball',3],['Win 10 games',()=>C('w'),10,'ball',5],
 ['Score 5 touchdowns',()=>C('td'),5,'trail',5],['Get 3 shutouts',()=>C('so'),3,'trail',4],['Run for 1,000 yards',()=>C('ry'),1000,'trail',6],['Win 2 championships',()=>C('ti'),2,'trail',7],['Play 5 online games',()=>C('on'),5,'trail',8],
 ['Gain 40 yards on one play',()=>C('lg'),40,'cel',6],['Score 100 points',()=>C('pf'),100,'cel',7],['Play 10 games',()=>C('g'),10,'cel',8],['Pass for 2,000 yards',()=>C('py'),2000,'cel',9],['Get 15 sacks',()=>C('sk'),15,'cel',10],['Score 50 touchdowns',()=>C('td'),50,'cel',11],
 ['Win your first game',()=>C('w'),1,'slot',0],['Finish a season',()=>C('se'),1,'slot',1],...[1,2,3,4,5,7,10].map((n,i)=>[n>1?`Win ${n} championships`:'Win a championship',()=>C('ti'),n,'perk',i])].map(([t,v,n,k,i],id)=>({id,t,v,n,k,i}));
const doneG=g=>g.v()>=g.n,lockOf=(k,i)=>{const g=GOALS.find(g=>g.k==k&&g.i==i);return g&&!doneG(g)?g:null};
const prize=g=>({ball:()=>BALL[g.i][0]+' ball',turf:()=>TURF[g.i][0]+' field',trail:()=>TRAILS[g.i]+' ball trail',cel:()=>CELS[g.i]+' touchdown dance',pat:()=>PATS[g.i]+' jersey style',team:()=>BONUS[g.i].name,slot:()=>g.i?'More custom teams':'Your own custom team',perk:()=>PERKS[g.i][0]})[g.k]();
/* players from before the unlock steps are not told about team slots they already earned */
for(const g of GOALS)if(g.k=='slot'&&doneG(g)&&!O.got.includes(g.id))O.got.push(g.id);
/* what championships add to your team. Friends see them online too. Each can be switched off in Customize */
const PERKS=[['Champion stars','A star on each shoulder, and one on the scoreboard for every title up to five'],['Gold helmets','For your whole team'],['Midfield trophy','Painted on the 50-yard line'],['Gold confetti','Twice as much after your touchdowns'],['Crown','Your scorer wears it while he celebrates'],['Gold end zone','Your end of the field'],['Sparkle','Follows whoever has the ball for you']];
const has=(t,i)=>!!(t&&t.pk>>i&1),champ=s=>dress({...s,cel:O.cel,...myPerks(),kit:{...s.kit}}),myPerks=()=>({pk:PERKS.reduce((m,p,i)=>m|(lockOf('perk',i)||O.poff.includes(i)?0:1<<i),0),ti:C('ti')});
/* custom teams: none until a first win, one until a finished season, then twenty */
const teamRoom=()=>lockOf('slot',0)?0:lockOf('slot',1)?1:20,teamLock=()=>O.teams.length>=teamRoom()?lockOf('slot',0)||lockOf('slot',1):null;
/* goals reached since last time, so each is announced once */
function freshGoals(){const f=GOALS.filter(g=>doneG(g)&&!O.got.includes(g.id));O.got.push(...f.map(g=>g.id));return f}
const save=()=>{try{localStorage.setItem('sixes',JSON.stringify(O))}catch(e){}};
const TURF=[['Grass','#5d9a4e','#52903f'],['Night','#40705a','#386450'],['Snow','#dde4e0','#cfd9d6'],['Mud','#957f50','#887246'],['Blue','#4a76a0','#426b93'],['Clay','#b5694a','#a75f42'],['Beach','#dcc48e','#d1b77e','#8a5a34'],['Moon','#8d929c','#838893'],['Dusk','#6b5a86','#624f7c']].map((t,i)=>t[3]?t:[...t,i==2?'#4a7399':CREAM]),BALL=[['Leather','#9a5630',CREAM],['White','#ece6d6',BRICK],['Pink','#d87a96',CREAM],['Midnight','#2f3a56','#dfa93a'],['Mint','#7cc4bf','#26406e'],['Gold','#dfa93a','#2a2d35'],['Lime','#a9c24a','#2f6b3c'],['Ember','#3a2a2a','#ef7d5a'],['Frost','#cfe6ea','#4b78b0'],['Grape','#5b3a8c','#f0d46a']],TRAILS=['Off','Chalk','Comet','Rainbow','Ice','Team colors','Smoke','Sparkle','Bubbles'],CELS=['Spike','Spin','Backflip','Robot','Moonwalk','Worm','Sprinkler','Cartwheel','Victory lap','Ball toss','Windmill','Pogo'];let fontsIn=0;

/* ---------- Playbooks. Offsets are [sideways, downfield] from each player's start ---------- */
/* Five a side. Slots: 0,1 linemen, 2 left receiver, 3 right receiver, 4 quarterback. On plays marked bk the right receiver
   lines up behind the quarterback as the running back: every run, and a few passes so the look can be a bluff */
const FORM=[['OL',-1.5,-.9],['OL',1.5,-.9],['WR',-12,-.7],['WR',12,-.7],['QB',0,-5.6]],BACK=['WR',3,-6.2],form=(p,i)=>i==3&&p.bk?BACK:FORM[i];
const PASS=[
 {n:'Slants',a:[[0,3],[8,11],[12,15]],b:[[0,3],[-8,11],[-12,15]]},
 {n:'Go long',a:[[0,40]],b:[[0,40]]},
 {n:'Curls',a:[[0,12],[2,9.5]],b:[[0,8],[-2,5.5]]},
 {n:'Crossers',a:[[0,5],[20,9]],b:[[0,10],[-20,14]]},
 {n:'Post corner',a:[[0,11],[8,28]],b:[[-3,9],[2,22]]},
 {n:'Outs',a:[[3,1],[3,9],[-3,9.5]],b:[[-3,1],[-3,5],[3,5.5]]},
 {n:'Stop and go',a:[[0,8],[.4,6.5],[0,34]],b:[[0,5],[-9,6]]},
 {n:'Play fake',bk:1,a:[[0,11],[9,27]],b:[[4,3],[8,8],[9,13]]},
 {n:'Wheel',bk:1,a:[[0,6],[10,8]],b:[[8,5],[9,14],[9,36]]},
 {n:'Back screen',bk:1,a:[[0,30]],b:[[6,1.2],[8,2]]}];
const RUNS=[
 {n:'Up the gut',b:[[-2.6,3],[-3,8],[-3,28]]},
 {n:'Sweep right',b:[[5,1],[8,7],[8,28]]},
 {n:'Sweep left',b:[[-8,1.5],[-12,7],[-12,28]]},
 {n:'Off tackle',b:[[1,3],[1.6,8],[4,28]]},
 {n:'Counter',b:[[2,1],[-5,6],[-7,28]]}].map(p=>({...p,run:1,bk:1}));
/* defense slots: 0,1 linemen, 2,3 corners, 4 safety. f moves the last three before the snap, so each look can be read:
   corners pulled in are linebackers, a man walked up to the line is coming */
const DFORM=[['DL',-1.7,1.3],['DL',1.7,1.3],['CB',-12,5.5],['CB',12,5.5],['S',0,13]],dform=(p,i)=>p.f&&p.f[i-2]?[DFORM[i][0],...p.f[i-2]]:DFORM[i];
const z=(u,v)=>['z',u,v],r='r';
const DEFS=[
 {n:'Man lock',d:'Cover everyone',j:[r,r,'m2','m3',z(0,15)]},
 {n:'Short zone',d:'Stops quick throws',j:[r,r,z(-9,6),z(9,6),z(0,12)],f:[[-9,6],[9,6],[0,12]]},
 {n:'Deep shell',d:'Stops the bomb',j:[r,r,z(-9,15),z(9,15),z(0,20)],f:[[-10,11],[10,11],[0,17]],deep:1},
 {n:'Stack the box',d:'Corners move in',j:[r,r,z(-4,3.5),z(4,3.5),z(0,14)],f:[[-4,4],[4,4],[0,14]],box:1},
 {n:'One in',d:'One corner helps inside',j:[r,r,z(0,4.5),'m3','m2'],f:[[-1,5],0,[-7,11]]},
 {n:'Corner blitz',d:'Leaves a man open',j:[r,r,r,'m3',z(-7,11)],f:[[-4.5,2.6],0,[-5,11]]},
 {n:'Safety blitz',d:'Nobody deep',j:[r,r,z(-9,6),z(9,6),r],f:[[-10,6],[10,6],[0,4.5]]}];
const SPD={OL:5.4,DL:6,LB:7,CB:8.1,S:8.2,WR:8,QB:6.9},SK=['#f0c7a0','#dba77a','#c98d5f','#a96f45','#8d5a37','#5d3822'];

/* ---------- Pixel art. Everything is drawn on a screen 204 pixels wide (6 to a yard) and scaled up ---------- */
const cv=$('#stage'),cx=cv.getContext('2d',{alpha:false});let W=204,H=408,W0=204,H0=408,S=6,JK=.52,field=null,fkey='';
const cam={y:50,sy:50,an:.6,f:1},PAD=36,FP=204+PAD*2;/* PAD: sideline art either side, seen when zoomed out */
/* The game is always shown at one zoom, VIEW. The canvas holds K real pixels per art pixel: the art stays chunky, but
   anything that moves can sit between art pixels, so scrolling and running glide. at() is that finer rounding. */
let K=3;const VIEW=1.16,at=(g,v)=>g===cx?Math.round(v*K)/K:R0(v),base=()=>cx.setTransform(K,0,0,K,0,0);
function view(z){const w=R0(204*z/4)*4;if(w==W&&cv.width==W*K)return;W=w;H=R0(H0*w/204);cv.width=W*K;cv.height=H*K;JK=W/(cv.clientWidth||390);cx.imageSmoothingEnabled=false}
const toS=(x,y)=>cam.f>0?[(x+1)*S+(W-W0)/2,H*cam.an-(y-cam.y)*S]:[(FW+1-x)*S+(W-W0)/2,H*cam.an+(y-cam.y)*S];
const toW=(a,b)=>cam.f>0?[(a-(W-W0)/2)/S-1,cam.y-(b-H*cam.an)/S]:[FW+1-(a-(W-W0)/2)/S,cam.y+(b-H*cam.an)/S];
const cvs=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,R0(w));c.height=Math.max(1,R0(h));const g=c.getContext('2d',{willReadFrequently:w<200});g.imageSmoothingEnabled=false;return[c,g]};
const box=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(at(g,x),at(g,y),R0(w),R0(h))};
const disc=(g,x,y,rx,ry,c)=>{g.fillStyle=c;const X=at(g,x),Y=at(g,y);for(let d=-ry+.5;d<ry;d++){const w=rx*Math.sqrt(Math.max(0,1-d*d/ry/ry));if(w>=.5)g.fillRect(X-R0(w),Y+R0(d-.5),R0(w*2),1)}};
const ring=(g,x,y,r,c,th=1,f=1)=>{g.fillStyle=c;const X=at(g,x),Y=at(g,y),n=Math.ceil(r*8);let l='';for(let i=0;i<=n*f;i++){const a=-Math.PI/2+i/n*TAU,p=R0(Math.cos(a)*r-th/2),q=R0(Math.sin(a)*r-th/2),k=p+','+q;if(k!=l)g.fillRect(X+p,Y+q,th,th);l=k}};
const line=(g,a,b,c,th=1,on=0,off=0,ph=0)=>{g.fillStyle=c;const X=at(g,a[0]),Y=at(g,a[1]),dx=b[0]-a[0],dy=b[1]-a[1],n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy)))||1;for(let i=0;i<=n;i++)if(!on||(i+ph)%(on+off)<on)g.fillRect(X+R0(dx*i/n-th/2),Y+R0(dy*i/n-th/2),th,th);return n+ph};
function arrow(g,pts,c,th=1,on=0,off=0){let ph=0;for(let i=1;i<pts.length;i++)ph=line(g,pts[i-1],pts[i],c,th,on,off,ph);const b=pts[pts.length-1],a=pts[pts.length-2],t=Math.atan2(b[1]-a[1],b[0]-a[0]),q=2.6+th*1.6;for(const s of[2.45,-2.45])line(g,b,[b[0]+Math.cos(t+s)*q,b[1]+Math.sin(t+s)*q],c,th+(on?1:0))}
/* snap a drawing to a fixed set of colours with hard edges */
function crisp(c,g,pal,cut=110){const d=g.getImageData(0,0,c.width,c.height),a=d.data,L=pal.map(rgb);for(let i=0;i<a.length;i+=4){if(a[i+3]<cut){a[i+3]=0;continue}let b=0,m=1e9;for(let j=0;j<L.length;j++){const p=L[j],e=(a[i]-p[0])**2+(a[i+1]-p[1])**2+(a[i+2]-p[2])**2;if(e<m){m=e;b=j}}a[i]=L[b][0];a[i+1]=L[b][1];a[i+2]=L[b][2];a[i+3]=255}g.putImageData(d,0,0);return c}
function words(s,px,col,font='Jersey 25'){const[t,q]=cvs(10,10);q.font=`${px}px "${font}",monospace`;const w=q.measureText(s).width+4,[c,g]=cvs(w,px*1.1);g.font=q.font;g.fillStyle=col;g.textBaseline='middle';g.fillText(s,2,px*.55);return crisp(c,g,[col],120)}
function size(){const b=$('#app').getBoundingClientRect();if(!b.width)return;W=W0;JK=W/b.width;H=H0=R0(b.height*JK);cv.width=W*K;cv.height=H*K;sceneKey='';if(!field)paintField()}
function paintField(){
 const k=[O.turf,cam.f,G&&G.tm&&G.tm.map(t=>t.name+t.c1+t.kit.id+t.pk).join(),fontsIn,fans()].join();if(field&&k==fkey)return;fkey=k;
 const t=TURF[O.turf],ln=t[3],W=FP,[c,g]=cvs(W,140*S),Y=y=>(120-y)*S,X=x=>(x+1)*S+PAD;field=c;
 for(let i=0;i<28;i++)box(g,0,i*5*S,W,5*S,i%2?t[1]:t[2]);
 const sp=[mix(t[1],'#ffffff',.13),mix(t[2],INK,.13)];for(let i=0;i<1500;i++)box(g,R()*W,R()*140*S,1,R()<.5?1:2,sp[i%2]);
 const ez=(y,tm)=>{const a=tm,gold=has(a,5),col=gold?GOLD:a?a.c1:BRICK,top=Y(y);box(g,X(0),top,FW*S,10*S,col);const dk=mix(col,INK,.14);for(let q=0;q<10*S;q++)for(let x=(q%16);x<FW*S;x+=16)if((q>>1)%2==0||1)box(g,X(0)+x,top+q,4,1,dk);
  if(gold)for(let i=0;i<34;i++){const x=X(0)+8+(i*37)%(FW*S-16),y=top+5+(i*23)%(10*S-10);box(g,x-1,y,3,1,'#fff3c4');box(g,x,y-1,1,3,'#fff3c4')}
  const f=inkOn(col),s=(a?a.nick:'Sixes').toUpperCase();let px=54,w=words(s,px,f);if(w.width>FW*S-12)w=words(s,px=Math.floor(px*(FW*S-12)/w.width),f);const sh=words(s,px,mix(col,INK,.55));g.save();g.translate(W/2,top+5*S);if(cam.f<0)g.rotate(Math.PI);g.drawImage(sh,R0(-w.width/2)+2,R0(-w.height/2)+2);g.drawImage(w,R0(-w.width/2),R0(-w.height/2));g.restore()};
 ez(110,G&&G.tm?G.tm[1]:null);ez(0,G&&G.tm?G.tm[0]:null);
 for(let y=0;y<=100;y+=5)box(g,X(0),Y(y)-(y%100?0:1),FW*S,y%100?1:3,ln);
 for(let y=1;y<100;y++)if(y%5)for(const x of[.4,10.6,20.6,30.8])box(g,X(x),Y(y),4,1,ln);
 box(g,PAD,Y(111),S,122*S,ln);box(g,X(FW),Y(111),S,122*S,ln);box(g,PAD,Y(111),204,S,ln);box(g,PAD,Y(-10),204,S,ln);
 for(const q of[0,1]){const x=q?W-PAD:0,k=G&&G.kit&&G.kit[q],e=q?x:PAD-1;box(g,x,Y(111),PAD,122*S,mix(t[2],INK,.22));for(let y=-10;y<110;y+=5)box(g,x,Y(y)-1,PAD,1,mix(t[2],INK,.32));box(g,e,Y(111),1,122*S,mix(t[2],INK,.4));
  if(k)for(const m of[34,66])for(let i=-6;i<7;i++){const bx=q?x+19:PAD-23,by=Y(m)+i*8;box(g,bx,by-4,5,9,'#8b8f96');box(g,bx+(q?4:0),by-4,1,9,'#5f646d');if((i*7+m)%5){const px=bx+(q?-6:6);disc(g,px+2.5,by+.5,4,4,INK);disc(g,px+2.5,by+.5,3,3,k.body);box(g,px+1,by-1,3,3,k.hel)}}}
 {const q=G&&G.tm&&G.tm.find(t=>has(t,2));if(q){g.save();g.translate(W/2,Y(50));if(cam.f<0)g.rotate(Math.PI);disc(g,0,0,35,35,INK);disc(g,0,0,33,33,GOLD);disc(g,0,0,30,30,q.c1);cup(g,0,-28);g.restore()}}
 for(let y=10;y<100;y+=10)for(const s of[0,1]){const w=words(String(y>50?100-y:y).split('').join(' '),25,ln,'Jersey 10');g.save();g.globalAlpha=.8;g.translate(s?X(FW-4):X(4),Y(y));g.rotate(s?-Math.PI/2:Math.PI/2);g.drawImage(w,R0(-w.width/2),R0(-w.height/2));g.restore()}
 for(const[a,t]of[[120,1],[-11,0]]){g.save();g.translate(0,Y(a));stands(g,0,W,9*S,null,G&&G.tm?G.tm[ME]:myTeam(),G&&G.tm?G.tm[t]:null);g.restore()}
 for(const y of[110.6,-10.6]){box(g,X(11),Y(y)+2,10*S,2,'rgba(32,36,44,.35)');box(g,X(11),Y(y)-1,10*S,2,GOLD);for(const x of[11,21])box(g,X(x)-2,Y(y)-2,4,4,'#f6d888')}
}
/* rows of seats, filled to this game's crowd size. t (seconds) makes them bounce; without it they are painted once */
/* how full the stands are, 20 to 100. Drawn from the game's own number, so every game differs and both phones agree */
const fans=()=>G&&G.gid?20+G.gid%81:85;
function stands(g,y0,w,h,t,you,end){const C=CROWD,full=fans();box(g,0,y0,w,h,'#39404c');for(let r=0;r*6<h;r++){box(g,0,y0+r*6+5,w,1,'#2b313b');for(let x=1,i=0;x<w;x+=5,i++){const q=(i*7919+r*104729+i*r*31)%997;if(q%100<full){const j=t!=null&&(q+Math.floor(t*3))%7==0?1:0;box(g,x,y0+r*6+2-j,3,3,C[q%C.length]);box(g,x+(q%2),y0+r*6-j,2,2,SK[q%6])}else box(g,x,y0+r*6+2,3,2,'#4c5564')}}}
const CROWD=['#e8dfc6',BRICK,GOLD,'#4b6f96','#7d5a82','#2f3540','#f3ecd8','#5d8a78'];
/* a player seen from above. The shape is drawn once per pose, snapped to the kit's colours, then reused */
const baked=new Map();
function pose(k,s,a,o){
 const sw=o.down?0:Math.sin(o.ph||0),lay=o.down||o.dive,n=Math.ceil(s*2.1),[c,g]=cvs(n*2,n*2),ol=INK,ln=Math.max(.1,1/s),dk=c=>mix(c,INK,.26);
 g.translate(n,n);g.rotate(a);g.scale(s,s);g.lineCap='round';g.lineJoin='round';g.lineWidth=ln;g.strokeStyle=ol;
 for(const d of[-1,1]){const f=lay?.95:-sw*d*.7+.12;g.fillStyle=k.pants;g.beginPath();g.ellipse(d*.38,f,.3,lay?.7:.52,0,0,TAU);g.fill();g.stroke();g.fillStyle=ol;g.beginPath();g.ellipse(d*.38,f+(lay?.62:-.4),.22,.24,0,0,TAU);g.fill()}
 const hd=k.hand=='L'?-1:1;for(const d of[-1,1]){const tuck=o.ball&&d==hd,f=lay?-1.25:tuck?-.35:sw*d*.6-.32,ex=lay?.55:tuck?.62:1;g.strokeStyle=ol;g.lineWidth=.36+ln*2;g.beginPath();g.moveTo(d*.95,.02);g.lineTo(d*ex,f);g.stroke();g.strokeStyle=o.skin||SK[1];g.lineWidth=.36;g.beginPath();g.moveTo(d*.95,.02);g.lineTo(d*ex,f);g.stroke();g.fillStyle=k.glove||k.trim;g.beginPath();g.arc(d*ex,f,.2,0,TAU);g.fill()}
 g.lineWidth=ln*1.3;g.strokeStyle=ol;const body=()=>{g.beginPath();g.moveTo(-.75,-.5);g.quadraticCurveTo(0,-.62,.75,-.5);g.quadraticCurveTo(1.28,-.38,1.2,.12);g.quadraticCurveTo(1.05,.5,.62,.5);g.quadraticCurveTo(0,.72,-.62,.5);g.quadraticCurveTo(-1.05,.5,-1.2,.12);g.quadraticCurveTo(-1.28,-.38,-.75,-.5);g.closePath()};
 body();g.fillStyle=k.body;g.fill();g.save();body();g.clip();g.fillStyle=k.trim;
 if(k.pat==0){g.fillRect(-1.4,-1,.54,2);g.fillRect(.86,-1,.54,2)}else if(k.pat==1)for(const d of[-1,1])g.fillRect(d*.86-.1,-1,.2,2);else if(k.pat==2)g.fillRect(-.6,-1,1.2,2);else if(k.pat==4){g.beginPath();g.moveTo(-1.3,-.75);g.lineTo(-.55,-.75);g.lineTo(1.3,.75);g.lineTo(.55,.75);g.closePath();g.fill()}else if(k.pat==5)for(const y of[-.62,-.02])g.fillRect(-1.4,y,2.8,.27);else{g.beginPath();g.arc(0,-.1,.74,0,TAU);g.fill()}
 if(k.pat!=9){g.fillStyle=dk(k.body);g.fillRect(-1.4,.26,2.8,.6)}g.restore();body();g.stroke();
 if(o.ball){g.save();g.translate(.66*hd,-.46);g.rotate(.35*hd);g.fillStyle=BALL[O.ball][1];g.beginPath();g.ellipse(0,0,.36,.52,0,0,TAU);g.fill();g.lineWidth=ln;g.stroke();g.fillStyle=CREAM;g.fillRect(-.07,-.24,.14,.48);g.restore()}
 const hy=lay?-.72:-.2;if(!k.cap){g.strokeStyle='#cfd2cc';g.lineWidth=Math.max(.14,ln);g.beginPath();g.arc(0,hy-.12,.6,-2.45,-.7);g.stroke()}
 g.strokeStyle=ol;g.lineWidth=ln*1.2;g.fillStyle=k.hel;g.beginPath();g.ellipse(0,hy,k.cap?.33:.54,k.cap?.36:.6,0,0,TAU);g.fill();g.stroke();g.fillStyle=k.str;const w=Math.max(.17,1.4/s);if(!k.cap)g.fillRect(-w/2,hy-.54,w,1.08);
 g.rotate(-a);const hx=Math.sin(a)*-hy,hz=-Math.cos(a)*-hy;g.fillStyle=mix(k.hel,'#ffffff',.55);g.fillRect(hx-.3,hz-.36,Math.max(.16,1/s),Math.max(.14,1/s));
 crisp(c,g,[k.body,dk(k.body),k.glove||k.trim,k.trim,k.hel,mix(k.hel,'#ffffff',.55),k.str,k.pants,o.skin||SK[1],ol,'#cfd2cc',BALL[O.ball][1],CREAM]);
 if(k.pat==9){const d=g.getImageData(0,0,c.width,c.height),q=d.data,ca=Math.cos(-a),sa=Math.sin(-a),B=rgb(k.body),I=rgb(INK),hw=lay?-.72:-.2;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;if(!q[i+3]||q[i]!=B[0]||q[i+1]!=B[1])continue;const u=(x+.5-n),v=(y+.5-n),lx=u*ca-v*sa,ly=(u*sa+v*ca)/s;if(ly<-.62||ly>.62||Math.abs(lx)>1.25*s||hyp(lx/s,ly-hw)<.36)continue;if(((Math.floor(lx+100)%4)+4)%4<2){q[i]=I[0];q[i+1]=I[1];q[i+2]=I[2]}}g.putImageData(d,0,0)}
 if(k.star){const D=s>15?2:1,ca=Math.cos(a),sa=Math.sin(a);for(const d of[-1,1]){const lx=d*.86*s,ly=-.04*s,X=R0(n+lx*ca-ly*sa),Y=R0(n+lx*sa+ly*ca);g.setTransform(1,0,0,1,0,0);g.fillStyle=INK;g.fillRect(X-2*D,Y-D,4*D+D,3*D);g.fillRect(X-D,Y-2*D,3*D,5*D);g.fillStyle='#ffd75e';g.fillRect(X-D,Y,3*D,D);g.fillRect(X,Y-D,D,3*D)}}
 if(o.num!=null){const t=String(o.num),D=s>17?2:1,wd=t.length*4*D-D,x0=n-R0(wd/2),y0=n+R0(s*.4);const px=(f,p)=>{g.setTransform(1,0,0,1,0,0);g.fillStyle=f;[...t].forEach((q,i)=>[...DIG[q]].forEach((b,j)=>{if(b=='1')g.fillRect(x0+(i*4+j%3)*D-p,y0+(j/3|0)*D-p,D+p*2,D+p*2)}))};px(ol,1);px(CREAM,0)}
 return c}

const REFK={id:'ref',body:CREAM,trim:CREAM,hel:'#ffffff',str:INK,pants:'#3a404b',pat:9,cap:1};
const DIG=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001010010010','111101111101111','111101111001111'];
const TURN=24;function getPose(k,z,ai,sw,o){const id=[k.id,z,ai,sw,o.down||o.dive?1:0,o.ball?1+O.ball:0,o.skin,o.num].join();let c=baked.get(id);if(!c){if(baked.size>4200)baked.clear();c=pose(k,z,ai/TURN*TAU,{...o,ph:Math.asin(sw/2)});baked.set(id,c)}return c}
let todo=[];/* paint the poses a game will need during the coin toss and huddles, so no frame has to stop for one */
function plan(){if(baked.size>2400)baked.clear();todo=[];const z=R0(S*1.24*4)/4;for(const ball of[0,1])for(const k of G.kit)for(const skin of(G.tm[G.kit.indexOf(k)].skin>=0?[SK[G.tm[G.kit.indexOf(k)].skin]]:SK))for(let a=0;a<TURN;a++)for(let w=-2;w<3;w++)todo.push([k,z,a,w,{skin,ball:!!ball}])}
/* a phone that cannot keep up gets coarser in-between steps, never a choppy game. Changed only between plays */
let slow=0,seenF=0;function pace(ms){if(document.hidden||ms>200)return;seenF++;if(ms>21)slow++;if(seenF>=150){if(slow>30&&K>1)pace.drop=1;seenF=slow=0}if(pace.drop&&!live()){pace.drop=0;K--}}
function prepare(){const t=performance.now();while(todo.length&&performance.now()-t<3)getPose(...todo.shift())}
function sprite(g,x,y,a,s,k,o={}){
 const up=o.lift||0,z=R0(s*(1+R0(up*3)/3*.26)*4)/4,ai=((R0(a/TAU*TURN)%TURN)+TURN)%TURN,c=getPose(k,z,ai,o.down?0:R0(Math.sin(o.ph||0)*2),o);
 disc(g,x+s*(.22+up*.9),y+s*(.34+up*1.1),s*1.1,s*.8,'rgba(24,30,34,.32)');g.drawImage(c,at(g,x)-c.width/2,at(g,y-s*up*.5)-c.height/2)}
function ball(g,x,y,s,a){const r=Math.max(2,R0(s*2)/2),A=16,ai=((R0(a/TAU*A)%A)+A)%A,id='b'+[r,ai,O.ball].join();let c=baked.get(id);if(!c){const n=Math.ceil(r*1.7)+1,col=BALL[O.ball][1],lt=mix(col,'#ffffff',.25),dk=mix(col,INK,.35);let q;[c,q]=cvs(n*2,n*2);q.translate(n,n);q.rotate(ai/A*TAU);
  const sh=k=>{q.beginPath();q.moveTo(0,-r*1.45*k);q.quadraticCurveTo(r*1.35*k,0,0,r*1.45*k);q.quadraticCurveTo(-r*1.35*k,0,0,-r*1.45*k);q.closePath()};sh(1);q.fillStyle=col;q.fill();if(r>5){q.save();sh(1);q.clip();q.fillStyle=dk;q.fillRect(r*.22,-r*2,r,r*4);q.fillStyle=lt;q.fillRect(-r*.5,-r*.7,r*.13,r*1.1);q.fillStyle=BALL[O.ball][2];q.fillRect(-r,-r*.95,r*2,r*.2);q.fillRect(-r,r*.75,r*2,r*.2);q.restore()}
  sh(1);q.strokeStyle=INK;q.lineWidth=Math.max(1,r*.13);q.stroke();q.fillStyle=BALL[O.ball][2];const w=Math.max(1,r*.13);q.fillRect(-w/2,-r*.5,w,r);if(r>3)for(const t of[-.38,-.13,.13,.38])q.fillRect(-r*.26,t*r-w/2,r*.52,w);crisp(c,q,[col,lt,dk,INK,BALL[O.ball][2]],100);baked.set(id,c)}
 g.drawImage(c,at(g,x)-c.width/2,at(g,y)-c.height/2)}

/* ---------- Sound ---------- */
let AC;const wake=()=>{if((O.sound||O.music)&&!AC)try{AC=new(window.AudioContext||webkitAudioContext)}catch(e){}if(AC&&AC.state=='suspended')AC.resume().catch(()=>{})};
const VOL=v=>(cl(+v||0,0,100)/70)**1.5;let mix2=null;
function faders(){if(mix2&&mix2.ac==AC)return mix2;const lim=AC.createDynamicsCompressor(),fx=AC.createGain(),mu=AC.createGain();lim.threshold.value=-8;lim.knee.value=4;lim.ratio.value=14;lim.attack.value=.002;lim.release.value=.12;fx.connect(lim);mu.connect(lim);lim.connect(AC.destination);mix2={ac:AC,fx,mu};setVol();return mix2}
function setVol(){if(!mix2)return;mix2.fx.gain.value=VOL(O.vs);mix2.mu.gain.value=VOL(O.vm)}
function tone(f,d,type='square',v=.05,to=f,at=0){if(!O.sound||!AC||AUTO)return;const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();g.gain.value=0;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g).connect(faders().fx);o.start(t);o.stop(t+d)}
function hiss(d,v,f){if(!O.sound||!AC||AUTO)return;const n=AC.sampleRate*d|0,b=AC.createBuffer(1,n,AC.sampleRate),q=b.getChannelData(0);for(let i=0;i<n;i++)q[i]=(R()*2-1)*Math.sin(Math.PI*Math.min(1,i/n*1.02));const s=AC.createBufferSource(),l=AC.createBiquadFilter(),g=AC.createGain();g.gain.value=0;s.buffer=b;l.type='bandpass';l.frequency.value=f;l.Q.value=.6;g.gain.value=v;s.connect(l).connect(g).connect(faders().fx);s.start()}
const sfx={flag(){tone(900,.12,'triangle',.12,1500);hiss(.12,.15,2600)},whistle(){for(let i=0;i<7;i++)tone(2300+(i%2)*170,.05,'square',.025,2300,i*.045)},hit(){tone(130,.14,'triangle',.3,45);hiss(.1,.4,500)},kick(){tone(210,.13,'triangle',.35,60)},pass(){hiss(.2,.22,1700)},grab(){tone(420,.06,'triangle',.2,300)},dive(){tone(260,.12,'triangle',.12,120)},jump(){tone(240,.2,'triangle',.16,520)},push(){tone(150,.06,'triangle',.22,90);hiss(.05,.2,400)},cheer(){if(fans())hiss(1.8,.08+fans()/240,950)},click(){tone(600,.03,'square',.03)}};

/* ---------- Music. Two original loops played by three little voices and a noise drum, scheduled just ahead of the clock.
   Notes are MIDI numbers, one per eighth note, 0 is a rest ---------- */
const SONGS={
 menu:{bpm:116,vol:1,wave:'square',
  lead:[76,0,79,76,72,0,74,76, 77,0,81,77,72,0,77,0, 76,0,79,84,79,0,76,72, 74,0,79,77,74,0,71,0, 69,72,76,0,81,0,79,76, 77,0,81,0,79,77,76,77, 79,0,83,79,74,0,77,74, 72,0,76,79,84,0,0,0,
        0,0,67,72,76,72,67,0, 0,0,69,72,77,72,69,0, 0,0,69,72,76,72,69,0, 0,0,67,71,74,71,79,0, 81,0,79,76,72,0,76,0, 77,0,76,74,72,0,69,0, 71,74,79,0,77,0,74,71, 72,0,67,0,72,0,0,0],
  root:[48,53,48,55,45,53,55,48, 48,53,45,55,45,53,55,48],bass:[0,-1,12,0,7,-1,12,7],kick:[1,0,0,0,1,0,1,0],snare:[0,0,1,0,0,0,1,0],chord:1},
 game:{bpm:98,vol:.62,wave:'triangle',
  lead:[0,0,0,0,0,0,0,0, 0,0,76,0,74,0,72,0, 0,0,0,0,0,0,0,0, 0,0,71,0,72,0,74,0, 0,0,0,0,69,0,72,0, 76,0,0,74,0,0,72,0, 0,0,0,0,65,0,69,0, 71,0,0,72,0,0,68,0],
  root:[45,45,43,43,41,41,38,40],bass:[0,0,-1,12,-1,0,10,-1],kick:[1,0,0,1,0,0,1,0],snare:[0,0,1,0,0,0,1,0],chord:0}};
const mus={song:'',i:0,at:0,out:null,noise:null};
function voice(f,t,d,v,type){const o=AC.createOscillator(),g=AC.createGain();g.gain.value=0;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g).connect(mus.out);o.start(t);o.stop(t+d+.02)}
function drum(t,d,v,f,type='highpass'){const s=AC.createBufferSource(),l=AC.createBiquadFilter(),g=AC.createGain();g.gain.value=0;s.buffer=mus.noise;l.type=type;l.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);s.connect(l).connect(g).connect(mus.out);s.start(t,R()*.3,d+.02)}
const hz=m=>440*2**((m-69)/12);
function playStep(S,i,t,e){const b=i%8,bar=(i/8|0)%S.root.length,n=S.lead[i%S.lead.length],r=S.root[bar],q=S.bass[b];
 if(n)voice(hz(n),t,e*1.5,.05,S.wave);if(q>=0)voice(hz(r+q-(r>50?12:0)),t,e*.95,.17,'triangle');
 if(S.chord&&(b==2||b==6)){const m=r%12==9;for(const k of[0,m?3:4,7])voice(hz(r+12+k),t,e*.6,.018,'square')}
 if(S.kick[b])voice(b?62:70,t,.12,.17,'sine');if(S.snare[b])drum(t,.11,.09,1500);drum(t,.035,b%2?.022:.035,7000)}
function musicTick(){if(!AC||AC.state!='running')return;const half=G&&G.st=='half',want=!O.music||half||document.hidden?'':!G||G.toss||G.st=='intro'||G.st=='final'?'menu':'game',S=SONGS[want];
 if(!mus.out){mus.out=AC.createGain();mus.out.gain.value=0;mus.out.connect(faders().mu);const n=AC.sampleRate*.5|0,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=R()*2-1;mus.noise=b}
 if(want!=mus.song){mus.song=want;mus.i=0;mus.at=AC.currentTime+.06}
 const v=S?S.vol*(paused?.35:1):0;if(mus.v!=v){mus.v=v;mus.out.gain.setTargetAtTime(v,AC.currentTime,.12)}if(!S)return;
 /* the last half minute of a close game speeds up */
 const hot=want=='game'&&G.q>=4&&G.clock<30&&Math.abs(G.score[0]-G.score[1])<9&&!G.prac&&!G.tut,e=30/(S.bpm*(hot?1.16:1));
 if(mus.at<AC.currentTime)mus.at=AC.currentTime+.04;while(mus.at<AC.currentTime+.18){playStep(S,mus.i++,mus.at,e);mus.at+=e}}
sfx.score=()=>{[[67,0],[72,.11],[76,.22],[79,.33],[76,.5],[84,.62]].forEach(([n,t],i)=>{tone(hz(n),i==5?.7:.16,'square',.045,hz(n),t);tone(hz(n-12),i==5?.7:.16,'triangle',.12,hz(n-12),t)})};
/* ---------- Vibration. Android phones have it on the web. iPhones only ever tapped when a switch was flipped by a real
   touch, and only up to iOS 26.4, so there it answers button presses and nothing else ---------- */
const BUZZ={hit:35,grab:14,kick:20,burst:[60,50,60,50,140],flag:[20,40,20]};let hap=null;
if(!('vibrate'in navigator)&&'switch'in document.createElement('input')){hap=document.createElement('label');hap.style.display='none';hap.ariaHidden='true';hap.innerHTML='<input type="checkbox" switch tabindex="-1">';document.body.append(hap)}
const canBuzz='vibrate'in navigator||!!hap;
function buzz(p){if(!O.buzz||AUTO)return;try{if(navigator.vibrate)navigator.vibrate(p)}catch(e){}}
const press1=e=>{if(!O.buzz||!e.target.closest?.('button'))return;if(hap)hap.click();else buzz(8)};
addEventListener('click',press1,true);addEventListener('touchend',e=>{if(e.target.closest?.('#ctl'))press1(e)},true);
for(const e of['touchend','click'])addEventListener(e,()=>{if(!AC||AC.state=='suspended')wake()},true);

/* ---------- Game state ---------- */
let G=null,P=[],B={m:'none',x:16,y:50,h:0},AUTO=false,paused=false,parts=[];
const dir=t=>t?-1:1,own=(t,y)=>t?100-y:y,yl=own,human=t=>!AUTO&&(G.mode==3||t==0);
let ME=0;const mineT=()=>G.mode==3?ME:0,mine=t=>!AUTO&&t==mineT(),guest=()=>G&&G.mode==3&&ME==1;
const PLAYS=[...PASS,...RUNS,...DEFS];
const rel=(t,u,v)=>[cl(G.bx+u*dir(t),1.4,FW-1.4),G.los+v*dir(t)];
const d2=(a,b)=>hyp(a.x-b.x,a.y-b.y),live=()=>G.st=='live',T=t=>G.tm[t],asSide=a=>a.kit&&a.name?a:side(STOCK[a.t%6],a.k);
/* what the difficulty changes besides how well the computer plays, only in games against it: Rookie gets a longer snap
   counter and a third timeout, Legend has to remember the routes from the play card */
const vsBot=()=>!!G&&G.mode==1&&!G.tut&&!AUTO,rookie=()=>vsBot()&&O.diff==0,legend=()=>vsBot()&&O.diff==2,snapTime=()=>rookie()?15:10,fillTO=()=>{G.to=[rookie()?3:2,2];G.toM=[...G.to]};
function newGame(mode,a,b){
 a=asSide(a);b=asSide(b);
 G={mode,set:[0,0],tm:[a,b],kit:[a.kit,b.kit],score:[0,0],q:1,clock:O.qlen*60,st:'coin',t:0,off:0,los:50,bx:16,down:1,fd:60,pc:25,run:false,tired:[{},{}],stats:[0,1].map(()=>({pass:0,rush:0,sack:0,pick:0,first:0})),q8:[],pend:[null,null],ban:[0,'','',0],fx:[],pz:0,rk:0,onSet:null,qt:0,unit:[null,null],quick:0,prac:null,to:[2,2],sk:0,fl:null,ft:null,snaps:0,lastFlag:-9,gid:R()*1e9|0,toss:null};fillTO();clearCtrl();shut();if(seen.fin)closeDlg();for(const k in seen)delete seen[k];
 for(const t of[0,1])if(G.tm[t].cel==null)G.tm[t].cel=G.tm[t].seed%CELS.length;rec=[];P=[];parts=[];shots=[];leaving=[];ref.on=0;B={m:'none',x:16,y:50,h:0};cam.y=cam.sy=50;cam.f=1;paintField();if(!AUTO)plan();
 G.unit=['C','C'];/* three captains a side make a ring around the coin, the referee closing it at the top */
 for(const t of[0,1])for(let i=0;i<3;i++){const a=(i-1)*.6,p=mk(t,'WR',bench(t)+(t?1:-1)*i*1.1,50+(i-1)*1.6,i);p.hx=16+(t?1:-1)*Math.cos(a)*7.4;p.hy=50+Math.sin(a)*7.4;p.a=t?-Math.PI/2:Math.PI/2;p.fx=16;p.fy=50;p.run=rnd(5,5.7);P.push(p)}
}
const SEED=(a,b,c)=>{let x=(a+1)*374761393+(b+1)*668265263+(c+1)*2147483647|0;x=Math.imul(x^x>>>13,1274126177);return((x^x>>>16)>>>0)/4294967296};
function traits(tm,role,slot){const q=role.charCodeAt(0)*31+role.charCodeAt(1)+slot*7,v=[0,1,2,3].map(i=>SEED(tm,q,i)*2-1),m=(v[0]+v[1]+v[2]+v[3])/4,[a,b,c,d]=v.map(x=>cl(x-m,-1,1)),top=[a,b,c,d],i=top.indexOf(Math.max(...top));
 return{fast:1+a*.04,burst:1.24+b*.04,drain:1-c*.12,sprDrain:2-c*.2,air:.6+d*.05,hop:.35-d*.05,tag:['quick','explosive','tireless','springy'][i]}}
function mk(t,role,x,y,slot){const st=G.tired?cl((G.tired[t][role+slot]??1),.3,1):1;return{t,role,slot,x,y,vx:0,vy:0,a:t?Math.PI:0,tr:null,sp:SPD[role]||7.5,stam:st,num:(role=='QB'?t?7:12:role=='WR'?80+slot*3+t:role=='OL'?64+slot*7:role=='DL'?91+slot*4:role=='LB'?52+t:role=='S'?31:21+slot),skin:G.tm&&G.tm[t].skin>=0?SK[G.tm[t].skin]:SK[(slot*7+t*3)%6],ph:R()*6,stun:0,down:0,dive:0,eng:null,imm:0,wi:0,rt:rnd(.12,.42),tx:x,ty:y,...(q=>({tr:q,sp:(SPD[role]||7.5)*q.fast}))(traits(G.tm[t].seed,role,slot))}}
const after=(t,fn)=>G.q8.push([t,fn]);
let uidN=0;function banner(a,b='',t=1.8){G.ban=[++uidN,a,b,t]}
/* questions for a player: play cards, kick meter, either-or. The answer comes back through act() */
function prompt(t,q,cb){G.pend[t]={...q,id:++uidN,cb}}
function fx(n,x,y,t){if(AUTO)return;G.fx.push([++uidN,n,x,y,t]);if(G.fx.length>6)G.fx.shift()}
const ord=n=>['','1st','2nd','3rd','4th'][n];
const spot=y=>y==50?'the 50':(y<50?T(0).ab:T(1).ab)+' '+Math.round(y<50?y:100-y);

/* ---------- Drives and rules ---------- */
function series(t,y){y=t?cl(y,1,99.5):cl(y,.5,99);G.off=t;G.los=y;G.down=1;G.fd=t?Math.max(0,y-10):Math.min(100,y+10);G.pat=false;toSelect()}
/* O offense, D defense, S special teams, C captains. bench() is where a team stands: team 0 on the x<0 side */
const bench=t=>t?FW+2.6:-2.6;let leaving=[];/* players jogging off. Only for show, so each phone runs its own */
function units(u0,u1){const u=[u0,u1],was=G.unit;G.unit=u;runOff(was,u,P);return u.map((x,t)=>x!=was[t])}
function runOff(was,now,men){if(AUTO||!was||!now)return;for(const p of men)if(was[p.t]!=now[p.t]&&was[p.t]&&!p.out)leaving.push({t:p.t,x:p.x,y:p.y,vx:p.vx||0,vy:0,a:p.a,ph:p.ph,skin:p.skin,ty:p.y+rnd(-3,3),sp:rnd(9.5,12.5)});if(leaving.length>40)leaving.splice(0,leaving.length-40)}
/* the next lineup carries on from where the men are, unless a fresh unit is coming in from the sideline */
function carry(p,old,x,y,fresh){const q=!fresh&&old.find(m=>m.t==p.t&&m.slot==p.slot&&!m.out),b=dir(p.t);if(q&&hyp(q.x-x,q.y-y)<27){p.x=q.x;p.y=q.y;p.a=q.a;p.vx=q.vx;p.vy=q.vy;p.ph=q.ph}else if(fresh){p.x=bench(p.t)+(p.t?1:-1)*(p.slot%3)*1.7;p.y=cl(y+(p.slot-2)*2.4,-9,109);p.a=p.t?-Math.PI/2:Math.PI/2}else{p.x=x+(x<FW/2?-3:3);p.y=cl(y-b*7,-9,109)}p.hx=x;p.hy=y;return p}
function lineup(sp){
 const o=G.off,d=1-o,old=P,fr=units(...[0,1].map(t=>sp?'S':t==o?'O':'D'));P=[];
 const ring=(p,i,v)=>{const c=[cl(G.bx,5,FW-5),cl(G.los+v*dir(o),-7,107)],a=i/5*TAU+.5;p.fx=c[0];p.fy=c[1];P.push(carry(p,old,c[0]+Math.cos(a)*2,c[1]+Math.sin(a)*2,fr[p.t]))};
 FORM.forEach(([r],i)=>ring(mk(o,r,0,0,i),i,-7.5));DFORM.forEach(([r],i)=>ring(mk(d,r,0,0,i),i,7.5));G.rk++;
 B={m:'spot',x:G.bx,y:G.los,h:0}}
const offP=()=>P.filter(p=>p.t==G.off),defP=()=>P.filter(p=>p.t!=G.off);
/* caller: after a timeout, the team that called it. Only they go back to the huddle; the other side is stuck with its call */
function toSelect(caller=null){const oldO=G.play,oldD=G.dp;
 G.st='select';G.t=0;G.pc=snapTime();G.kick=null;G.play=G.dp=null;G.flag=G.fl=G.ft=null;G.run=false;G.pend=[null,null];G.set=[0,0];G.pn=(G.pn||0)+1;clearCtrl();lineup();const o=G.off,d=1-o,keepO=caller==d,keepD=caller==o;if(keepO)G.play=oldO;if(keepD)G.dp=oldD;if(caller!=null)breakHuddle(1-caller);const n=G.pn;
 if(keepO);else if(human(o)){const y=yl(o,G.los),opts=shuffle([pickOf(RUNS),...shuffle(PASS).slice(0,2)]),x=!G.pat&&(G.down==4||(G.clock<20&&G.q%2==0))?[...(G.down==4?['punt']:[]),...(y>=48?['fg']:[])]:[];
  prompt(o,{k:'sheet',n:G.pat?'Go for two':'Pick a play',o:opts.map(p=>PLAYS.indexOf(p)),x,yd:Math.round(117-y)},v=>{if(v=='punt')return punt();if(v=='fg')return tryFG(false);G.play=opts[v];G.tPick=G.t;set()})}
 else{const p=keepD?beats(G.dp):botPlay(),b=!G.pat&&G.down==4&&bot4th();if(b)return after(1.6,()=>b=='fg'?tryFG(false):punt());G.play=p;}
 if(keepD);else if(human(d)){const opts=shuffle(DEFS).slice(0,3);prompt(d,{k:'sheet',n:'Pick a defense',o:opts.map(p=>PLAYS.indexOf(p)),x:[]},v=>{G.dp=opts[v];set()})}
 else{G.dp=keepO?stops(G.play):pickOf(DEFS);}
 if(!human(o)&&!human(d))after(AUTO?.1:1.2,toPre);else if(caller!=null&&!human(caller))after(2.6,()=>{if(G.pn==n)set()})
}
const set=()=>{if(G.play&&G.dp)toPre()};
function breakHuddle(t){if(G.set[t])return;G.set[t]=1;G.rk++;const o=G.off;
 if(t==o)offP().forEach((p,i)=>{const f=form(G.play,i);[p.hx,p.hy]=rel(o,f[1],f[2]);const k='..ab.'[i],rt=G.play[k];p.path=rt?rt.map(q=>rel(o,f[1]+q[0],f[2]+q[1])):null;p.wi=0;p.rs=0;p.fx=null});
 else defP().forEach((p,i)=>{const f=dform(G.dp,i);p.job=G.dp.j[i];[p.hx,p.hy]=rel(o,f[1],f[2]);p.fx=null})}
/* what the computer switches to when it has seen the other side line up */
const named=(l,...n)=>pickOf(l.filter(p=>n.includes(p.n))),beats=d=>d.box?named(PASS,'Go long','Slants','Play fake','Post corner'):d.deep?pickOf(RUNS):named(PASS,'Slants','Outs','Curls'),stops=p=>p.bk?named(DEFS,'Stack the box','Man lock','One in'):named(DEFS,'Man lock','Short zone','Deep shell');
function botPlay(){const toGo=Math.abs(G.fd-G.los);return R()<(toGo<=3?.6:toGo>=9?.25:.4)?pickOf(RUNS):pickOf(PASS)}
function bot4th(){if(G.tut)return null;const y=yl(G.off,G.los),toGo=Math.abs(G.fd-G.los),late=G.q>=4&&G.clock<45&&G.score[G.off]<G.score[1-G.off];if(y>=63&&!(late&&G.score[1-G.off]-G.score[G.off]>3))return'fg';if(late||(toGo<=2&&y>50))return null;return'punt'}
function toPre(){
 if(G.st!='select')return;G.pend=[null,null];G.st='pre';G.t=0;G.rk++;const o=G.off;if(!G.prac)G.pc=Math.max(G.pc,6);/* time to walk up and snap, however long the other side took to pick */
 breakHuddle(o);breakHuddle(1-o);
 if(G.play.bk)defP().forEach(p=>{if(p.job=='m3')[p.hx,p.hy]=rel(o,5,5)});/* his man is the running back now, so the corner follows him in */
 clearCtrl();if(human(o)){setCtrl(o,offP()[4]);}
 if(human(1-o)){setCtrl(1-o,defP()[4]);}
 G.botSnap=Math.min(rnd(2.6,4),Math.max(1.9,G.pc-.3));
 /* on a big down the computer may spend a timeout on a bad matchup too */
 if(!G.prac&&!G.tut&&!AUTO&&G.toPn!=G.snaps&&G.down>2)for(const t of[0,1])if(!human(t)&&G.to[t]&&(t==o?G.play.run&&G.dp.box:G.play.bk?G.dp.deep:G.dp.box)&&R()<.15+O.diff*.15)after(1.3,()=>{if(G.st=='pre')timeout(t)})}
/* a timeout stops the clock and lets the team that called it, and only them, change plays. Two each half */
function timeout(t){if(G.to[t]<1)return;G.toPn=G.snaps;G.to=G.to.map((n,i)=>i==t?n-1:n);G.clkRun=false;G.q8=[];G.pend=[null,null];clearCtrl();G.st='wait';G.t=0;fx('whistle');banner('Timeout',T(t).name+' can change',1.7);after(1.1,()=>toSelect(t))}
const ready=()=>G.st=='pre'&&(G.t>3||P.every(p=>hyp(p.x-p.hx,p.y-p.hy)<.4));
function snap(){
 if(!ready())return;G.flag=null;
 G.snaps++;
 /* at least three clean plays between flags */
 if(O.pen&&!G.prac&&!G.tut&&G.snaps-G.lastFlag>3){const a=R()<.03,b=R()<.03,L=offP(),D=defP();
  if(a){if(R()<.5)return foul('False start',G.off,5,pickOf([L[0],L[1],L[2],L[3]]));G.flag={n:'Holding',t:G.off,y:10,at:rnd(.8,1.6)}}
  else if(b){if(R()<.5)return foul('Offside',1-G.off,5,pickOf([D[0],D[1]]));G.flag={n:'Pass interference',t:1-G.off,y:12}}}
 G.st='live';G.t=0;G.run=false;G.runT=0;G.thrown=false;G.crossed=false;G.scr=false;G.tgt=null;G.qbv=0;G.clkRun=!G.pat;U.forEach(u=>{u.touched=false;u.head=null});
 P.forEach(p=>{p.vx=p.vy=0;p.tx=p.x;p.ty=p.y});for(const u of U)if(u.c&&u.sv&&u.c.t==G.off){u.touched=true;u.head=u.sv;u.c.vx=u.sv[0]*u.c.sp*.6;u.c.vy=u.sv[1]*u.c.sp*.6}const q=offP()[4];B={m:'air',k:'snap',x0:G.bx,y0:G.los,x1:q.x,y1:q.y,x:G.bx,y:G.los,t:0,T:.3,pk:.6,h:0,to:q};fx('click')}
/* penalties walked off before the snap */
const throwFlag=(x,y)=>{G.lastFlag=G.snaps;x+=x<FW/2?2:-2;G.fl={id:++uidN,x:n2(cl(x+rnd(-.5,.5),.5,FW-.5)),y:n2(y+rnd(-.5,.5))};G.ft=G.ft||['',''];fx('flag')},ruling=(a,b)=>{G.ft=[a,b]};
/* a foul during the play: the flag comes out where it happened and the play goes on */
function watchFoul(){const f=G.flag;if(!f||f.on||G.kick||G.pat)return;
 if(f.t==G.off){const q=offP().find(p=>p.eng&&p.role=='OL')||offP().find(p=>p.eng);if(G.t>f.at&&q){f.on=1;throwFlag(q.x,q.y)}}
 else if(B.m=='air'&&B.k=='pass'&&B.t/B.T>.72&&G.tgt){const q=defP().filter(p=>!p.down).sort((a,b)=>d2(a,G.tgt)-d2(b,G.tgt))[0];if(q&&d2(q,G.tgt)<3.2){f.on=1;throwFlag(q.x,q.y)}}}
function foul(n,t,y,who){G.st='dead';fx('whistle');throwFlag(who?who.x:G.bx,who?who.y:G.los);after(.9,()=>ruling(n,`${T(t).nick}, ${y} yards`));const o=G.off,s=t==o?-1:1;
 let nl=G.los+dir(o)*y*s;if(t==o&&yl(o,nl)<1)nl=G.los-dir(o)*yl(o,G.los)/2;if(t!=o&&yl(o,nl)>99)nl=G.los+dir(o)*(100-yl(o,G.los))/2;
 G.los=nl;if(!G.pat&&yl(o,G.los)>=yl(o,G.fd)){G.down=1;G.fd=own(o,Math.min(100,yl(o,G.los)+10))}
 G.next=toSelect;after(3,()=>leave())}
function leave(force){G.st='leave';G.t=0;P.forEach(p=>{p.hx=p.x;p.hy=p.y;p.fx=null;p.down=p.dive=p.stun=p.jump=0;p.eng=null;p.shed=null});after(.5,()=>advance(G.next,force))}
/* ---------- Practice: any play against any play, from either side, as often as you like ---------- */
function toPrac(){const q=G.prac;G.st='prac';G.t=0;G.off=q.side;G.kick=null;G.fg=false;G.pat=false;G.down=1;G.bx=16;G.los=own(G.off,q.los||40);G.fd=own(G.off,Math.min(100,(q.los||40)+10));G.play=G.dp=null;G.flag=G.fl=G.ft=null;G.run=false;G.set=[0,0];G.pend=[null,null];G.q8=[];G.clkRun=false;clearCtrl();lineup();drill();G.pn=(G.pn||0)+1}
/* working alone: your offense faces nobody, or your defense chases a lone runner */
function drill(){const q=G.prac;for(const p of P)p.out=q.out?q.out(p):q.alone&&(q.side?p.t==1&&p.slot<3:p.t==1);for(const p of P)if(p.out){p.x=p.hx=-90;p.y=p.hy=G.los;p.vx=p.vy=0}}
function runDrill(){const q=G.prac;if(G.st!='prac')return;G.st='select';G.play=PLAYS[q.alone&&q.side?PASS.length+(R()*RUNS.length|0):q.o];G.dp=PLAYS[q.d];if(!q.clk)G.pc=10;breakHuddle(0);breakHuddle(1);drill();toPre()}
function pracEnd(kind,ct,y){const o=G.off,car=B.by,gn=Math.round(yl(o,y)-yl(o,G.los));G.res={kind,ct,gn};G.st='dead';G.t=0;clearCtrl();fx('whistle');let a,b='';G.tired=[{},{}];
 if(kind=='td'&&ct==o){a='Touchdown!';fx('cheer');burst(car)}else if(kind=='inc'){a=G.note||'Incomplete';G.note=''}else if(ct!=o)a='Intercepted!';else{a=!G.run&&!G.thrown&&gn<0?'Sacked!':gn==0?'No gain':gn>0?`Gain of ${gn}`:`Loss of ${-gn}`}
 banner(a,b,1.6);G.next=toPrac;after(kind=='td'?3.2:1.3,()=>leave(true))}
function startPractice(){const a=myTeam(),opp=pickOf(allTeams().filter(t=>t.name!=a.name));newGame(1,a,side(opp,far(opp,a.kit)));ME=0;P=[];G.unit=[0,0];G.prac={side:0,alone:0,o:0,d:PASS.length+RUNS.length};toPrac()}
let prKey='';function pracUI(){const on=!!G&&G.st=='prac'&&!G.tut&&!paused,el=$('#prac');if(el.hidden!=on&&on==!!prKey)return;if(!on){if(!el.hidden)el.hidden=true;prKey='';return}
 el.hidden=false;prKey='on';const q=G.prac,no=PASS.length+RUNS.length,card=(p,i,k)=>`<button data-${k}="${i}" aria-pressed="${q[k]==i}"><canvas></canvas><span>${p.n}</span></button>`,mineO=!q.side,rowO=q.side&&q.alone?'':`<h3>${mineO?'Your':'Their'} offense</h3><div class="strip" id="prO">${PLAYS.slice(0,no).map((p,i)=>card(p,i,'o')).join('')}</div>`,rowD=!q.side&&q.alone?'':`<h3>${mineO?'Their':'Your'} defense</h3><div class="strip" id="prD">${DEFS.map((p,i)=>card(p,i+no,'d')).join('')}</div>`;
 el.innerHTML=`<div class="seg"><button data-s="0" aria-pressed="${mineO}">Play offense</button><button data-s="1" aria-pressed="${!mineO}">Play defense</button></div>${mineO?rowO+rowD:rowD+rowO}<div class="row two"><div class="seg"><button data-a="0" aria-pressed="${!q.alone}">Full teams</button><button data-a="1" aria-pressed="${!!q.alone}">${mineO?'No defense':'Lone runner'}</button></div></div>${pills('diff',[['Rookie',0],['Pro',1],['Legend',2]])}<button class="go" id="prGo">Run it</button>`;
 el.querySelectorAll('.strip').forEach(row=>{row.querySelectorAll('button').forEach(b=>{const k=b.dataset.o!=null?'o':'d';diagram(b.firstChild,PLAYS[+b.dataset[k]]);b.onclick=()=>{q[k]=+b.dataset[k];sfx.click();row.querySelectorAll('button').forEach(e=>e.setAttribute('aria-pressed',e==b))}});const on=row.querySelector('[aria-pressed=true]');if(on)row.scrollLeft=on.offsetLeft-row.clientWidth/2+on.clientWidth/2});
 const redo=()=>{prKey='';el.hidden=true};el.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{if(q.side==+b.dataset.s)return;q.side=+b.dataset.s;sfx.click();toPrac();redo()});el.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{q.alone=+b.dataset.a;sfx.click();toPrac();redo()});wire(el,redo);$('#prGo').onclick=()=>{sfx.click();runDrill()}}
/* move on, unless the period has ended */
function advance(fn,force){
 if(!force&&G.q>4&&G.score[0]!=G.score[1])return final();
 if(!force&&G.clock<=0){G.q++;G.clkRun=false;
  if(G.q==3){G.clock=O.qlen*60;fillTO();if(AUTO){G.st='wait';return after(2,()=>kickoff(G.first))}G.st='half';G.t=0;G.sk=0;G.unit=[0,0];P=[];clearCtrl();return}
  if(G.q>4){if(G.score[0]!=G.score[1]||G.q>5&&!(G.sea&&G.sea.po))return final();G.clock=G.tut?30:O.qlen*60;banner('Overtime','Next score wins',2);G.st='wait';return after(2,()=>kickoff(G.tut||R()>=.5?1:0))}
  G.clock=O.qlen*60;banner(`Quarter ${G.q}`,'',1.6)}
 fn()}
function endPlay(kind,ct,y){
 if(!live())return;G.cel=kind=='td'&&B.by?[P.indexOf(B.by),T(ct).cel|0]:null;if(G.prac)return pracEnd(kind,ct,y);const o=G.off,car=B.by;G.st='dead';G.t=0;clearCtrl();P.forEach(p=>{G.tired[p.t][p.role+p.slot]=Math.min(1,p.stam+.5)});fx('whistle');
 G.clkRun=kind=='tackle'&&!G.kick;let a='',b='',next;const yy=yl(ct,y),f=G.flag;
 /* a tackle can draw the flag instead */
 if(f&&!f.on&&f.t!=o&&ct==o&&kind=='tackle'&&!G.kick&&!G.pat&&(G.play.run||G.thrown)){f.n='Face mask';f.y=15;f.on=1;throwFlag(car?car.x:G.bx,y)}
 if(f&&f.on&&!G.kick&&!G.pat){
  if(f.t==o&&ct==o&&kind!='inc'&&yl(o,y)>yl(o,G.los)){let nl=own(o,Math.max(1,yl(o,G.los)-Math.min(f.y,yl(o,G.los)/2)));G.los=nl;G.clkRun=false;after(.5,()=>ruling('Holding',`${T(o).nick}, 10 yards. Repeat ${ord(G.down)} down`));G.next=toSelect;return after(3,()=>leave())}
  if(f.t!=o&&!(kind=='td'&&ct==o)){const nl=Math.min(99,Math.max(yl(o,G.los)+f.y,ct==o&&kind!='inc'?yl(o,y):0));after(.5,()=>ruling(f.n,`${T(f.t).nick}. Automatic first down`));G.clkRun=false;G.next=()=>series(o,own(o,nl));return after(3,()=>leave())}
  ruling(f.n,'Penalty declined')}
 if(!G.kick&&!G.pat)easier(ct,kind,y,o);const st=G.stats[o];if(!G.kick&&ct==o&&kind!='inc'){const gn=(kind=='td'?100:yy)-yl(o,G.los);st[G.thrown?'pass':'rush']+=Math.round(gn);st.long=Math.max(st.long||0,Math.round(gn));st[G.thrown?'cmp':'car']=(st[G.thrown?'cmp':'car']||0)+1}else if(kind=='inc')st.inc=(st.inc||0)+1
 if(G.pat){const ok=kind=='td'&&ct==o;if(ok)G.score[o]+=2;banner(ok?'Two points!':'No good','',1.8);next=()=>kickoff(o)}
 else if(kind=='td'){G.score[ct]+=6;G.stats[ct].td=(G.stats[ct].td||0)+1;a='Touchdown!';b=T(ct).name;fx('cheer');burst(car);next=()=>patTry(ct);G.force=true}
 else if(kind=='inc'){a=G.note||'Incomplete';G.note='';next=downNext(G.los)}
 else if(G.kick){if(yy<=0||kind=='touchback'){a='Touchback';next=()=>series(ct,own(ct,G.kick=='punt'?20:25))}else{a='Down at '+spot(y);next=()=>series(ct,y)}}
 else if(ct!=o){a='Intercepted!';b=T(ct).nick+' ball';next=()=>series(ct,yy<=0?own(ct,20):y)}
 else if(yy<=0){G.score[1-o]+=2;a='Safety';b=T(1-o).nick+' get 2';fx('cheer');next=()=>kickoff(o)}
 else{const gn=Math.round(yy-yl(o,G.los)),sk=!G.run&&!G.thrown&&gn<0;if(sk)G.stats[1-o].sack++;a=sk?'Sacked!':gn==0?'No gain':gn>0?`Gain of ${gn}`:`Loss of ${-gn}`;const was=G.down;next=downNext(y);if(yy>=yl(o,G.fd)){b='First down';st.first++}}
 if(next.tod){b='Turnover on downs'}
 if(!G.pat)banner(a,b,1.9);G.next=next;const force=G.force;G.force=false;
 const show=O.rep&&!AUTO&&!G.tut&&!G.pat&&(kind=='td'||ct!=o&&!G.kick);
 after(kind=='td'?3.4:1.45,()=>show&&rec.length>20?replayOn(force):leave(force))}
function downNext(y){const o=G.off,bx=cl(B.by?B.by.x:G.bx,11,21);
 if(yl(o,y)>=yl(o,G.fd))return()=>{G.bx=bx;series(o,y)};
 if(G.down>=4){const f=()=>series(1-o,y);f.tod=1;return f}
 return()=>{G.bx=y==G.los?G.bx:bx;G.down++;G.los=y;toSelect()}}
function patTry(t){G.off=t;G.pat=true;G.los=own(t,98);G.bx=16;G.fd=own(t,100);
 const go2=()=>{toSelect()},kick=()=>{G.los=own(t,85);tryFG(true)};
 if(human(t)){G.st='wait';prompt(t,{k:'ask',n:'Extra point or two?',o:['Kick for 1','Go for 2']},v=>v?go2():kick())}else if(G.q>=4&&G.score[1-t]-G.score[t]==2)go2();else kick()}
/* ---------- Kicks ---------- */
function kickForm(t){lineup(1);const o=G.off;offP().forEach((p,i)=>{const f=[[-2,-.7],[2,-.7],[0,-.7],[1.3,-6.6],[-1.5,-8.6]][i];[p.hx,p.hy]=rel(o,...f)});defP().forEach((p,i)=>{[p.hx,p.hy]=rel(o,(i-(i>2?3.5:1))*2.6,1.6+(i>2?4:0))});P.forEach(p=>p.fx=null)}
function tryFG(pat){const o=G.off;G.pend=[null,null];G.fg=true;G.pat=pat;G.st='pre0';G.t=0;G.pc=10;G.clkRun=false;clearCtrl();kickForm();B={m:'spot',x:G.bx,y:G.los,h:0};G.rk++;const sy=G.los-dir(o)*6.6;
 const dist=Math.round(100-yl(o,G.los)+17),w=cl(.36-(dist-20)*.0062,.05,.36);
 const boot=err=>{fx('kick');const good=Math.abs(err)<=w;G.fgGood=good;G.st='fly';B={m:'air',k:'fg',x0:G.bx,y0:sy,x:G.bx,y:sy,x1:good?16+err/w*3.6:16+Math.sign(err)*rnd(6.5,9),y1:own(o,110.6),t:0,T:1.7,pk:9,h:0}};
 const go=err=>{G.st='kicking';B={m:'air',k:'ksnap',x0:G.bx,y0:G.los,x:G.bx,y:G.los,x1:G.bx,y1:sy,t:0,T:.38,pk:.7,h:0};fx('click');defP().forEach(p=>{p.hy-=dir(o)*.9;p.run=3});after(.5,()=>{const k=offP()[4];k.run=7.5;k.hx=G.bx-.5;k.hy=sy-dir(o)*.5});after(1,()=>boot(err))};
 G.onSet=human(o)?()=>prompt(o,{k:'meter',n:`${dist}-yard ${pat?'extra point':'field goal'}. Stop it in the green`,w,v:1.6+dist*.028},go):()=>go(R()<cl(1.22-dist*.0088,.2,.97)?rnd(-.7,.7)*w:w+.1)}
function fgDone(){B={m:'none',x:B.x1,y:B.y1,h:0};const o=G.off,ok=G.fgGood;if(ok)G.score[o]+=G.pat?1:3;fx('whistle');if(ok)fx('cheer');banner(ok?'It is good!':'No good',ok?`${T(o).nick} +${G.pat?1:3}`:'',1.7);G.st='dead';const y=G.los,pat=G.pat;G.fg=false;if(!pat)G.clock=Math.max(0,G.clock-4);
 G.next=()=>{G.pat=false;if(pat||ok)kickoff(o);else series(1-o,own(1-o,Math.max(20,yl(1-o,y))))};after(1.6,()=>leave())}
function kickoff(kt){G.pat=false;G.off=1-kt;G.kt=kt;G.kick='kickoff';G.los=own(kt,35);G.bx=16;G.down=0;setKick(1.1)}
function punt(){const kt=G.off;G.pend=[null,null];G.st='wait';G.off=1-kt;G.kt=kt;G.kick='punt';setKick(1.2)}
function setKick(wait){const kt=G.kt,rt=1-kt,dk=dir(kt),pn=G.kick=='punt',old=P,fr=units('S','S');P=[];G.pc=10;G.pend=[null,null];clearCtrl();G.st='pre0';G.t=0;G.clkRun=false;G.run=true;G.runT=0;G.thrown=false;G.flag=G.fl=G.ft=null;
 const ky=G.los-dk*(pn?10:5.5);
 for(let i=0;i<5;i++){const k=i==4,x=k?G.bx:4+i*8,p=mk(kt,k?'QB':['CB','LB','LB','CB'][i],x,(k?ky-dk*(pn?1.2:6):G.los-dk*1),i);if(k&&!pn)p.x-=1.6;p.lane=k?0:x-16;P.push(carry(p,old,p.x,p.y,fr[kt]))}
 const deep=pn?own(rt,cl(yl(rt,G.los)-41,5,70)):own(rt,6);
 for(let i=0;i<5;i++){const ret=i==0,x=ret?16:[0,10,22,8,24][i],y=ret?deep:deep+dir(rt)*(i<3?11:24),p=mk(rt,ret?'WR':['','CB','CB','LB','LB'][i],x,y,i);p.ret=ret;P.push(carry(p,old,p.x,p.y,fr[p.t]))}
 B={m:'spot',x:G.bx,y:pn?G.los:ky,h:0};G.rk++;
 const boot=e=>{fx('kick');P.forEach(p=>{p.run=0});const q=1-Math.abs(e)*2;let d=pn?rnd(33,38)+q*10:rnd(55,58)+q*9;let ly=ky+dk*d;const x1=cl(16+rnd(-7,7),4,FW-4);
  if(yl(rt,ly)<-8)ly=own(rt,-8);G.st='live';G.t=0;B={m:'air',k:'kick',x0:G.bx,y0:ky,x:G.bx,y:ky,x1,y1:ly,t:0,T:pn?3.1:3.5,pk:15,h:0};
  if(human(rt)){setCtrl(rt,P.find(p=>p.ret));}
  if(human(kt)){setCtrl(kt,P.filter(p=>p.t==kt&&p.slot<4).sort((a,b)=>Math.abs(a.x-x1)-Math.abs(b.x-x1))[0]);}};
 /* a punt is snapped back to the punter; a kickoff gets a run-up */
 const go=e=>{G.st='kicking';const k=P[4];if(pn){B={m:'air',k:'ksnap',x0:G.bx,y0:G.los,x:G.bx,y:G.los,x1:G.bx,y1:ky,t:0,T:.5,pk:1.2,h:0};fx('click');after(.6,()=>{k.run=4;k.hy=ky+dk*.6});after(1,()=>boot(e))}
  else{k.run=8;k.hx=G.bx-.3;k.hy=ky-dk*.4;after(.8,()=>boot(e))}};
 banner(pn?'Punt':'Kickoff',T(kt).nick+' kicking',1.6);
 G.onSet=human(kt)?()=>prompt(kt,{k:'meter',n:'Stop it in the green for a deep kick',w:.12,v:2.3},go):()=>after(wait*.5,()=>go(rnd(-.3,.3)))}

/* ---------- Control ---------- */
const U=[0,1].map(()=>({c:null,touched:false,head:null,sv:null,sp:false})),clearCtrl=()=>U.forEach(u=>{u.c=null;u.touched=false;u.head=null}),isC=p=>U[p.t].c==p,myC=()=>G&&U[mineT()].c;const joy={on:false,id:null,x:0,y:0,dx:0,dy:0};const keys={};
function setCtrl(t,p){const u=U[t];if(u.c==p)return;u.c=p;u.touched=false;u.head=null;if(p&&B.by==p){const s=hyp(p.vx,p.vy);u.head=s>1?[p.vx/s,p.vy/s]:null}}
function stick(){let x=0,y=0;if(joy.on){x=joy.dx;y=-joy.dy}else{x=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);y=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)}const m=hyp(x,y);if(!m)return null;const q=Math.min(1,m);return[x/m*q*cam.f,y/m*q*cam.f]}
function tapField(me,x,y){const c=U[me].c;
 if(G.st=='pre'||live()){
  if(live()&&B.by&&B.by==c){if(c.role=='QB'&&!G.thrown&&!G.crossed&&!G.kick&&me==G.off)throwTo(c,x,y);return}
  if(!human(me)||(live()&&me==G.off&&!G.kick&&!G.run))return;const pick=G.st=='pre'&&me==G.off;
  let best=null,bd=4.5;for(const p of P)if(p.t==me&&p!=c&&!p.down&&!(pick&&p.role=='OL')){const d=hyp(p.x-x,p.y-y);if(d<bd){bd=d;best=p}}if(best&&!(B.m=='air'&&B.k=='pass'&&me==G.off))setCtrl(me,best)}}
/* every button, tap and answer from either player lands here */
function act(t,c){switch(c.k){
 case'snap':if(G.st=='pre'&&G.off==t&&human(t))snap();break;case'dive':dive(t);break;case'jump':jump(t);break;case'push':push(t);break;case'tap':if(G.st=='replay'){if(G.t>.4)G.sk|=1<<t}else if(isFinite(c.x)&&isFinite(c.y))tapField(t,+c.x,+c.y);break;
 case'ans':{const q=G.pend[t];if(!q||q.id!=c.id)return;let v=c.v;if(q.k=='meter'){if(!isFinite(v))return;v=cl(+v,-1,1)}else if(!(Number.isInteger(v)&&v>=0&&v<q.o.length)&&!(q.x&&q.x.includes(v)))return;G.pend[t]=null;q.cb(v);break}
 case'call':if(G.toss&&!G.toss.call&&G.toss.u<1&&t==G.toss.by&&(c.v=='Heads'||c.v=='Tails')){G.toss.call=c.v;if(G.tut){G.toss.res=c.v;G.toss.x=Math.ceil(G.toss.x||0)}}break;
 case'recv':{const s=G.toss;if(!s||s.win==null||!(t==s.win||!human(s.win)))return;const w=human(s.win)?(c.v?s.win:1-s.win):s.win;G.toss=null;G.first=w;if(G.tut&&w)G.ez=3;G.st='wait';kickoff(1-w);break}
 case'quit':if(G.st!='final'){G.qt=t+1;G.q8=[];G.pend=[null,null];clearCtrl();G.toss=null;G.pz=0;G.fl=G.ft=null;G.st='final'}break;
 case're':if(G.st=='final'){const[a,b]=G.tm;begin(G.mode,a,b,G.quick)}break;
 case'to':if(G.st=='pre'&&human(t)){if(!G.prac)timeout(t);else if(!G.tut)toPrac();else if(G.prac.clk&&G.to[0]>1){G.to=[1,2];G.pc=10;fx('whistle');banner('Timeout',T(0).name+' can change',1.5);toPrac();G.dp=PLAYS[G.prac.d];breakHuddle(1)}}break;case'sk':if(G.st=='half'||G.st=='replay')G.sk|=1<<t;break;
 case'pz':G.pz=c.v?G.pz|1<<t:G.pz&~(1<<t);break}}
const outQ=[];let outN=0;function cmd(c){if(!G)return;if(tu&&tu.fix&&!['pz','quit','ans'].includes(c.k)&&!(c=tu.fix(c)))return;if(guest()){outQ.push([++outN,c]);if(outQ.length>12)outQ.shift()}else act(mineT(),c)}
function throwTo(q,x,y,err=0){
 const fb=offP()[3],o=G.off;
 if(G.play.run&&hyp(fb.x-x,fb.y-y)<3.4&&(fb.y-G.los)*dir(o)<.5&&d2(q,fb)<(U[o].c==fb?16:11)){B={m:'air',k:'pitch',x0:q.x,y0:q.y,x:q.x,y:q.y,x1:fb.x,y1:fb.y,to:fb,t:0,T:.12+d2(q,fb)*.035,pk:.8,h:0};q.fol=.25;fx('pass');return}
 let dx=x-q.x,dy=y-q.y,d=hyp(dx,dy)||1;if(d>48){dx*=48/d;dy*=48/d;d=48}
 const sp=hyp(q.vx,q.vy)>4?1.5:1,e=d*.018*sp+err;x=q.x+dx+rnd(-e,e);y=q.y+dy+rnd(-e,e);
 G.thrown=true;B={m:'air',k:'pass',x0:q.x,y0:q.y,x:q.x,y:q.y,x1:x,y1:y,t:0,T:Math.max(.42,d/23),pk:.8+d*.11,h:0};q.a=Math.atan2(dx,dy);q.fol=.25;fx('pass');
 let bt=1e9;for(const p of offP())if(p.slot>1&&p.slot<4){const t=hyp(p.x-x,p.y-y);if(t<bt){bt=t;G.tgt=p}}if(bt>9)G.tgt=null;if(U[q.t].c==q)U[q.t].c=null}
const JT=.6; /* seconds in the air */
const canAct=(t,busy)=>{const p=U[t].c;return p&&live()&&!(p.dive>0||p.down>0||p.stun>0||p.jump>0||(p.eng&&!busy))?p:null};
/* lunge: a tackle on defense, a dive for extra yards with the ball. A tackle bends a little toward the runner */
function dive(t){const p=canAct(t);if(!p)return;const c=B.by;if(c==p&&p.role=='QB'&&!G.crossed&&!G.kick&&G.t<.4)return;if(c!=p&&(c?c.t:G.off)==t)return;
 if(c&&c.t!=t){const dx=c.x+c.vx*.16-p.x,dy=c.y+c.vy*.16-p.y;if(hyp(dx,dy)<5.5){const d=(Math.atan2(dx,dy)-p.a+Math.PI*3)%TAU-Math.PI;if(Math.abs(d)<1.35)p.a+=cl(d*.7,-.65,.65)}}
 p.dive=.4;p.vx=Math.sin(p.a)*11;p.vy=Math.cos(p.a)*11;fx('dive')}
function jump(t,q){const p=q||canAct(t);if(!p||lineman(p)||p.stam<p.tr.hop||p.jc>0)return;p.stam-=p.tr.hop;p.jump=p.tr.air;p.jc=p.tr.air+.35;fx('jump')}
const lineman=p=>p.role=='OL'||p.role=='DL';
/* linemen hammer this: it wears down the blocker, or holds a rusher longer. Free linemen shove whoever is close */
function push(t){const p=canAct(t,1);if(!p||!lineman(p))return;const w=p.stam>.05?1:.4,e=p.eng;p.stam=Math.max(0,p.stam-.018);p.ph+=1;fx('push');
 if(e){const a=Math.atan2(e.x-p.x,e.y-p.y);if(p.shed!=null){p.shed-=.36*w;p.won=1;p.x+=Math.sin(a)*.16*w;p.y+=Math.cos(a)*.16*w}else if(e.shed!=null){e.shed=Math.min(e.s0,e.shed+.2*w);e.x+=Math.sin(a)*.2*w;e.y+=Math.cos(a)*.2*w}return}
 const q=P.filter(m=>m.t!=t&&m!=B.by&&!m.down&&d2(m,p)<1.9).sort((a,b)=>d2(a,p)-d2(b,p))[0];if(q&&!(q.stun>0)){const d=d2(q,p)||1;q.x+=(q.x-p.x)/d*.8;q.y+=(q.y-p.y)/d*.8;q.stun=.3}}

/* ---------- AI ---------- */
const reach=p=>(p.dive>0?(isC(p)&&human(p.t)?2.35:1.95):isC(p)&&human(p.t)?1.95:1.32)+(G.ez?human(p.t)?.4:-.12:0);
const DF=()=>G.ez?{s:.9-.04*G.ez,lag:1.6,brk:0,err:4.6+G.ez}:[{s:.93,lag:2.2,brk:.2,err:3.6},{s:1,lag:3.8,brk:.12,err:2.4},{s:1.05,lag:5.5,brk:.09,err:1.2}][O.diff];
const seek=(p,x,y,near=.3)=>{const dx=x-p.x,dy=y-p.y,d=hyp(dx,dy);return d<near?[0,0]:[dx/d*Math.min(1,d/1.2),dy/d*Math.min(1,d/1.2)]};
function runAI(p){const f=dir(p.t);let best=-1e9,out=[0,f];for(let i=-5;i<=5;i++){const a=i*.29,dx=Math.sin(a),dy=Math.cos(a)*f;let s=Math.cos(a)*3.2;const nx=p.x+dx*4,ny=p.y+dy*4;if(nx<1||nx>FW-1)s-=3;for(const q of P)if(q.t!=p.t&&!q.down&&!q.eng){const qx=q.x+q.vx*.3,qy=q.y+q.vy*.3,d=Math.min(hyp(qx-nx,qy-ny),hyp(qx-p.x-dx*2,qy-p.y-dy*2)+.8);if(d<5)s-=(5-d)*(q.stun>0?.2:.75)}for(const q of P)if(q.eng&&q.t!=p.t&&hyp(q.x-p.x-dx*2,q.y-p.y-dy*2)<1.5)s-=1.2;const m=p.hd?dx*p.hd[0]+dy*p.hd[1]:0;s+=m*.5;if(s>best){best=s;out=[dx,dy]}}p.hd=out;return out}
function chase(p,c){const d=d2(p,c),t=Math.min(1.4,d/8.5);return seek(p,c.x+c.vx*t*.85,c.y+c.vy*t*.85,0).map(v=>v)}
function blockAI(p,c){let b=null,bs=1e9;for(const q of P)if(q.t!=p.t&&!q.down&&(!q.eng||q.eng==p)){let taken=P.some(m=>m!=p&&m.mark==q&&m.t==p.t&&d2(m,q)<d2(p,q));const s=d2(p,q)+d2(q,c)*.8+(taken?9:0);if(s<bs){bs=s;b=q}}p.mark=b;if(!b||bs>70)return[0,dir(p.t)*.5];return seek(p,b.x+(c.x-b.x)*.22+b.vx*.15,b.y+(c.y-b.y)*.22+b.vy*.15,.2)}
function route(p,dt){if(!p.path)return[0,0];const w=p.path[p.wi];if(!w){const l=p.path[p.path.length-1];return seek(p,l[0],l[1],.6)}
 if(hyp(p.x-w[0],p.y-w[1])<.75){p.wi++;return route(p,dt)}const dx=w[0]-p.x,dy=w[1]-p.y,d=hyp(dx,dy);return[dx/d,dy/d]}
function ai(p,dt){
 const c=B.by,o=G.off,f=dir(o);
 if(B.m=='loose'){const mates=P.filter(q=>q.t==p.t&&!q.down).sort((a,b)=>hyp(a.x-B.x,a.y-B.y)-hyp(b.x-B.x,b.y-B.y));if(mates.indexOf(p)<2)return seek(p,B.x,B.y,0);return[0,0]}
 if(B.m=='air'&&B.k=='kick'){
  if(p.t==G.kt){if(p.slot==4)return seek(p,16,G.los+dir(p.t)*14).map(v=>v*.7);const k=cl(1-Math.abs(p.y-B.y1)/45,0,1);const tx=B.x1+p.lane*(1-k*.75);return G.t<rnd(0,.1)?[0,0]:hyp(p.x-B.x1,p.y-B.y1)<4.5?[0,0]:seek(p,tx,B.y1)}
  if(p.ret)return seek(p,B.x1,B.y1,.25);
  const near=P.filter(q=>q.t!=p.t).sort((a,b)=>d2(a,p)-d2(b,p))[0];if(near&&d2(near,p)<6)return blockAI(p,{x:B.x1,y:B.y1});return seek(p,B.x1+(p.x-B.x1)*.55,B.y1+dir(p.t)*(7+(p.slot>2?8:0))).map(v=>v*.7)}
 if(B.m=='air'&&B.k=='pass'){
  if(p.t==o){if(p==G.tgt)return seek(p,B.x1,B.y1,.2);if(p.role=='OL'||p.role=='QB')return[0,0];return route(p,dt)}
  if(B.t>p.rt*(1.6-O.diff*.3)&&hyp(p.x-B.x1,p.y-B.y1)<p.sp*(B.T-B.t)+4&&p.role!='DL')return seek(p,B.x1,B.y1,.2)}
 if(c&&(G.run||c.t!=o||G.kick)){
  if(p==c){if(!human(p.t)&&p.stam>.55&&G.runT>.4&&R()<dt*(.35+O.diff*.35)&&P.some(q=>q.t!=p.t&&!q.eng&&!q.down&&d2(q,p)<2.3))jump(p.t,p);return runAI(p)}if(p.t==c.t)return blockAI(p,c);
  if(G.kick||c.t!=o||d2(p,c)<(G.play.run?3.5:9)||G.runT>p.rt*(G.play.run?G.dp&&G.dp.box?.4:2.2:1.5))return chase(p,c)}
 const q=P.find(m=>m.t==o&&m.role=='QB');
 if(p.t==o){
  if(p.role=='OL')return blockAI(p,q);
  if(p.role=='QB')return qbAI(p,dt);
  if(G.play&&G.play.run){if(p.slot==2)return blockAI(p,{x:p.x*.7+q.x*.3,y:p.y});
   if((p.y-G.los)*f>-2.6)return[0,0];const v=route(p,dt);return G.t<1?[v[0]*.62,v[1]*.62]:v}
  return route(p,dt)}
 /* defense before the ball is out */
 const j=p.job||r,k=G.ez&&human(p.t)?6.5:DF().lag,g=(x,y)=>{p.tx+=(x-p.tx)*Math.min(1,k*dt);p.ty+=(y-p.ty)*Math.min(1,k*dt);return seek(p,p.tx,p.ty,.15)};
 if(j=='r'&&p.slot>1&&G.t<.1)return[0,0];/* a blitzer reads the snap first, so the ball can beat him */
 if(j=='r')return seek(p,q.x+q.vx*.2,q.y+q.vy*.2,0).map(v=>v*(G.play.run?.7:1));
 if(j[0]=='m'){const m=P[+j[1]];if(m.out)return seek(p,q.x+q.vx*.2,q.y+q.vy*.2,0);if(m.slot==3&&G.play.bk&&(m.y-G.los)*f<1)return g(m.x*.6+G.bx*.4,G.los+f*4.2);return g(m.x+m.vx*.12,m.y+m.vy*.12+f*1.3)}
 if(G.dp.box&&p.slot<4&&!G.play.run&&G.t>.55+p.rt){const m=P[p.slot];return g(m.x+m.vx*.12,m.y+f*1.3)}/* pulled in for a run that never came: scramble back out to his receiver */
 const[zx,zy]=rel(o,j[1],j[2]);let n=null,nd=p.slot==4?14:7.5;for(let i=2;i<4;i++){const m=P[i],d=hyp(m.x-zx,m.y-zy);if(d<nd){nd=d;n=m}}
 return n?g(n.x+n.vx*.1,n.y+f*1.2):g(zx,zy)}
/* how far along his route a man has got (only while he is close to it), and the spot any distance along it */
function routeAt(p,ahead){const q=[[p.hx,p.hy],...p.path];let L=0,best=null;const seg=[];for(let i=1;i<q.length;i++){const[a,b]=[q[i-1],q[i]],dx=b[0]-a[0],dy=b[1]-a[1],n=hyp(dx,dy)||.01,k=cl(((p.x-a[0])*dx+(p.y-a[1])*dy)/n/n,0,1),d=hyp(p.x-a[0]-dx*k,p.y-a[1]-dy*k),s=L+k*n;seg.push([a,dx/n,dy/n,L,n]);if(s>=(p.rs||0)-1.5&&s<(p.rs||0)+7&&(!best||d<best[0]))best=[d,s];L+=n}
 p.off=best?best[0]:9;if(p.off<2.8)p.rs=Math.max(p.rs||0,best[1]);const t=Math.min(L-.01,(p.rs||0)+ahead),g=seg.find(e=>t<=e[3]+e[4])||seg[seg.length-1],m=t-g[3];return[cl(g[0][0]+g[1]*m,1,FW-1),g[0][1]+g[2]*m,L]}
/* the quarterback trusts the route, not the man: leave it and the ball lands where you should have been */
/* where a receiver you control will be in T seconds: his real pace (stick, sprint, tiring legs), along the route while he is
   on it, on past its end if he keeps going, and straight ahead if he has left it. Returns [x, y, route length] */
function youAt(m,T){const u=U[m.t],h=u.touched&&u.head||[0,0],mg=Math.min(1,hyp(h[0],h[1])),dt=T/8,ez=G.ez?1.03+.02*G.ez:1;let st=m.stam,D=0,v=hyp(m.vx,m.vy);
 for(let i=0;i<8;i++){const b=u.sp&&st>.04&&mg>0,w=m.sp*mg*ez*(.6+.4*Math.sqrt(st))*(b?m.tr.burst:1);v+=(w-v)*Math.min(1,dt*7.5);D+=v*dt;if(mg)st=Math.max(0,st-dt/7.5*(b?m.tr.sprDrain:1)*m.tr.drain)}
 const s=routeAt(m,D),over=(m.rs||0)+D-s[2];let q=mg?[h[0]/mg,h[1]/mg]:[0,0];
 /* straight on, turning upfield at the sideline as anyone would */
 const on=(x,y,d)=>{const room=q[0]>.05?(FW-4-x)/q[0]:q[0]<-.05?(x-4)/-q[0]:1e9,k=cl(room,0,d);return[cl(x+q[0]*k,1,FW-1),y+q[1]*k+(d-k)*dir(m.t),s[2]]};
 if(m.off>=2.8)return on(m.x,m.y,D);
 if(over>0&&mg){if(s[2]-m.rs<1)return on(m.x,m.y,D);/* already at the end: wherever he is heading */
  const n=m.path.length,a=m.path[n-1],b=n>1?m.path[n-2]:[m.hx,m.hy],l=hyp(a[0]-b[0],a[1]-b[1])||1;q=[(a[0]-b[0])/l,(a[1]-b[1])/l];if(q[1]*dir(m.t)>-.4)return on(s[0],s[1],over)}/* a curl stops at its end */
 return s}
function throwToRoute(p,m,near,t){let T=.6,s;for(let n=0;n<6;n++){s=youAt(m,T);T=Math.max(.42,hyp(s[0]-p.x,s[1]-p.y)/23)}
 let op=6;for(const d of P)if(d.t!=p.t)op=Math.min(op,hyp(d.x+d.vx*T*.6-s[0],d.y+d.vy*T*.6-s[1]));
 if((m.rs>Math.min(7,s[2]*.5)&&t>1.1&&op>4.2-t*.9)||t>3.1||(near<2.3&&t>.6)){throwTo(p,s[0],s[1],m.off>=2.8?1.2:0);B.you=m}}
function qbAI(p,dt){
 if(B.by!=p)return[0,0];const o=G.off,f=dir(o);G.qbv+=dt;const t=G.qbv,E=DF().err;let near=9;for(const d of P)if(d.t!=o&&!d.eng&&!d.down)near=Math.min(near,d2(d,p));
 if(G.play.run){if(t>.35)throwTo(p,P[3].x,P[3].y);return[0,-f*.2]}
 const you=human(o)&&U[o].c;if(you&&you!=p&&you.path){throwToRoute(p,you,near,t);if(B.by!=p)return[0,0]}else{
 if(G.scr)return runAI(p);
 p.think=(p.think||0)-dt;if((t>1.35||near<4.5&&t>.5)&&p.think<=0){p.think=.42-O.diff*.1;let b=null,bs=-9;for(let i=2;i<4;i++){const m=P[i];let T=.6,x,y;for(let n=0;n<3;n++){x=m.x+m.vx*T*.95;y=m.y+m.vy*T*.95;T=Math.max(.42,hyp(x-p.x,y-p.y)/23)}if(x<.8||x>FW-.8||yl(o,y)>109)continue;let op=6;for(const d of P)if(d.t!=o)op=Math.min(op,hyp(d.x+d.vx*T*.6-x,d.y+d.vy*T*.6-y));const s=op+cl((y-G.los)*f,-3,14)*.035;if(s>bs){bs=s;b=[x,y,op]}}
  if(b&&(b[2]>4.9-t*.5||(near<4.5&&b[2]>2.6)||(near<2.4&&b[2]>1.5)))return throwTo(p,b[0],b[1],E*.55+(near<3?1.3:0)),[0,0];
  if((t>3.6||near<2.2)&&R()<.3)G.scr=true}}
 if(near<3.2){const d=P.filter(q=>q.t!=o&&!q.eng).sort((a,b)=>d2(a,p)-d2(b,p))[0];if(d){const m=d2(d,p)||1;return[(p.x-d.x)/m*.8,(p.y-d.y)/m*.3]}}
 return t<.7?[0,-f*.6]:[0,0]}

/* ---------- Simulation ---------- */
function move(p,v,dt,k=1){const c=B.by==p,mul=(.6+.4*Math.sqrt(p.stam))*k,tx=v[0]*p.sp*mul,ty=v[1]*p.sp*mul,q=Math.min(1,dt*(c?6.5:7.5));p.vx+=(tx-p.vx)*q;p.vy+=(ty-p.vy)*q;p.x+=p.vx*dt;p.y+=p.vy*dt;
 const s=hyp(p.vx,p.vy);p.ph+=s*dt*2.1;if(s>.7){const a=Math.atan2(p.vx,p.vy);let d=(a-p.a+Math.PI*3)%TAU-Math.PI;p.a+=d*Math.min(1,dt*12)}
 if(live()){if(s>p.sp*.4&&!(G.kick&&!B.by))p.stam=Math.max(0,p.stam-dt/(c||isC(p)?7.5:15)*(p.spr?p.tr.sprDrain:1)*p.tr.drain);else p.stam=Math.min(1,p.stam+dt/7)}}
function face(p,a,dt){let d=(a-p.a+Math.PI*3)%TAU-Math.PI;p.a+=d*Math.min(1,dt*8)}
function hold(p){B={m:'held',by:p,x:p.x,y:p.y,h:0}}
function gotBall(p){hold(p);p.imm=.3;fx('grab');G.run=true;G.runT=0;
 for(const h of[0,1])if(human(h)){if(p.t==h){U[h].c=null;setCtrl(h,p);if(!U[h].head)U[h].head=[0,dir(h)]}else if(!U[h].c)setCtrl(h,P.filter(q=>q.t==h&&!q.down&&!q.eng).sort((a,b)=>d2(a,p)-d2(b,p))[0]||null)}}
function arrive(){
 const k=B.k;if(k=='snap')return hold(B.to);
 if(k=='pitch'){const p=B.to;gotBall(p);const w=p.path&&p.path[p.wi]||[p.x,p.y+dir(p.t)*5],d=hyp(w[0]-p.x,w[1]-p.y)||1;if(isC(p))U[p.t].head=[(w[0]-p.x)/d,(w[1]-p.y)/d];return}
 if(k=='fg')return fgDone();if(k=='ksnap'){B={m:'spot',x:B.x1,y:B.y1,h:0};return}
 const L={x:B.x1,y:B.y1},by=(t,r)=>P.filter(p=>p.t==t&&!p.down&&p.stun<=0&&!p.eng&&d2(p,L)<r+(p.jump>0?.6:0)).sort((a,b)=>d2(a,L)-d2(b,L));
 if(k=='kick'){const g=by(G.off,2.4)[0];if(g)return gotBall(g);const dk=dir(G.kt);B={m:'loose',x:L.x,y:L.y,h:0,vx:rnd(-2,2),vy:dk*rnd(3,6),t:0};return}
 const o=G.off,of=by(o,G.ez&&human(o)?3:2.2).filter(p=>p.slot>1&&p.slot<4),df=by(1-o,1.75);const out=L.x<0||L.x>FW||yl(o,L.y)>110;
 if(out){G.note='Out of bounds';return inc()}
 if(of[0]){let p=.94-(df[0]?.32+(df[0].jump>0?.2:0):0)-(df[1]?.14:0)-(d2(of[0],L)>1.6?.12:0);if(G.ez&&human(o))p=.98;if(R()<p)return gotBall(of[0])}
 if(df[0]&&R()<(of[0]?.3:.5)+(isC(df[0])?.15:0)+(df[0].jump>0?.2:0)-(G.ez?human(o)?.3:-.2:0)){G.stats[1-o].pick++;banner('Intercepted!','',1.2);G.picked=true;return gotBall(df[0])}
 G.note=df[0]?'Broken up':of[0]?'Dropped':'Incomplete';inc()}
function inc(){B={m:'loose',x:B.x1,y:B.y1,h:0,vx:rnd(-3,3),vy:rnd(-3,3),t:0,dead:1};endPlay('inc',G.off,G.los)}
function burst(p){if(p)fx('burst',p.x,p.y,p.t)}
let shots=[];function confetti(p){const t=G.tm[p.t?1:0],c=[...new Set([t.c1,t.c2,t.c3,mix(t.c1,'#ffffff',.35),mix(t.c2,'#ffffff',.3)])];const gold=has(t,3);shots.push({y:own(p.t,100),f:dir(p.t),t:0,c:gold?[GOLD,GOLD,'#f6d888','#fff3c4','#a3761f']:c,n:0,q:gold?600:300})}
function paper(dt){for(const q of shots){q.t+=dt;while(q.n<Math.min(q.t,1.7)*(q.q||300)){const s=q.n++%2;parts.push({x:s?FW+5:-5,y:q.y+q.f*rnd(-36,9),vx:(s?-1:1)*rnd(12,62),vy:rnd(-9,9),t:rnd(4,6.5),c:pickOf(q.c),r:R()*6})}}shots=shots.filter(q=>q.t<1.7);
 const k=Math.pow(.09,dt);for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=k;p.vy*=k;p.t-=dt;const v=Math.abs(p.vx)+Math.abs(p.vy);if(v>1.2){p.r+=dt*(4+v*.25);p.y+=Math.sin(p.r)*dt*1.5}}parts=parts.filter(p=>p.t>0);
 for(const p of parts){const[a,b]=toS(p.x,p.y);if(a<-4||a>W+4||b<-4||b>H+4)continue;box(cx,a,b,p.t<.3?1:Math.sin(p.r)>0?3:2,p.t<.3?1:Math.cos(p.r*1.3)>0?3:1,p.c)}}
function step(dt){
 if(!G)return;G.t+=dt;if(G.toss)return tossStep(dt);
 const due=[];G.q8=G.q8.filter(e=>(e[0]-=dt)>0||(due.push(e[1]),false));due.forEach(f=>f());
 const st=G.st;if(st=='replay'){if(G.t>G.rd||G.sk==(G.mode==3?3:1)){G.sk=0;leave(G.rf)}return}
 if(st=='prac'&&G.prac.clk)G.pc=Math.max(1,G.pc-dt);
 if(st=='pre0'){G.pc=Math.max(G.tut?1:0,G.pc-dt);if(!G.pc)for(const t of[0,1]){const q=G.pend[t];if(q&&q.k=='meter'){G.pend[t]=null;q.cb(rnd(-.7,.7))}}}
 if(st=='select'||st=='pre'){if(!G.prac||G.prac.clk)G.pc=G.tut?Math.max(1,G.pc-dt):G.pc-dt;if(G.clkRun&&!G.pat&&!G.tut){G.clock=Math.max(0,G.clock-dt);if(G.clock<=0){G.pend=[null,null];G.q8=[];G.st='wait';clearCtrl();fx('whistle');return advance(toSelect)}}
  const o=G.off;if(G.pc<=0&&human(o)){G.pend=[null,null];G.q8=[];clearCtrl();return foul('Delay of game',o,5)}
  if(st=='select'&&human(1-o)&&!G.dp&&(human(o)?G.play&&G.t>Math.max(4,G.tPick+1.5):G.pc<=3&&!G.tut)){G.dp=pickOf(DEFS);G.pend[1-o]=null;set()}
  if(G.st=='pre'&&G.clkRun&&!G.pat&&G.q%2==0&&G.clock<20&&G.clock>2)for(const t of[0,1])if(!human(t)&&G.to[t]&&G.score[t]<=G.score[1-t]&&R()<dt*.7)return timeout(t);
  if(G.st=='pre'&&!human(G.off)&&G.t>G.botSnap&&ready())snap()}
 if(st=='intro'&&(G.t>4.4||G.t>.5&&P.every(p=>hyp(p.x-p.hx,p.y-p.hy)<.4)))return newToss();
 if(st=='half'){if(G.t>HALF||G.sk==(G.mode==3?3:1)){G.sk=0;G.st='wait';kickoff(G.first)}return}
 if(G.onSet&&st=='pre0'&&(G.t>5||G.t>.6&&P.every(p=>hyp(p.x-p.hx,p.y-p.hy)<.35))){const f=G.onSet;G.onSet=null;after(.45,f)}
 if(st!='live'){for(const p of P){if(st=='dead'){if(p.jump>0)p.jump-=dt;if(p.dive>0){p.dive=0;p.down=1}}const ease=p.run||cl(hyp(p.x-p.hx,p.y-p.hy)/1.4,8.5,15);if(p.down>0&&st=='dead'){p.vx*=.9;p.vy*=.9;continue}if(st=='dead'||st=='fly'){const h=st=='dead'&&G.cel&&P[G.cel[0]];if(h&&h!=p&&h.t==p.t&&!p.out&&G.t>.3){/* the team runs over to celebrate */const a=p.slot/5*TAU,x=cl(h.x+Math.cos(a)*2.7,1,FW-1),y=h.y+Math.sin(a)*2.5;move(p,seek(p,x,y,.5),dt,1.6);if(hyp(p.x-x,p.y-y)<1){face(p,Math.atan2(h.x-p.x,h.y-p.y),dt);if(p.jump<=0&&R()<dt*2.4)p.jump=JT}}else move(p,[0,0],dt);continue}if(p.hx==null)continue;const s=p.sp;p.sp=ease;move(p,seek(p,p.hx,p.hy,.15),dt);p.sp=s;p.stam=Math.min(1,p.stam+dt*.04);if(hyp(p.vx,p.vy)<.8)if(st!='leave')face(p,p.fx!=null?Math.atan2(p.fx-p.x,p.fy-p.y):p.t?Math.PI:0,dt)}
  if(B.m=='loose'){B.x+=B.vx*dt;B.y+=B.vy*dt;B.vx*=.95;B.vy*=.95}}
 if(B.m=='air'){B.t+=dt;if(B.k=='pitch'){B.x1=B.to.x;B.y1=B.to.y}
  /* a throw to you bends a little while it is young, as if he saw your last step before letting go */
  if(B.you&&B.t<B.T*.6){const w=youAt(B.you,B.T-B.t),dx=w[0]-B.x1,dy=w[1]-B.y1,d=hyp(dx,dy);if(d>.05&&d<9){const n=Math.min(d,dt*5)/d;B.x1+=dx*n;B.y1+=dy*n}}
  const k=Math.min(1,B.t/B.T);B.x=B.x0+(B.x1-B.x0)*k;B.y=B.y0+(B.y1-B.y0)*k;B.h=4*B.pk*k*(1-k)+.8*(1-k);if(k>=1)arrive()}
 if(G.st!='live')return;
 if(!G.pat&&!G.prac&&!(G.kick&&B.m=='air'))G.clock=Math.max(0,G.clock-dt);if(G.run)G.runT+=dt;
 watchFoul();for(const u of U){if(u.sv){u.touched=true;u.head=u.sv}else if(u.touched&&u.stop)u.head=[0,0]}
 const df=DF();
 for(const p of P){if(p.out)continue;p.spr=false;for(const k of['stun','imm','fol','jump','jc','hot'])if(p[k]>0)p[k]-=dt;
  if(p.down>0){p.down-=dt;p.vx*=.85;p.vy*=.85;continue}
  if(p.dive>0){p.dive-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.dive<=0){if(B.by==p){p.down=2;return endPlay('tackle',p.t,p.y)}p.down=1}continue}
  if(p.stun>0){move(p,[0,0],dt);continue}
  if(p.jump>0){const s=hyp(p.vx,p.vy);move(p,s>1?[p.vx/s,p.vy/s]:[0,0],dt);continue}
  if(p.eng){const e=p.eng;if(p.shed!=null){const me=isC(p),sv=me&&U[p.t].sv;p.shed-=dt*(me&&!lineman(p)?1.7:1);const c=B.by||(G.kick?{x:B.x,y:B.y}:P.find(m=>m.t==G.off&&m.role=='QB'));const v=sv?sv:seek(p,c.x,c.y,0);p.vx=v[0]*.9;p.vy=v[1]*.9;p.x+=p.vx*dt;p.y+=p.vy*dt+dir(e.t)*.35*dt;face(p,Math.atan2(e.x-p.x,e.y-p.y),dt);p.ph+=dt*7;
    if(p.shed<=0||e.eng!=p||e.down>0){p.eng=null;p.shed=null;p.imm=1.1;if(e.eng==p){e.eng=null;e.stun=p.won?1.1:.45}if(p.won)p.hot=1.3;p.won=0}}
   else{const a=Math.atan2(e.x-p.x,e.y-p.y);p.x=e.x-Math.sin(a)*1.25;p.y=e.y-Math.cos(a)*1.25;face(p,a,dt);p.ph+=dt*7;}continue}
  let v,k=1;const bot=!human(p.t);if(bot&&p.t!=(B.by?B.by.t:G.off))k=df.s;
  if(G.ez)k*=human(p.t)?1.03+.02*G.ez:p==B.by?.9-.05*G.ez:1;if(p.hot>0)k*=1.3;const u=U[p.t];if(u.c==p&&(u.touched||B.by==p)){v=u.head||[0,0];if(u.sp&&p.stam>.04&&(v[0]||v[1])){k*=p.tr.burst;p.spr=true}}else if(u.c==p&&p.t==G.off&&!G.kick&&!G.run&&p.role!='QB')v=[0,0];/* you run the route yourself */else v=ai(p,dt);
  if(G.st!='live')return;move(p,v,dt,k)}
 for(const p of P)p.pw=p.eng&&lineman(p)?p.shed!=null?n2(cl(p.shed/(p.s0||1),.02,1)):n2(cl(1-p.eng.shed/(p.eng.s0||1),.02,1)):0;
 /* contact */
 const c=B.by,bt=c?c.t:G.off;
 for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i],b=P[j];if(a.out||b.out||a.down>0||b.down>0||a.jump>0||b.jump>0)continue;const dx=b.x-a.x,dy=b.y-a.y,d=hyp(dx,dy)||.01;
  if(a.t!=b.t&&d<1.6&&!a.eng&&!b.eng&&a!=c&&b!=c){const bl=a.t==bt?a:b,q=a.t==bt?b:a;const ok=!(B.m=='air'&&B.k=='pass')&&!(bl.role=='QB'&&!G.run)&&(G.run||bl.role=='OL'||(G.play&&G.play.run&&bl.slot==2));
   if(ok&&q.imm<=0&&q.dive<=0&&bl.stun<=0&&q.stun<=0){q.eng=bl;bl.eng=q;q.shed=(bl.role=='OL'?(G.play&&G.play.run?rnd(2.6,5.4):rnd(1.7,3.6)):rnd(.9,2.1))*(G.ez?human(bl.t)?1.6:.6:human(bl.t)?1.25-O.diff*.15:1);q.s0=q.shed;q.won=0;continue}}
  if(d<1.15&&a!=c&&b!=c&&a.eng!=b){const m=(1.15-d)/2/d;a.x-=dx*m;a.y-=dy*m;b.x+=dx*m;b.y+=dy*m}}
 for(const p of P)if(p!=c&&!p.out){p.x=cl(p.x,.2,FW-.2);p.y=cl(p.y,-9.8,109.8)}
 if(B.m=='loose'){B.t+=dt;B.x=cl(B.x+B.vx*dt,.5,FW-.5);B.y+=B.vy*dt;B.vx*=.97;B.vy*=.97;B.h=Math.abs(Math.sin(B.t*7))*Math.max(0,1.2-B.t);const rt=G.off,y=yl(rt,B.y);
  if(y<-9.5||(y<0&&B.t>1.1))return endPlay('touchback',rt,own(rt,0));const g=P.filter(p=>!p.down&&!p.eng&&hyp(p.x-B.x,p.y-B.y)<1.3)[0];
  if(g&&B.t>.2){if(g.t==G.kt)return endPlay(y<=0?'touchback':'tackle',rt,B.y);return gotBall(g)}if(B.t>7)return endPlay('tackle',rt,B.y);return}
 if(!c)return;B.x=c.x;B.y=c.y;
 if(!G.kick&&c.t==G.off&&c.role=='QB'&&!G.crossed&&(c.y-G.los)*dir(c.t)>.3){G.crossed=true;G.run=true;G.runT=0}
 if(yl(c.t,c.y)>=100)return endPlay('td',c.t,c.y);
 if(c.x<.1||c.x>FW-.1||yl(c.t,c.y)<-9.9){c.x=cl(c.x,.1,FW-.1);return endPlay('oob',c.t,c.y)}
 for(const p of P)if(p.t!=c.t&&!p.eng&&p.down<=0&&p.stun<=0&&d2(p,c)<reach(p)&&c.imm<=0){
  if(c.jump>0){p.stun=p.dive>0?1.1:.55;p.dive=0;c.imm=.12;if(human(c.t))banner('Jumped him!','',.8);continue}
  const brk=G.ez&&human(c.t)?.3+.1*G.ez:G.ez&&human(p.t)?0:(human(c.t)?.17-O.diff*.03:human(p.t)?df.brk*.8:.12)*(p.dive>0?.35:1)*(.4+c.stam*.8)*(isC(p)&&human(p.t)?.65:1);
  if(R()<brk){p.stun=.95;p.dive=0;c.imm=.5;if(human(c.t))banner('Broken tackle','',.8);continue}
  fx('hit');c.down=2;p.down=1.6;p.jump=c.jump=0;p.a=Math.atan2(c.x-p.x,c.y-p.y);return endPlay('tackle',c.t,c.y)}}

/* ---------- Touchdown dances. Drawn over the scorer, t seconds in ---------- */
const TRC={2:['#fff3c4','#ffe08a','#f0b23a','#dd7a2e','#c5432c','#8e2c2c','#5b2a2a'],3:['#c5432c','#dd7a2e','#f0d46a','#6fa553','#4b78b0','#5b3a8c','#e58fa8'],4:['#ffffff','#e4f3f5','#c3e3ea','#94c8d8','#6aa3c4','#4b78b0','#36568c'],6:['#f3ecd8','#dcd8cc','#bfbcb4','#a19f9b','#86858a','#6d6d75','#575862']};
/* one puff of the ball trail, i = 1 (at the ball) to 7. n picks the trail, two = the team's two colors, z = size */
function puff(g,x,y,i,n,two,z=1){const c=n==5?two[i%2]:TRC[n]?TRC[n][i-1]:CREAM;
 if(n==6)return disc(g,x,y,(1+i*.55)*z,(1+i*.55)*z,c);
 if(n==7){const q=i%3-1,X=R0(x+q*3*z),Y=R0(y+((i*5)%3-1)*2*z),w=i%2?1:0;box(g,X-w-1,Y,3+w*2,1,i%2?'#ffe08a':'#ffffff');box(g,X,Y-w-1,1,3+w*2,i%2?'#ffe08a':'#ffffff');return}
 if(n==8)return ring(g,x+(i%2?2:-2)*z,y,(1.5+i%3)*z,i%2?'#cfe6ea':'#ffffff',1);
 const w=(n>1?3:2)*z;box(g,x-w/2,y-w/2,w,w,c)}
function crownArt(g,x,y,D){box(g,x-5*D,y-D,10*D,7*D,INK);for(const d of[-5,-1,3])box(g,x+d*D,y-4*D,3*D-D/2,4*D,INK);box(g,x-4*D,y,8*D,5*D,'#ffd75e');for(const d of[-4,0,3])box(g,x+d*D-(d==0?D/2:0),y-3*D,D,4*D,'#ffd75e');box(g,x-3*D,y+3*D,D,D,BRICK);box(g,x,y+3*D,D,D,'#4b78b0');box(g,x+2*D,y+3*D,D,D,BRICK)}
function dance(g,x,y,a,s,k,skin,n,t,crown){const o={skin,ph:0,ball:true},fx=Math.sin(a),fy=-Math.cos(a);let loose=null;
 if(n==0){if(t<.55)o.lift=Math.sin(Math.PI*t/.55);else{const u=t-.55;o.ball=false;o.ph=Math.sin(u*9)*1.5;o.lift=Math.abs(Math.sin(u*5))*.35;loose=[x+s*(1.1+u*.9),y+s*.7,Math.abs(Math.sin(u*6))*22*Math.exp(-u*1.3),u*16]}}
 else if(n==1){a+=t*9;o.lift=.25+.15*Math.sin(t*9);o.ph=1.5}
 else if(n==2){const u=(t%1.05)/.72;if(u<1){o.lift=Math.sin(Math.PI*u)*1.7;if(u>.28&&u<.74){o.dive=true;a+=Math.PI*(u>.5?1:0)}x-=fx*s*u*1.2;y-=fy*s*u*1.2}else o.ph=1.2;const c=Math.min(2,t/1.05|0);x-=fx*s*c*.5;y-=fy*s*c*.5}
 else if(n==3){const q=t*3.2|0;a+=[0,1,1,2,3,3,0,2][q%8]*Math.PI/2;o.ph=q%2?1.5:-1.5}
 else if(n==4){const u=Math.min(t,2.6);x-=fx*u*s*1.1;y-=fy*u*s*1.1;o.ph=t*7}
 else if(n==6){const q=t*7|0,k=q%10;a+=(k<7?k*.27:(9-k)*.8)-.8;o.ph=1.5}
 else if(n==7){const u=(t%1.5)/1.2,b=(t/1.5|0)%2?-1:1;if(u<1){a+=b*u*TAU;o.lift=Math.sin(Math.PI*u)*.5;o.dive=u>.2&&u<.8;x+=s*3*(b>0?u:1-u)}else{o.ph=1.4;x+=b>0?s*3:0}}
 else if(n==8){const q=t*2.6;x+=Math.sin(q)*s*2.3;y+=(1-Math.cos(q))*s*1.5*(fy||-1);a=Math.atan2(Math.cos(q),-Math.sin(q)*(fy||-1));o.ph=t*13}
 else if(n==9){const u=(t%.95)/.95;o.ball=false;o.ph=u<.2||u>.85?1.5:0;loose=[x+s*.5,y-s*.3,Math.sin(Math.PI*u)*s*3.4,t*12]}
 else if(n==10){o.down=true;o.ball=false;a+=t*8.5}
 else if(n==11){const u=(t%.6)/.6;o.lift=Math.sin(Math.PI*u)*1.5;a+=(t/.6|0)*Math.PI/2;o.ph=u<.15?1.5:0}
 else{const u=t*5.5;o.dive=true;o.ball=false;o.lift=Math.max(0,Math.sin(u))*.6;const f=(t%2.6)*.9;x+=fx*s*f;y+=fy*s*f}
 sprite(g,x,y,a,s,k,o);if(crown)crownArt(g,x,y-(o.lift||0)*s*.5-s*1.35,1);if(loose){disc(g,loose[0]+2,loose[1]+2,3,2,'rgba(24,30,34,.35)');ball(g,loose[0],loose[1]-loose[2],3.2,loose[3])}}
/* ---------- Instant replay. Each phone films the play as it sees it, about 30 pictures a second, then plays its own film ---------- */
let rec=[],film=null;
function record(){if(AUTO||!live())return;const l=rec[rec.length-1];if(l&&(G.snaps!=l.n||G.t<l.t-.6))rec=[];else if(l&&G.t-l.t<.03)return;/* a friend's clock can step back a hair, which is not a new play */if(rec.length>420)rec.shift();
 rec.push({t:G.t,n:G.snaps,run:G.run,thr:G.thrown,kick:G.kick,b:{...B,by:P.indexOf(B.by),to:null,you:null},p:P.map(p=>[p.x,p.y,p.a,p.ph,p.down,p.dive,p.jump])})}
/* the part worth seeing: the end of the run, starting before the catch if there was one, or the interception itself */
function cut(){const e=rec[rec.length-1].t,s0=rec[0].t;let c=null;for(let i=1;i<rec.length;i++)if(rec[i-1].b.k=='pass'&&rec[i-1].b.m=='air'&&rec[i].b.m=='held')c=rec[i].t;
 return G.cel?[Math.max(s0,e-5,Math.min(e-3,c==null?e-3:c-1.2)),e]:[Math.max(s0,(c??e)-1.8),Math.min(e,(c??e)+1.3)]}
function replayOn(force){const[a,b]=cut();G.st='replay';G.t=0;G.sk=0;G.rf=force;G.rd=n2(Math.max(1.2,(b-a)/.6)+.5)}
function replay(dt){if(!film||film.id!=G.gid+'/'+G.snaps+'/'+G.score+'/'+G.rk)film=rec.length>2?{id:G.gid+'/'+G.snaps+'/'+G.score+'/'+G.rk,w:cut(),r:rec,fresh:1}:null;if(!film){base();return}
 const[a,b]=film.w,t=a+(b-a)*cl(G.t/(G.rd-.5),0,1),r=film.r;let i=1;while(i<r.length-1&&r[i].t<t)i++;const f=r[i-1],h=r[i],k=cl((t-f.t)/((h.t-f.t)||1),0,1),mixN=(p,q)=>p+(q-p)*k;
 const men=P.map((p,j)=>{const u=f.p[j],v=h.p[j]||u;if(!u)return{...p,out:true};return{...p,x:mixN(u[0],v[0]),y:mixN(u[1],v[1]),a:u[2]+((v[2]-u[2]+Math.PI*3)%TAU-Math.PI)*k,ph:mixN(u[3],v[3]),down:u[4],dive:u[5],jump:mixN(u[6],v[6]),stun:0,pw:0,vx:0,vy:0}});
 const same=f.b.m==h.b.m&&f.b.k==h.b.k,bl={...f.b,by:men[f.b.by]||null};if(same)for(const q of['x','y','h','t'])if(f.b[q]!=null&&h.b[q]!=null)bl[q]=mixN(f.b[q],h.b[q]);
 const keep=[P,B,G.st,G.t,G.run,G.thrown,G.cel,G.kick];P=men;B=bl;G.st='live';G.t=9;G.run=f.run;G.thrown=f.thr;G.cel=null;G.kick=f.kick;if(film.fresh){film.fresh=0;parts=[];shots=[];cam.sy=bl.y??cam.sy}
 try{draw(dt)}finally{[P,B,G.st,G.t,G.run,G.thrown,G.cel,G.kick]=keep}
 base();const tag=still('replaytag',92,24,g=>{box(g,0,0,92,24,INK);box(g,2,2,88,20,BRICK);for(let i=0;i<6;i++)box(g,8+i,6+i,1,12-i*2,CREAM);g.drawImage(words('REPLAY',21,CREAM),20,1)});cx.drawImage(tag,R0((W-92)/2),R0(H*.76))}

/* ---------- Drawing the game ---------- */
function draw(dt){
 cx.imageSmoothingEnabled=false;if(!G)return title(dt);if(G.st=='half')return halftime(dt);if(G.st=='replay')return replay(dt);hb=-1;
 const flip=cam.f<0,o=G.off,up=(live()&&B.by?B.by.t:G.kick&&B.m=='air'&&B.k=='kick'?1-G.kt:o),fw=dir(up)*cam.f;
 const pass=!G.kick&&!G.fg&&live()&&!G.run&&(B.by||B.k=='snap'||B.k=='pass'),off=mine(o);
 let ty=B.y,an=G.st=='prac'?(G.tut?.4:.27):G.st=='select'?(G.pend[mineT()]?.36:.5):fw>0?.7:.42;
 if(B.m=='air'&&B.k=='kick')ty=B.y+(B.y1-B.y)*(mine(G.kt)?.55:Math.min(1,B.t/B.T*2.4));
 if(G.st=='coin'||G.st=='intro'){an=.6;ty=50}if((G.st=='pre'||G.st=='pre0'||G.st=='kicking')&&!G.kick)ty=G.los;if(G.fg)an=.72;if(ty==null)ty=G.los;
 if(G.kick&&!B.by){if(mine(G.kt))an=B.k=='kick'?.2:.45;if(B.k=='kick'&&!mine(G.kt))an=.66}
 /* passing: hold on the quarterback, low on the screen, with the field open ahead of him */
 if(pass){const q=P.find(p=>p.t==o&&p.role=='QB');if(q){ty=q.y;an=off?.73:.36}}
 /* a touchdown: swing to the scorer and leave room above the end zone for the crowd */
 const hero=G.st=='dead'&&G.cel?P[G.cel[0]]:null,over9=hero&&dir(hero.t)*cam.f>0?10:0;if(hero){ty=hero.y;an=over9?.43:.6}
 view(VIEW);
 const q=1-Math.exp(-dt*(live()?5:3.5));cam.an+=(an-cam.an)*q*.8;{const a=H*cam.an/S,b=H*(1-cam.an)/S;ty=flip?cl(ty,a-20-over9,120-b):cl(ty,b-20,120-a+over9)}cam.sy+=(ty-cam.sy)*q;{const c=H*cam.an;cam.y=(at(cx,c+cam.f*cam.sy*S)-c)*cam.f/S}
 let sx=0,sy=0;if(cam.sh>0){cam.sh-=dt;sx=at(cx,rnd(-1,1)*cam.sh*5);sy=at(cx,rnd(-1,1)*cam.sh*5)}
 base();if(sx||sy){cx.fillStyle='#2b313b';cx.fillRect(0,0,W,H);cx.translate(sx,sy)}
 const fo=R0((W-FP)/2);if(!flip)cx.drawImage(field,fo,at(cx,toS(0,120)[1]));else{cx.save();cx.translate(W-fo,at(cx,toS(0,-20)[1])+140*S);cx.rotate(Math.PI);cx.drawImage(field,0,0);cx.restore()}
 {const e=R0(toS(0,flip?-20:120)[1]);if(e>0){const c=still('crowd'+[W,fans(),G.tm[0].name,G.tm[1].name].join(),W,96,g=>stands(g,0,W,96,null,G.tm[ME],G.tm[flip?0:1]));cx.drawImage(c,0,e-96)}}
 const scr=!G.kick&&!G.fg&&['select','pre','live'].includes(G.st);
 if(scr)for(const[y,c]of[[G.los,'#3f6ea6'],[G.fd,GOLD]])if(!(G.pat&&y==G.fd))box(cx,S+(W-W0)/2,toS(0,y)[1]-1,FW*S,2,c);
 /* routes: faint chalk dashes */
 const ra=G.st=='pre'?.62:live()?Math.max(0,.6-G.t*.36):0,mineP=mine(o)&&myC(),lit=mineP&&mineP.role!='QB'&&!G.run&&!G.kick&&mineP.path?mineP:null;
 if(scr&&G.play&&mine(o)&&!legend()&&(G.st=='pre'||live())){for(const p of offP())if(p.path&&p!=lit&&O.routes&&ra>0){cx.globalAlpha=lit?ra*.6:ra;arrow(cx,[[p.hx,p.hy],...p.path].map(w=>toS(cl(w[0],1,FW-1),w[1])),G.play.run&&p.slot==3?'#ffe08a':CREAM,1,4,3)}
  if(lit){const q=[[lit.hx,lit.hy],...lit.path].map(w=>toS(cl(w[0],1,FW-1),w[1]));cx.globalAlpha=.11;arrow(cx,q,'#ffe08a',4);cx.globalAlpha=.72;arrow(cx,q,'#ffe08a',1,5,2)}cx.globalAlpha=1}
 if(scr&&G.st=='pre'&&mine(1-o)&&G.dp){cx.globalAlpha=.6;for(const p of defP()){if(!p.job)continue;const j=p.job;if(j[0]=='z'){const b=toS(...rel(o,j[1],j[2]));for(let i=0;i<26;i++)if(i%2)box(cx,b[0]+Math.cos(i/26*TAU)*S*3.6,b[1]+Math.sin(i/26*TAU)*S*2.5,2,1,CREAM)}else if(j=='r')arrow(cx,[toS(p.hx,p.hy),toS(p.hx*.6+G.bx*.4,G.los-dir(o)*3)],CREAM,1,3,2)}cx.globalAlpha=1}
 if(B.m=='air'&&(B.k=='pass'||B.k=='kick')){const[a,b]=toS(B.x1,B.y1),r=S*(2.2-B.t/B.T*1.1);disc(cx,a,b,r,r,'rgba(243,236,216,.28)');ring(cx,a,b,r,CREAM)}
 flagStep(dt);offField(dt);
 const my=myC();for(const p of P.filter(p=>!p.out).sort((a,b)=>(b.down>0)-(a.down>0)||(a==B.by)-(b==B.by))){const[a,b]=toS(p.x,p.y),me=p==my;if(b<-20||b>H+20)continue;
  if(G.play&&G.play.run&&p.slot==3&&!G.kick&&p.t==o&&mine(o)&&(!mineP||mineP.role=='QB')&&(G.st=='pre'||(live()&&!G.run&&!G.thrown&&B.k!='pitch'))){const u=.5+.5*Math.sin(performance.now()/130);disc(cx,a,b,S*(1.7+u*.3),S*(1.7+u*.3),'rgba(255,212,104,.6)');ring(cx,a,b,S*(1.9+u*.3),'#ffe08a')}
  if(G.st=='pre'&&!me&&mine(o)&&p.t==o&&p.role!='OL'){const y=b-17+(Math.floor(performance.now()/450)%2);box(cx,a-4,y,9,2,INK);box(cx,a-3,y,7,1,CREAM);box(cx,a-2,y+1,5,1,CREAM);box(cx,a-1,y+2,3,1,CREAM);box(cx,a,y+3,1,1,CREAM)}
  if(me){ring(cx,a,b,S*1.75,CREAM);if(live())ring(cx,a,b,S*1.75,p.stam<.3?BRICK:GOLD,2,p.stam)}
  if(G.st=='dead'&&G.cel&&P[G.cel[0]]==p&&G.t>.25){dance(cx,a,b,p.a+(flip?Math.PI:0),S*1.24,G.kit[p.t],p.skin,G.cel[1],G.t-.25,has(T(p.t),4));continue}
  if(B.by==p&&live()&&has(T(p.t),6)){const f=cam.f,v=hyp(p.vx||0,p.vy||0),j=performance.now()/90|0;if(v>2)for(let i=1;i<6;i++)puff(cx,a-(p.vx/v)*f*(i*5+4)+((j+i*7)%5-2)*1.5,b+(p.vy/v)*f*(i*5+4)+((j*3+i*5)%5-2)*1.5,i+(j&1),7)}
  sprite(cx,a,b,p.a+(flip?Math.PI:0),S*1.24,G.kit[p.t],{ph:p.ph,skin:p.skin,ball:B.by==p,down:p.down>0,dive:p.dive>0,lift:p.jump>0?Math.sin(Math.PI*cl(1-p.jump/JT,0,1)):0});
  if(me&&p.pw>0&&live()){box(cx,a-12,b-18,24,5,INK);box(cx,a-11,b-17,22*(1-p.pw),3,GOLD)}
  if(p.stun>0&&live())for(let i=0;i<3;i++){const t=performance.now()/200+i*2.1;box(cx,a+Math.cos(t)*7,b-8+Math.sin(t)*3,2,2,'#ffe08a')}}
 if(B.m!='held'&&B.m!='none'){const[a,b]=toS(B.x,B.y),h=B.h||0,s=2.6+h*.2;disc(cx,a+h*1.5,b+h*.8+1,s,s*.7,'rgba(24,30,34,.35)');
  if(B.m=='air'){const[c,d]=toS(B.x1,B.y1);if(O.trail&&B.k!='snap'&&B.k!='ksnap'){const[e,f]=toS(B.x0,B.y0);for(let i=1;i<7;i++){const k=(B.t-i*.03)/B.T;if(k<0)break;const hh=4*B.pk*k*(1-k)+.8*(1-k);cx.globalAlpha=.75-i*.1;puff(cx,e+(c-e)*k,f+(d-f)*k-hh*2.1,i,O.trail,[T(G.off).c1,T(G.off).c2])}cx.globalAlpha=1}ball(cx,a,b-h*2.1,s,B.k=='kick'||B.k=='fg'||B.k=='ksnap'?B.t*14:Math.atan2(c-a,b-d))}else ball(cx,a,b-h*2.1,s,B.m=='loose'?(B.t||0)*6:0)}
 drawFlag();paper(dt);
 base();
 if(joy.on&&joy.show){const k=JK,q=JK/.523,jx=joy.x*k,jy=joy.y*k;disc(cx,jx,jy,26*q,26*q,'rgba(32,36,44,.4)');ring(cx,jx,jy,26*q,CREAM,2);const x=jx+joy.dx*20*q,y=jy+joy.dy*20*q;disc(cx,x,y+1,12*q,12*q,INK);disc(cx,x,y,11*q,11*q,CREAM);disc(cx,x-3,y-4,3,2,'#ffffff')}
 else if(tu&&tu.say&&tu.say.drag){/* a ghost thumb showing the drag */const a=performance.now()/1000%2.4,m=cl(a/.7,0,1)*(a>2?0:1),jx=W/2,jy=H*.84,x=jx+Math.sin(a*1.6)*18*m,y=jy-20*m;cx.globalAlpha=.8;disc(cx,jx,jy,26,26,'rgba(32,36,44,.4)');ring(cx,jx,jy,26,CREAM,2);disc(cx,x,y,12,12,INK);disc(cx,x,y,11,11,CREAM);cx.globalAlpha=1}
}
let flag=null;function flagStep(dt){if(!G.fl)flag=null;else if(!flag||flag.id!=G.fl.id){const x1=+G.fl.x,y1=+G.fl.y,x0=x1<FW/2?-3:FW+3;flag={id:G.fl.id,x0,y0:y1-dir(G.off)*3,x1,y1,t:0,T:.55+Math.abs(x1-x0)/32}}if(flag)flag.t+=dt}
function drawFlag(){if(!flag)return;const k=Math.min(1,flag.t/flag.T),[a,b]=toS(flag.x0,flag.y0),[c,d]=toS(flag.x1,flag.y1),h=Math.sin(Math.PI*k)*16,x=a+(c-a)*k,y=b+(d-b)*k,Y1='#ffd62e',Y2='#c79a12';
 if(k<1){disc(cx,x+h*.3,y+2,3,1.5,'rgba(24,30,34,.35)');const w=Math.sin(flag.t*26),ang=Math.atan2(d-b,c-a);box(cx,x-1,y-h-1,3,3,INK);box(cx,x,y-h,2,2,Y2);for(let i=1;i<5;i++)box(cx,x-Math.cos(ang)*i*1.6+(i%2?w:-w),y-h-Math.sin(ang)*i*1.6+(i%2?-w:w),i<4?3:2,2,i%2?Y1:'#ffe773')}
 else{const p=flag.t-flag.T<.25?1:0;box(cx,x-5,y-3-p,11,8,INK);box(cx,x-4,y-2-p,9,6,Y1);box(cx,x-1,y-3-p,4,2,Y1);box(cx,x+1,y+1-p,4,3,Y2);box(cx,x-3,y-1-p,3,1,'#ffe773');}}
/* ---------- Halftime show, seen from the front row. t runs 0 to 13 seconds ---------- */
const HALF=13.2;let hb=-1;const setCv=new Map(),still=(id,w,h,fn)=>{let c=setCv.get(id);if(!c){if(setCv.size>120)setCv.clear();let g;[c,g]=cvs(w,h);fn(g);setCv.set(id,c)}return c};
const dancer=(k,f)=>still('d'+k.id+f,44,48,g=>{const pk='#e58fa8',pd='#b9607c',sk='#c98d5f';/* f: 0 stand, 1 left kick, 2 right kick */
 const leg=(s,up)=>{if(up){line(g,[22+s*4,32],[22+s*17,22],INK,5);line(g,[22+s*4,32],[22+s*17,22],sk,3);box(g,s>0?37:1,18,6,6,INK);box(g,s>0?38:2,19,4,4,CREAM)}else{box(g,22+s*5-3,31,6,13,INK);box(g,22+s*5-2,31,4,11,sk);box(g,22+s*5-(s>0?2:5),42,7,5,INK);box(g,22+s*5-(s>0?1:4),43,5,3,CREAM)}};
 leg(-1,f==1);leg(1,f==2);box(g,2,17,40,6,INK);box(g,3,18,38,4,sk);disc(g,22,24,11,8,INK);disc(g,22,24,10,7,k.body);box(g,13,20,3,8,k.trim);box(g,28,20,3,8,k.trim);
 for(let i=0;i<7;i++){disc(g,8+i*4.7,32+(i%2),4,3,INK)}for(let i=0;i<7;i++){disc(g,8+i*4.7,31+(i%2),3.4,2.4,i%2?pk:pd)}
 disc(g,22,10,9,9,INK);disc(g,22,10,8,8,k.hel);box(g,21,2,3,7,k.str);box(g,16,9,13,7,INK);box(g,17,10,11,5,sk);box(g,19,11,2,2,INK);box(g,25,11,2,2,INK);box(g,15,14,15,1,'#cfd2cc');box(g,18,16,9,1,'#cfd2cc');box(g,22,14,1,3,'#cfd2cc')});
const frank=(f,mood)=>still('f'+f+mood,46,66,g=>{const bun='#dba155',bd='#a86f2e',dog='#c2502f',dd='#8c321c',mu='#f2c230',x=23;
 const run=mood=='run',l=run?(f%2?-6:6):(f%2?-1:1);line(g,[x-5,48],[x-5-l,60],INK,3);line(g,[x+5,48],[x+5+l,60],INK,3);for(const s of[-1,1]){const q=x+s*5+s*(s>0?l:l);box(g,q-3,59,9,5,INK);box(g,q-2,60,7,3,CREAM)}
 const arm=(s,u)=>{const a=[x+s*10,28],b=[x+s*18,u?14:34];line(g,a,b,INK,3);disc(g,b[0],b[1],4,4,INK);disc(g,b[0],b[1],3,3,CREAM)};if(run){arm(-1,1);arm(1,1)}else{arm(-1,f==1||f==3);arm(1,0)}
 disc(g,x,30,13,24,INK);disc(g,x,30,12,23,bun);box(g,x+6,14,4,30,bd);disc(g,x,28,8,27,INK);disc(g,x,28,7,26,dog);box(g,x+3,10,3,36,dd);for(let i=0;i<13;i++)box(g,x-4+Math.abs((i%6)-3)*2,26+i*2,3,2,mu);
 if(run){disc(g,x-3,13,3,3,CREAM);disc(g,x+4,13,3,3,CREAM);box(g,x-3,13,2,2,INK);box(g,x+4,13,2,2,INK);disc(g,x+1,21,4,3,INK)}else{box(g,x-9,10,19,2,INK);box(g,x-7,11,7,5,INK);box(g,x+2,11,7,5,INK);box(g,x-6,12,2,1,'#8fb3c9');box(g,x+3,12,2,1,'#8fb3c9');f%2?disc(g,x+1,20,4,3,INK):box(g,x-2,20,6,2,INK);if(f%2)box(g,x-1,21,4,1,'#e58fa8')
  box(g,x+15,20,5,11,INK);box(g,x+16,26,3,8,'#555c68');disc(g,x+17,21,4,4,INK);disc(g,x+17,21,3,3,'#aeb4bd')}});
const weiner=(f)=>still('w'+f,58,28,g=>{const b='#8a5228',d='#633716',l=f?2:-2;for(const[x,s]of[[13,1],[18,-1],[36,-1],[41,1]]){box(g,x+s*l-1,17,5,9,INK);box(g,x+s*l,17,3,7,d)}line(g,[7,12],[1,f?3:7],INK,4);line(g,[7,12],[1,f?3:7],b,2);disc(g,26,14,21,6,INK);disc(g,26,14,20,5,b);box(g,10,16,32,2,'#b57b45');disc(g,46,9,7,7,INK);disc(g,46,9,6,6,b);box(g,49,8,9,6,INK);box(g,49,9,8,4,b);box(g,55,8,3,3,INK);box(g,50,13,3,f?6:5,'#e06a7c');disc(g,42,11,3.4,7,INK);disc(g,42,11,2.4,6,d);box(g,48,5,2,3,INK);box(g,38,9,3,9,BRICK)});
const flipDraw=(g,c,x,y,f)=>{g.save();g.translate(R0(x),R0(y));if(f)g.scale(-1,1);g.drawImage(c,-R0(c.width/2),-c.height);g.restore()};
function tune(t){const fast=t>9.4&&t<11.9,sp=fast?.1:.16,b=Math.floor(t/sp);if(b==hb||t>12.6)return;hb=b;const L=[0,-1,7,-1,10,7,5,-1,3,-1,5,3,0,-1,-2,-1],M=[0,3,5,6,7,6,5,3,0,3,5,6,7,10,7,5],n=(fast?M:L)[b%16];if(t>.8&&n>-2&&(n>=0||L[b%16]==-2))tone(392*2**(n/12),sp*.9,'square',.035);if(b%4==0)tone(98*2**([0,0,5,3][(b>>4)%4]/12),sp*1.8,'triangle',.16);if(b%8==4)hiss(.08,.18,1900)}
function halftime(dt){
 view(1);cam.an=.6;const t=G.t,g=cx,fl=R0(H*.62),beat=Math.floor(t/.32),kA=G.kit[0],kB=G.kit[1],bow=t>12;tune(t);base();
 box(g,0,0,W,H,'#1d2536');for(let y=0;y<fl-46;y+=6){box(g,0,y,W,6,(y/6)%2?'#232c40':'#1f2739');for(let x=2;x<W;x+=5){const q=(x*7+y*13)%17;box(g,x,y+1,3,3,['#3a4358','#444c60','#39415a','#4d4a5c'][q%4]);if((q+Math.floor(t*3+x))%23==0)box(g,x+1,y,1,1,'#fff3c4')}}
 /* sweeping lights */
 for(const[i,c]of[[0,T(0).c1],[1,GOLD],[2,T(1).c1]]){const a=W*(.15+.35*i),b=W/2+Math.sin(t*1.7+i*2.1)*W*.36;g.globalAlpha=.2;for(let y=46;y<fl;y+=2){const k=(y-46)/(fl-46),w=3+k*32;box(g,a+(b-a)*k-w/2,y,w,2,mix(c,'#ffffff',.35))}g.globalAlpha=1;box(g,a-6,40,12,8,INK);box(g,a-4,46,8,3,'#fff3c4')}
 /* arch and stage */
 for(let i=0;i<26;i++){const a=Math.PI*(i/25),x=W/2-Math.cos(a)*88,y=fl-6-Math.sin(a)*104;disc(g,x,y,5,5,INK);disc(g,x,y,4,4,(i+(beat>>1))%3?[T(0).c1,T(1).c1][i%2]:'#fff3c4')}
 box(g,8,fl,W-16,5,'#59627a');box(g,8,fl+5,W-16,22,INK);for(let x=12;x<W-14;x+=12)box(g,x,fl+9,8,14,(x/12+beat)%2?BRICK:'#7e2b1e');
 const pass=t>9.9,px=t<9.4?W/2:t<11?W/2+(t-9.4)/1.6*(W*.75):W*1.25-(t-11)/1.1*W*1.7;
 /* the line: number four never learned the dance */
 const xs=[26,64,142,180];xs.forEach((x,i)=>{const down=t>9.65+(i<2?9:(i-2)*.2)||t>11.45+(3-i)*.16&&i<2,k=i%2?kB:kA,odd=i==3;if(t<1.6+i*.2)return;const inn=cl((t-1.6-i*.2)/.35,0,1);
  let f=t<2.6?0:beat%2?0:(beat>>1)%2?1:2;if(odd)f=t<2.6?0:Math.floor(t/.21)%3;if(t>8.4&&!odd&&!bow)f=0;
  if(down&&!(odd&&bow)){g.save();const s=i<2?-1:1,p=cl((t-(i<2?11.45+(3-i)*.16:9.65+(i-2)*.2))/.22,0,1);g.translate(x,fl-13*p);g.rotate(s*p*Math.PI/2);const c=dancer(k,0);g.drawImage(c,-22,-47);g.restore();if(p==1)for(let j=0;j<3;j++){const a=t*5+j*2.1;box(g,x+s*38+Math.cos(a)*8,fl-20+Math.sin(a)*3,2,2,'#ffe08a')}}
  else{const c=dancer(k,odd&&bow?Math.floor(t/.2)%3:f);g.drawImage(c,R0(x-22),R0(fl-47-(1-inn)*60-(f&&t<9?1:0)))}});
 /* the star */
 if(t>2.4&&t<12.3){const up=cl((t-2.4)/1.1,0,1),run=t>9.4,sc=t>8.9,f=run?Math.floor(t*12)%2:beat%4,c=frank(sc?f%2:f,sc?'run':'cool'),hop=run?Math.abs(Math.sin(t*19))*4:sc?(t<9.15?6:0):(beat%2)*2,sway=!sc&&t>3.6?R0(Math.sin(t*2.4)*8):0;
  g.save();g.beginPath();g.rect(0,0,W,fl+(up<1?0:4));g.clip();flipDraw(g,c,px+sway,fl+1-hop+(1-up)*66,run&&t>11);g.restore();
  if(up<1||t<4)for(let i=0;i<14;i++){const a=(t-2.4)*(8+i%5*3);disc(g,W/2+(i-6.5)*(3+a*.35),fl-2-(i*7%9)-a*.25,5-Math.min(4,(t-2.4)*1.6),4-Math.min(3.4,(t-2.4)*1.4),i%2?'#c9cdd6':'#e4e6ea')}
  if(sc&&t<9.5){box(g,px-2,fl-86,5,11,BRICK);box(g,px-2,fl-73,5,4,BRICK)}
  if(!sc&&t>3.6)for(let i=0;i<3;i++){const q=(t*.7+i/3)%1,x=W/2+26+i*6+Math.sin(q*7+i)*5,y=fl-50-q*44;box(g,x,y,2,8,CREAM);disc(g,x-1,y+8,2.5,2,CREAM);if(i)box(g,x,y,5,2,CREAM)}}
 /* a very good dog has noticed the star */
 if(t>7.6&&t<12.6){const x=t<8.6?-30+(t-7.6)*76:t<9.5?46:t<11.15?46+(t-9.5)/1.65*(W+20):W*1.42-(t-11.15)/1.1*W*1.7,mv=t<8.6||t>9.5;flipDraw(g,weiner(mv?Math.floor(t*(t>9.5?14:8))%2:Math.floor(t*5)%2),x,fl+1-(t>9.5?Math.abs(Math.sin(t*17))*3:0),t>11.15);
  if(t>8.6&&t<9.5){const q=Math.floor(t*6)%2,hx=x+22,hy=fl-44-q*2;for(const[r,w]of['01100110','11111111','11111111','01111110','00111100','00011000'].entries())[...w].forEach((b,i)=>{if(b=='1')box(g,hx+i*2-8,hy+r*2,2,2,'#e0526a')})}}
 /* fireworks and paper */
 if(t>3.5&&t<8.3)for(let i=0;i<3;i++){const q=(t*.8+i*.37)%1,n=Math.floor(t*.8+i*.37),x=30+((n*67+i*53)%144),y=78+((n*31+i*17)%50),c=[GOLD,mix(T(0).c1,'#ffffff',.3),mix(T(1).c1,'#ffffff',.3)][i];if(q>.25){g.globalAlpha=cl(1.6-q*1.6,0,1);for(let j=0;j<12;j++){const a=j/12*TAU,r=(q-.25)*30;box(g,x+Math.cos(a)*r,y+Math.sin(a)*r+q*q*8,2,2,c)}g.globalAlpha=1}else box(g,x,fl-(fl-y)*q*4,2,4,'#fff3c4')}
 if(t>11.9)for(let i=0;i<60;i++){const q=(t-11.9)*70,x=(i*47)%W+Math.sin(t*5+i)*3,y=50+(i*29%120)+q-60;if(y>50)box(g,x,y,Math.sin(t*9+i)>0?3:2,2,[T(0).c1,T(1).c1,T(0).c2,T(1).c2][i%4])}
 /* front row */
 box(g,0,fl+27,W,H,'#2c4a35');for(let r=0;r<9;r++)for(let i=-1;i<13;i++){const x=i*17+(r%2)*8+4,y=fl+46+r*16,j=((i*3+r*5+30)%4==beat%4)?3:0,k=(i+r)%2?kA:kB,arm=(i*5+r*3+40)%5==0;if(((i+2)*37+r*61)%100>=fans())continue;if(arm){box(g,x-8,y-9-j,3,11,INK);box(g,x-7,y-8-j,1,9,SK[(i+r+4)%6]);if((i+r)%2)box(g,x-10,y-14-j,7,6,CREAM)}disc(g,x,y+9-j,8,7,INK);disc(g,x,y+9-j,7,6,k.body);disc(g,x,y-j,5.5,5.5,INK);disc(g,x,y-j,4.5,4.5,(i*7+r)%3?['#4a2f1d','#2a2320','#8a5a2c'][(i+r+3)%3]:k.hel)}
 const tt=t<2.3?cl(t/.35,0,1):t>12?cl((t-12)/.25,0,1):0;if(tt){const a=words(t>12?'THANK YOU!':'HALFTIME',t>12?37:46,CREAM),b=words(t>12?'THANK YOU!':'HALFTIME',t>12?37:46,INK),y=R0(-50+tt*(128)),x=R0((W-a.width)/2);for(const[p,q]of[[-2,0],[2,0],[0,-2],[0,2],[0,5],[-2,5],[2,5]])g.drawImage(b,x+p,y+q);g.drawImage(a,x,y);if(t<2.3&&t>.7){const c=words('SHOW',46,'#ffe08a'),d=words('SHOW',46,INK),z=R0((W-c.width)/2);for(const[p,q]of[[-2,0],[2,0],[0,-2],[0,5],[-2,5],[2,5]])g.drawImage(d,z+p,y+34+q);g.drawImage(c,z,y+34)}}
}

/* the referee, who only comes out for the toss */
const ref={on:0,x:16,y:70,vx:0,vy:0,a:0,ph:0};
function offField(dt){const toss=G.st=='intro'||G.st=='coin';if(toss&&!ref.on)Object.assign(ref,{on:1,x:16,y:50+cam.f*17,ph:0,a:cam.f>0?Math.PI:0});
 if(ref.on){const tx=toss?16:FW+5,ty=toss?50+cam.f*7.6:52,d=hyp(tx-ref.x,ty-ref.y),v=toss?4.2:10.5;if(d>.15){const k=Math.min(1,v*dt/d);ref.x+=(tx-ref.x)*k;ref.y+=(ty-ref.y)*k;ref.ph+=v*dt*2.1;face(ref,Math.atan2(tx-ref.x,ty-ref.y),dt)}else{ref.ph=0;face(ref,Math.atan2(16-ref.x,50-ref.y),dt);if(!toss)ref.on=0}
  const[a,b]=toS(ref.x,ref.y);if(ref.on)sprite(cx,a,b,ref.a+(cam.f<0?Math.PI:0),S*1.24,REFK,{ph:ref.ph%TAU,skin:SK[1]})}
 for(const p of leaving){const tx=bench(p.t)*1.25+(p.t?0:-1),dx=tx-p.x,dy=p.ty-p.y,d=hyp(dx,dy)||1,k=Math.min(1,dt*6);p.vx+=(dx/d*p.sp-p.vx)*k;p.vy+=(dy/d*p.sp-p.vy)*k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.ph+=p.sp*dt*2;face(p,Math.atan2(p.vx,p.vy),dt);p.gone=d<.8;const[a,b]=toS(p.x,p.y);if(b>-20&&b<H+20)sprite(cx,a,b,p.a+(cam.f<0?Math.PI:0),S*1.24,G.kit[p.t],{ph:p.ph,skin:p.skin})}
 leaving=leaving.filter(p=>!p.gone)}
/* title screen: a Sunday afternoon kick going up through the posts */
let mt=0,sceneKey='',sky=[],good=0;
function scenery(){const C0=CROWD;const hy=R0(H*.47);sky=[0,1].map(f=>{const[c,g]=cvs(W,H),B2=['#5b8f99','#7aab9f','#a3c0a0','#cfcd9f','#ecd193','#eebb7c'],bh=hy/6;B2.forEach((q,i)=>{box(g,0,i*bh,W,bh+2,q);if(i)for(let y=0;y<4;y++)for(let x=(y%2)*2;x<W;x+=y<2?4:4)box(g,x,i*bh-4+y+(y<2?0:0),y<2?1:2,1,q)});
  disc(g,W*.76,hy*.7,17,17,'#f6e9bd');for(const[x,y,w]of[[14,hy*.52,34],[120,hy*.4,26],[58,hy*.63,22],[168,hy*.5,30]]){box(g,x,y,w,3,'#f1ead6');box(g,x+5,y-3,w*.55,3,'#f1ead6');box(g,x+3,y+3,w*.7,1,'#d9d3b4')}
  const top=hy-44;for(const x of[12,W-20]){box(g,x+3,top-34,2,40,'#4a4f58');box(g,x-4,top-46,16,13,'#4a4f58');for(let i=0;i<6;i++)box(g,x-2+i%3*4,top-44+(i/3|0)*5,3,3,'#f9efc4')}
  for(let r=0;r<7;r++){const y=top+r*6,i=(6-r)*3;box(g,-i*0,y,W,6,r%2?'#434b58':'#3b424e');for(let x=1;x<W;x+=4)if((x*37+r*91+(x*r)%13*7)%100<fans()){const j=(x*31+r*17)%5<2?f:1-f;box(g,x,y+1-j,2,2,SK[(x+r)%6]);box(g,x-(x%2),y+3-j,3,3,C0[(x*5+r*3)%C0.length])}else box(g,x-(x%2),y+3,3,2,'#525b69')}
  box(g,0,top-3,W,3,'#2b313b');for(let x=6;x<W;x+=22){box(g,x,top-13,1,10,'#2b313b');box(g,x+1,top-13+f*(x%4?1:0),6,4,[BRICK,GOLD,'#4b6f96'][x%3])}
  box(g,0,hy-2,W,11,'#26334a');for(let x=3,i=0;x<W;x+=30,i++){const c=[BRICK,CREAM,GOLD,'#4b6f96'][i%4];box(g,x,hy,26,7,c);box(g,x+3,hy+2,20-i%3*4,1,INK);box(g,x+3,hy+4,12+i%3*4,1,INK)}box(g,0,hy+9,W,2,CREAM);
  const y0=hy+11,n=13;for(let i=n;i>=0;i--){const y=y0+(H-y0)*Math.pow(i/n,1.75),e=y0+(H-y0)*Math.pow((i+1)/n,1.75);box(g,0,y,W,e-y+1,i%2?TURF[O.turf][1]:TURF[O.turf][2]);if(i)box(g,0,y,W,1+i/5,TURF[O.turf][3])}
  for(let y=y0;y<H;y++){const k=(y-y0)/(H-y0),w=1+k*4;for(const s of[-1,1]){const x=W/2+s*(W*.3+k*W*.62);box(g,x-w/2,y,w,1,TURF[O.turf][3]);if(((Math.pow(k,.57)*52)|0)%2)box(g,W/2+s*(W*.075+k*W*.2)-w/2,y,w,1,TURF[O.turf][3])}}
  const px=W/2,by=hy+24;box(g,px-26,by+1,60,3,'rgba(24,30,34,.3)');box(g,px-3,by-22,6,24,BRICK);box(g,px+1,by-22,2,24,'#93301f');const bar=by-46,Gd='#a97a20';box(g,px-2,bar,4,26,GOLD);box(g,px+1,bar,1,26,Gd);box(g,px-38,bar-3,76,4,GOLD);box(g,px-38,bar,76,1,Gd);for(const s of[-38,35]){box(g,px+s,bar-66,3,66,GOLD);box(g,px+s+2,bar-66,1,66,Gd)}for(const s of[-37,36])box(g,px+s,bar-70,4,3,BRICK);return c})}
function title(dt){view(1);const k=[W,H,O.turf,fontsIn,fans(),O.sel].join();if(k!=sceneKey){sceneKey=k;scenery()}const still=matchMedia('(prefers-reduced-motion:reduce)').matches;mt=still?1.05:mt+dt;const cyc=mt%4.2,u=cyc/1.7,hy=R0(H*.47);base();
 cx.drawImage(sky[Math.floor(mt*(u>.9&&u<2?7:1.6))%2],0,0);
 if(u<1.25){const y=H*.66+(hy-62-H*.66)*(1-(1-Math.min(1,u))**1.7)+(u>1?(u-1)*60:0),r=17-13*Math.min(1.1,u)**.8,x=W/2+Math.sin(u*3+Math.floor(mt/4.2)*2)*9;disc(cx,W/2,H*.68-(H*.68-hy-26)*Math.min(1,u),r*.8,r*.25,'rgba(24,30,34,.3)');ball(cx,x,y,r,mt*9)}
 if(u>1&&u<2.4&&!still)for(let i=0;i<34;i++){const q=(u-1)*1.7,x=(i*67%W)+Math.sin(q*6+i)*4,y=hy-70+(i*29%40)+q*46;box(cx,x,y,2,Math.sin(q*9+i)>0?2:1,CROWD[i%8])}}


/* ---------- Interface ---------- */
const scrs=['menu','spin','toss','cust','set','setup','sea','car'];let cur='menu';const show=n=>{cur=n;scrs.forEach(s=>$('#'+s).hidden=s!=n);$('#hud').hidden=n!='hud'};
function dialog(h){$('#box').innerHTML=h;$('#dlg').hidden=false}const closeDlg=()=>{$('#dlg').hidden=true};
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const seen={},shut=()=>{$('#sheet').hidden=$('#meter').hidden=true;met=null;if(seen.ask){seen.ask=0;closeDlg()}};
/* show whatever G is asking this player */
function prompts(){const q=G.pend[mineT()];if((q?q.id:0)==seen.q)return;seen.q=q?q.id:0;shut();if(!q)return;const ans=v=>{shut();sfx.click();cmd({k:'ans',id:q.id,v})};
 if(q.k=='sheet')sheet(q,ans);else if(q.k=='meter')meter(q.n,+q.w,+q.v,ans);else{seen.ask=1;dialog(`<h2>${esc(q.n)}</h2>${G.tut?'<p>Kicking is easier: stop the marker in the green. Going for 2 is one more play from the 2-yard line.</p>':''}<div class="row">${q.o.map((x,i)=>`<button class="${i?'':'go'}">${esc(x)}</button>`).join('')}</div>`);$('#box').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>ans(i))}}
let banT=0;
/* banners and sounds that G has queued since last frame */
function news(){const b=G.ban;if(b[0]!=seen.b){seen.b=b[0];if(b[0]){$('#ban b').textContent=b[1];$('#ban span').textContent=b[2];banT=+b[3]||0}}
 for(const e of G.fx)if(e[0]>(seen.f||0)){seen.f=e[0];if(e[1]=='burst'){confetti({x:+e[2],y:+e[3],t:e[4]});sfx.score()}else if(Object.hasOwn(sfx,e[1]))sfx[e[1]]();if(e[1]=='hit')cam.sh=.3;if(BUZZ[e[1]])buzz(BUZZ[e[1]])}}
let met=null;function meter(txt,w,v,fn){$('#meter').hidden=false;$('#meter span').textContent=txt;const g=$('#meter .ok');g.style.left=(50-w*50*2/2*1)+'%';g.style.width=w*100+'%';const a=w*50,at=d=>`${(50-d).toFixed(1)}%`,bt=d=>`${(50+d).toFixed(1)}%`;$('#meter .tr').style.background=`linear-gradient(90deg,#a5301f 0,#c5432c ${at(a+20)},#dd8a35 ${at(a+6)},#e3bd45 ${at(a)},#7fae5b ${at(a*.55)},#5c9a45 50%,#7fae5b ${bt(a*.55)},#e3bd45 ${bt(a)},#dd8a35 ${bt(a+6)},#c5432c ${bt(a+20)},#a5301f 100%)`;met={t:R()*3,v,p:0};$('#meter button').onclick=()=>{if(!met)return;const p=met.p;met=null;$('#meter').hidden=true;fn((p-.5)*2)}}
function sheet(q,cb){$('#sheet').hidden=false;$('#sheet h2').textContent=q.n;const opts=q.o.map(i=>PLAYS[i]).filter(Boolean);const box=$('#cards');box.innerHTML='';
 opts.forEach((p,pi)=>{const b=document.createElement('button'),c=document.createElement('canvas');b.append(c);const s=document.createElement('span');s.innerHTML=`${p.n}<small>${p.j?p.d:p.run?'Run':'Pass'}</small>`;b.append(s);b.onclick=()=>cb(pi);box.append(b);diagram(c,p)});
 const e=$('#extra');e.innerHTML='';for(const k of q.x||[]){const b=document.createElement('button');b.textContent=k=='punt'?'Punt':`Field goal, ${+q.yd} yd`;b.onclick=()=>cb(k);e.append(b)}e.hidden=!e.children.length}
/* cards are drawn the way the play will run on this screen: offense drives up, your defense waits below and faces up */
function diagram(c,p){pix(c,2,(g,w,h)=>{const f=TURF[O.turf],u1=(w-10)/30,cx0=w/2,fl=p.j?-1:1,X=u=>cx0+u*u1*fl,Y=v=>p.j?h*.2+v*h*.033:h*.74-v*h*.0268,cap=q=>[cl(X(q[0]),5,w-6),cl(Y(q[1]),5,h-6)];
 for(let v=-15,i=0;v<35;v+=5,i++){const a=Math.min(Y(v),Y(v+5)),b=Math.max(Y(v),Y(v+5));box(g,0,a,w,b-a+1,i%2?f[1]:f[2])}for(let v=-15;v<35;v+=5){g.globalAlpha=.45;box(g,0,Y(v),w,1,f[3]);g.globalAlpha=1}box(g,0,Y(0)-1,w,2,'#3f6ea6');
 const man=(q,c)=>{const[x,y]=cap(q);disc(g,x,y,4,4,INK);disc(g,x,y,3,3,c)};
 if(p.j){const D=DFORM.map((q,i)=>dform(p,i));D.forEach((q,i)=>{const j=p.j[i];if(j[0]=='z'){const[x,y]=cap([j[1],j[2]]);disc(g,x,y,10,6,'rgba(236,195,92,.75)')}});D.forEach((q,i)=>{const j=p.j[i],s=[q[1],q[2]];if(j=='r')arrow(g,[cap(s),cap([q[1]*.4,-4])],CREAM);else if(j[0]=='m')arrow(g,[cap(s),cap([j=='m2'?-12:12,Math.max(1,q[2]-4)])],CREAM);man(s,BRICK)})}
 else{const F=FORM.map((q,i)=>form(p,i));F.forEach((q,i)=>{const s=[q[1],q[2]],rt=p['..ab.'[i]];if(rt)arrow(g,[cap(s),...rt.map(z=>cap([s[0]+z[0],s[1]+z[1]])).filter((z,n,a)=>!n||hyp(z[0]-a[n-1][0],z[1]-a[n-1][1])>3)],p.run?'#ffe08a':CREAM,p.run?2:1)});F.forEach((q,i)=>man([q[1],q[2]],i==3&&p.run?GOLD:CREAM))}})}
const set1=(e,v)=>{if(e._v!==v){e._v=v;e.textContent=v}},E={};for(const i of['clk','qtr','dn','pc','act','ban','ctl','moves','bT','bJ','bS','sp','flg','to','skip'])E[i]=$('#'+i);
const set2=set1;function hud(dt){
 for(const t of[0,1]){const e=$('#h'+t),m=T(t);if(e._t!=m){e._t=m;e.style.background=m.c1;e.style.color=inkOn(m.c1);e.querySelector('span').textContent=m.ab;e.querySelector('.chs').innerHTML='<i></i>'.repeat(has(m,0)?Math.min(5,m.ti||1):0)}set1($('#s'+t),G.score[t]);}
 const c=Math.ceil(G.clock);set1(E.clk,G.prac?'--':(c/60|0)+':'+String(c%60).padStart(2,'0'));set1(E.qtr,G.prac?'':G.st=='half'?'Half':G.q>4?'OT':G.tut?'Final':G.quick?'Quick':ord(G.q));
 const s=['select','pre','live','dead','leave'].includes(G.st)&&!G.kick;set1(E.dn,G.prac?(G.tut?'Tutorial':'Practice'):G.st=='intro'||G.st=='coin'?'Coin toss':G.st=='half'?'Halftime':G.kick?(G.kick=='punt'?'Punt':'Kickoff'):G.pat?(G.fg?'Extra point':'Two-point try'):G.fg?'Field goal':`${ord(G.down)||''} & ${Math.abs(G.fd-own(G.off,100))<.1?'Goal':Math.max(1,Math.round(Math.abs(G.fd-G.los)))}`);
 {const c=T(G.kick?G.kt:G.off).c1;if(E.dn._c!=c){E.dn._c=c;E.dn.style.background=c;E.dn.style.color=inkOn(c)}}set1(E.sp,G.st=='intro'?'Hold to speed up':G.prac?(G.play&&G.off==0?G.play.n:G.dp&&G.off==1?G.dp.n:''):G.mode==3&&G.st=='select'&&!G.pend[mineT()]?(mine(G.off)?'Defense is choosing':'Offense is choosing'):s&&!G.pat?(G.los==50?'Ball on the 50':'Ball on '+spot(G.los)):'');
 const pcOn=!G.prac?['select','pre','pre0'].includes(G.st):!!G.prac.clk&&['prac','pre'].includes(G.st);set1(E.pc,pcOn?':'+String(Math.max(0,Math.ceil(G.pc))).padStart(2,'0'):'');E.pc.classList.toggle('hot',pcOn&&G.pc<4);
 for(const t of[0,1])$('#p'+t).style.visibility=t==(live()&&B.by?B.by.t:G.kick?(B.by?B.by.t:G.kt):G.off)?'':'hidden';
 E.flg.hidden=!G.ft;if(G.ft)set1(E.flg.lastElementChild,G.ft[0]?G.ft[0]+': '+G.ft[1]:'on the play');
 if(met){met.t+=dt;met.p=.5+.5*Math.sin(met.t*met.v);$('#meter .pt').style.left=met.p*100+'%'}
 const away=G.mode==3&&lost();$('#link').hidden=!(away||(G.pz&~(1<<mineT())&&G.mode==3));if(!$('#link').hidden)set2($('#link'),away?'Connection lost. Waiting for your friend…':'Your friend paused the game');
 if(banT>0)banT-=dt;E.ban.hidden=banT<=0;E.ban.classList.toggle('td',!!G.cel&&G.st=='dead'&&dir(P[G.cel[0]]?.t||0)*cam.f>0);
 pracUI();const pre=G.st=='pre'&&mine(G.off),ctrl=myC(),me=mineT();const gone=(e,v)=>{e.classList.toggle('gone',v);e.inert=v};gone(E.act,!pre);
 /* the action buttons stay up between plays too, showing what they will do next; the play cards and the Snap button replace them */
 gone(E.moves,pre||!!G.pend[me]||['final','half','intro','coin','prac','replay'].includes(G.st)||!!G.cel&&G.st=='dead');E.to.hidden=!(G.st=='pre'&&(G.prac&&!G.tut||(!G.prac||G.prac.clk)&&G.to[me]>(G.prac?1:0)));set1(E.to,G.prac&&!G.tut?'Change play':'Timeout');E.skip.hidden=G.st!='half'&&G.st!='replay';set1(E.skip,G.sk&1<<me?'Waiting for your friend':G.st=='half'?'Skip the show':'Skip replay');for(const t of[0,1])for(const i of[0,1,2]){const e=$('#t'+t).children[i];e.classList.toggle('used',G.to[t]<=i);e.hidden=i==2&&!(G.toM&&G.toM[t]>2)}{const has=B.by?B.by.t==me:G.kick?me!=G.kt:G.off==me,ball=has&&(B.by?B.by==ctrl:true),ln=!!ctrl&&lineman(ctrl);set1(E.bT,has?'Dive':'Tackle');set1(E.bJ,ln?'Push':'Jump');E.bT.classList.toggle('dim',has&&!ball&&live());E.bJ.classList.toggle('dim',!!ctrl&&!ln&&ctrl.stam<ctrl.tr.hop)}
 E.act.classList.toggle('dim',!ready());
}

/* ---------- Tutorial. Each lesson is a script that says something, then waits for the player to do it ----------
   say(text, {at: what the arrow points to, next: button label, frz: freeze the play, drag: show the drag hint, only: which commands count}) */
let tu=null;const ix=n=>PLAYS.findIndex(p=>p.n==n),is=(...a)=>()=>!!G&&a.includes(G.st),moved=()=>!!(joy.show||stick()),pressed=()=>!!tu.nx&&!(tu.nx=0);
function say(t,o={}){tu.say={t,...o,k:(tu.k=(tu.k||0)+1)};tu.fix=o.only||null;tu.nx=0;if(G)G.frz=o.frz?1:0}
function calm(){tu.say=tu.fix=null;if(G)G.frz=0}
function tutorial(){gm=2;O.seen=1;save();closeDlg();tu={i:-1};tutNext()}
function tutNext(){tu.i++;$('#app').classList.remove('solo');calm();tu.w=null;tu.g=LESSONS[tu.i][1]()}
function tutEnd(){if(!tu)return;tu=null;if(G)G.frz=0;$('#coach').hidden=$('#point').hidden=true;$('#app').classList.remove('tc','ps','solo')}
/* put the lesson on the practice field: which side you play, where the ball is, who sits out */
function stage(side,los,out){if(!G||G.tut!=1){const a=myTeam(),o=STOCK.filter(t=>t.name!=a.name).sort((p,q)=>cdist(q.kits[0].body,a.kit.body)-cdist(p.kits[0].body,a.kit.body))[0];newGame(1,a,side_(o,a));ME=0;P=[];G.unit=[0,0];G.tut=1;G.ez=1}
 G.prac={side,los,out,o:0,d:ix('Man lock')};toPrac()}
const side_=(o,a)=>side(o,far(o,a.kit));
const cards=(n,o)=>prompt(0,{k:'sheet',n,o:o.map(ix),x:[]},v=>{G.prac[G.off?'d':'o']=ix(o[v]);runDrill()});
/* where a receiver will be when a ball thrown now comes down */
function lead(m){const p=P[4];let T=.6,x=m.x,y=m.y;for(let n=0;n<4;n++){x=m.x+m.vx*T*.95;y=m.y+m.vy*T*.95;T=Math.max(.42,hyp(x-p.x,y-p.y)/23)}return{x:cl(x,1.5,FW-1.5),y}}
const over_=is('prac'),noD=p=>p.t==1;
function*teamL(){Object.assign(cz,{tab:1,ed:O.teams.some(t=>t.id==O.sel)?structuredClone(mine0()):null,dirty:false,isNew:false,done:()=>{tu.go=1},back:()=>{tutEnd();show('menu')}});customize();
 $('#app').classList.add('solo');say('Welcome to Sunday Sixes! Pick your team. Tap one, or use the arrows.',{at:'#cuR',next:'This is my team'});yield pressed;$('#app').classList.remove('solo');customize();
 for(;;){say('You can change your jersey here, and the field under Gameplay. Both are in Customize on the main menu.',{at:'#tJ button:nth-child(2)',next:'To the field'});yield pressed;$('#cuX').onclick();yield()=>tu.go||$('#dlg').hidden}}
function*runL(){stage(0,70,noD);cards('Pick a run',['Sweep left','Up the gut','Sweep right']);say('Now offense. Tap a play card. The dashes show where your men will run.');yield is('pre');
 say('On a run, one receiver lines up behind you as the running back. Tap Snap to start.',{at:'#act'});yield is('live');calm();yield()=>B.by==P[4]&&G.t>.45;const b=P[3];
 say('You are the quarterback. Tap the glowing back to hand him the ball.',{at:b,frz:1,only:c=>c.k=='tap'&&hyp(c.x-b.x,c.y-b.y)<7?{...c,x:b.x,y:b.y}:null});yield()=>B.k=='pitch'||B.by==b;calm();yield()=>B.by==b;
 say('Now you are the runner. Drag anywhere to steer.',{frz:1,drag:1});yield moved;say('Let go and he keeps running. Take it to the end zone!');yield is('dead','leave');say(G.res.gn>0?'Nice run!':'Next, throwing the ball.');yield over_}
function*passL(){for(let n=0;n<3;n++){stage(0,60,noD);cards('Pick a pass',['Slants','Crossers','Post corner']);say(n?'One more try. Pick a pass.':'Now a pass. Pick one of these.');yield is('pre');say('Tap Snap.',{at:'#act'});yield is('live');say('Let them run their routes…');yield()=>B.by==P[4]&&G.t>1.25;
  const men=[P[2],P[3]],m=men.slice().sort((a,b)=>yl(0,b.y)-yl(0,a.y))[0];
  say('Tap ahead of a receiver to throw. He will run to the ball.',{at:lead(m),frz:1,only:c=>{if(c.k!='tap')return null;const q=men.map(lead).map(l=>[hyp(l.x-c.x,l.y-c.y),l]).sort((a,b)=>a[0]-b[0])[0];if(q[0]>8){if(tu.say)$('#coach p').textContent='A little closer to one of your receivers.';return null}return{...c,x:q[1].x+(c.x-q[1].x)*.25,y:q[1].y+(c.y-q[1].y)*.25}}});
  yield()=>G.thrown;calm();yield()=>G.st!='live'||B.by&&G.run;if(G.st=='live'){say('Caught! Now you are him. Drag to keep running.',{drag:1});yield()=>moved()||G.st!='live';if(tu.say)tu.say.drag=0}yield over_;if(G.res.kind!='inc')return}}
function*catchL(){for(let n=0;n<2;n++){stage(0,55,noD);G.prac.o=ix('Go long');say('You can be the receiver too.');runDrill();yield()=>ready();
  say('Before the snap, tap the receiver to become him.',{at:P[3],only:c=>c.k=='tap'?c:null});yield()=>!!(myC()&&myC().path);say('Your route is lit up. Tap Snap, and the quarterback will throw it to you.',{at:'#act'});yield is('live');
  say('Drag along the lit route. Stray off it and you are harder to hit.',{frz:1,drag:1});yield moved;say('Stay on the route…');yield()=>G.st!='live'||G.run;if(G.run){calm();yield over_;return}yield over_}}
function*movesL(){for(let n=0;n<3;n++){stage(0,50,p=>!(p.t==0&&p.slot==3||p.t==1&&p.slot==4));const b=P[3],d=P[9];G.play=PLAYS[ix('Up the gut')];G.dp=DEFS[0];P.forEach(p=>{p.job='r';p.path=p.fx=null});Object.assign(b,{x:16,y:52,vx:0,vy:4,a:0,stam:1});Object.assign(d,{x:16,y:79,a:Math.PI});cam.sy=52;
  G.st='live';G.t=0;G.crossed=true;G.flag=null;gotBall(b);const held=()=>G.st!='live';
  say('You have the ball. Hold Sprint to run faster. The ring around you is your stamina, and sprinting burns it twice as fast.',{at:'#bS',frz:1,only:()=>null});yield()=>sprint!=null||!!keys.shift;say('Watch out for the man ahead…',{only:()=>null});
  yield()=>held()||d2(b,d)<3.7||b.y>91;if(!held()&&d2(b,d)<4){b.stam=Math.max(.7,b.stam);b.jc=0;say('He is right on you. Tap Jump to hop the tackle.',{at:'#bJ',frz:1,only:c=>c.k=='jump'?c:null});yield()=>b.jump>0||held();say('Jumping costs a lot of stamina, so save it for when you need it.');yield()=>held()||b.jump<=0;d.stun=3}
  yield()=>held()||b.y>95.6;if(!held()){b.a=0;say('Almost there. Tap Dive to lunge for the goal line.',{at:'#bT',frz:1,only:c=>c.k=='dive'?c:null});yield()=>b.dive>0||held();calm()}
  yield over_;if(G.res.kind=='td')return;say('Close. Let’s run that again.');yield tick(1.4)}}
const tick=s=>{const t=performance.now();return()=>performance.now()-t>s*1000};
function*tackleL(){for(let n=0;n<3;n++){stage(1,45,p=>p.t==1?p.slot<3:p.slot!=4);G.prac.o=ix(['Up the gut','Off tackle','Counter'][n]);G.ez=1+n;cards('Pick a defense',['Man lock','Short zone','Stack the box']);say(n?'He got away. Pick a card and try again.':'Now defense. You pick a card here too: arrows are rushers, gold patches are zones to guard.');yield is('pre');
  say('You are the player with the ring. Get ready…');yield is('live');yield()=>G.st!='live'||B.by&&B.by.slot==3;say('He has the ball. Drag to chase him down.',{frz:1,drag:1});yield moved;say('Cut him off!');yield()=>G.st!='live'||B.by&&d2(myC()||P[9],B.by)<3.5;
  if(G.st=='live'){say('Close enough. Tap Tackle to lunge at him.',{at:'#bT',frz:1,only:c=>{const p=myC(),q=B.by;if(c.k!='dive')return null;if(p&&q)p.a=Math.atan2(q.x+q.vx*.2-p.x,q.y+q.vy*.2-p.y);return c}});yield()=>G.st!='live'||P[9].dive>0;calm()}
  yield over_;if(G.res.kind!='td'){G.ez=1;return}}G.ez=1}
function*stopL(){stage(1,40,null);G.prac.o=ix(pickOf(['Curls','Outs','Crossers']));cards('Pick a defense',['Man lock','Deep shell','Corner blitz']);say('Now against their whole team. Pick a defense.');yield is('pre');G.botSnap=1e9;const me=myC();
 say('Tap any teammate to become him. You can switch any time on defense.',{at:P[7]});yield()=>myC()&&myC()!=me;
 say(lineman(myC())?'A lineman has Push instead of Jump. Tap it fast to beat your blocker.':'Stop the play! Tackle the runner, or jump to knock a pass down.');G.botSnap=G.t+2.2;yield is('dead','prac');say(G.res.ct==0?'You took it away! That is your ball in a real game.':G.res.gn<10?'Great stop. Hold them short four times and you get the ball.':'They got a big one there. Four stops in a row gets you the ball.');yield over_;yield tick(.9)}
function*clockL(){stage(0,40,null);const q=G.prac;q.clk=1;q.d=ix('Stack the box');G.pc=10;G.to=[2,2];cards('Pick a run',['Sweep right','Up the gut','Off tackle']);
 say('One last thing. This is the snap counter. You get 10 seconds to pick a play and snap it, or it costs you 5 yards.',{at:'#pc'});yield is('pre');say('Watch how the defense lines up…');yield()=>ready();
 say('Look: their corners moved in to stop your run. Tap Timeout to change your play.',{at:'#to',only:c=>c.k=='to'?c:null});yield()=>G.to[0]<2;yield is('prac');cards('Now pick a pass',['Slants','Go long','Crossers']);
 say('Only the team that calls timeout can change, so they are stuck in that defense. These bars are your timeouts. You get two each half.',{at:'#t0'});yield is('pre');say('Their corners are out of place. Snap it and throw!',{at:'#act'});yield is('live');say('Hit an open receiver, then it is game time.');yield over_}
function*gameL(){const a=G?G.tm[0]:myTeam();tutGame();say('Now a real game: 30 seconds, most points wins. The captains walk out for the coin toss.');yield()=>!!G.toss;
 say('Call it while it is in the air. Heads or tails?');yield()=>G.toss&&G.toss.call;calm();yield()=>G.toss&&G.toss.win!=null;say(G.toss.res+'! You won the toss. Receive to get the ball first, or kick to start on defense.');yield()=>!G.toss;calm();
 const done=new Set();for(;;){let k;yield()=>(k=tip())&&!done.has(k[0]);done.add(k[0]);say(k[1],{at:k[2]});const id=k[0];yield()=>{const t=tip();return!t||t[0]!=id};calm()}}
function tutGame(){const a=myTeam(),o=G&&G.tut?G.tm[1]:side_(pickOf(STOCK.filter(t=>t.name!=a.name)),a);begin(1,a,o,1);G.tut=2;fillTO();G.ez=1;G.clock=30}
function tip(){const m=G.off==0;if(G.kick&&!B.by)return m?['ret','Here comes the kick. Your man will catch it, then drag to run it back.']:null;if(G.kick||G.fg||G.pat)return null;
 if(G.st=='select'&&G.pend[0])return m?G.down==4?['d4','Fourth down is your last try. Go for it, or punt to push them back.']:['off','Your ball. Get past the gold line for four new tries, or go all the way.']:['def','Your defense is up. Stop them short of the gold line four times and the ball is yours.'];
 return null}
/* if a play goes badly the help goes up a notch, so a first game nearly always ends well */
function easier(ct,kind,y,o){if(G.tut!=2)return;const gn=yl(o,y)-yl(o,G.los);if(human(o)?ct!=o||kind=='inc'||gn<4:ct==o&&gn>=5)G.ez=Math.min(5,G.ez+1)}
const LESSONS=[['Your team',teamL],['Running',runL],['Passing',passL],['Catching',catchL],['Your moves',movesL],['Tackling',tackleL],['Defense',stopL],['Beat the clock',clockL],['Your first game',gameL]];
function tutFinal(){const[a,b]=G.score,w=a>b,sd=t=>`<div style="background:${T(t).c1};color:${inkOn(T(t).c1)}"><span>${esc(T(t).nick)}</span><b>${+G.score[t]}</b></div>`;calm();$('#coach').hidden=true;
 dialog(`<h2>${w?'You won the practice game!':a==b?'A tie in your first game':'Good first game'}</h2><div class="fs">${sd(0)}${sd(1)}</div><p>${w?'You are ready for the real thing.':'You know how it all works now. Take another shot, or jump into a full game.'}</p><button class="${w?'go':''}" id="tPlay">Play a game</button><button class="${w?'':'go'}" id="tAgain">Play the 30 seconds again</button><button id="tMenu">Main menu</button>`);
 $('#tPlay').onclick=()=>{closeDlg();quit();gm=1;startSolo()};$('#tAgain').onclick=()=>{closeDlg();tutGame();tu.w=null;tu.g=gameL()};$('#tMenu').onclick=()=>{closeDlg();quit()}}
/* runs every frame: move the script along, then place the words and the arrow */
function tutTick(){if(!tu)return;const c=$('#coach'),pt=$('#point');
 if(!paused){if(tu.go){tu.go=0;tutNext()}for(let n=0;n<9&&(!tu.w||tu.w());n++){const r=tu.g.next();tu.w=null;if(r.done){tutNext();continue}tu.w=r.value}}
 const s=tu.say,on=!!s&&!paused&&!over&&!(G&&G.st=='final');c.hidden=!on;$('#app').classList.toggle('tc',on);$('#app').classList.toggle('ps',on&&s.at=='#bS');if(!on){pt.hidden=true;return}
 if(tu.shown!=s.k){tu.shown=s.k;c.querySelector('b').textContent=(tu.i+1)+' of '+LESSONS.length+'  '+LESSONS[tu.i][0];c.querySelector('p').textContent=s.t;const nx=$('#coNext');nx.hidden=!s.next;nx.textContent=s.next||'';$('#coSkip').hidden=tu.i==LESSONS.length-1;if(typeof s.at=='string'){const e=$(s.at);if(e&&cur=='cust'&&e.closest('.body'))e.scrollIntoView({block:'center',inline:'nearest'})}}
 c.classList.toggle('low',cur=='cust');const bug=s.at=='#pc'||s.at=='#t0';c.classList.toggle('dn',bug);/* leave room for an arrow up at the scoreboard */
 $('#app').style.setProperty('--ch',c.offsetHeight+'px');
 const A=$('#app').getBoundingClientRect();let x,y,up=false,side=0,ok=!!s.at&&$('#dlg').hidden;
 if(ok){if(typeof s.at=='string'){const e=$(s.at),b=e&&e.getBoundingClientRect();ok=!!b&&b.width>0&&!e.closest('.gone');if(ok){x=b.left+b.width/2-A.left;y=b.top-A.top;if(y<c.offsetTop+c.offsetHeight+44&&cur!='cust'){up=true;y=(bug?$('#bug').getBoundingClientRect():b).bottom-A.top}else if(s.at=='#bS'){side=O.side?-1:1;x=side>0?b.left-A.left:b.right-A.left;y+=b.height/2}}}else{const q=toS(s.at.x,s.at.y);x=q[0]/JK;y=q[1]/JK-20}}
 pt.hidden=!ok;if(ok){pt.style.left=x+'px';pt.style.top=y+'px';pt.className=up?'up':side>0?'rt':side<0?'lf':''}}
$('#coNext').onclick=()=>{sfx.click();if(tu)tu.nx=1};$('#coSkip').onclick=()=>{sfx.click();if(!tu)return;if(tu.i==0){$('#cuX').onclick()}else tu.go=1};
/* ---------- Season: six teams play each other once, then the top four play off. Saved after every game ---------- */
let keepO=null,fresh=[];
const WEEKS=5,seaTeam=(S,i)=>i?S.T[i]:allTeams().find(t=>t.id==S.T[0].id)||S.T[0];
/* who plays whom: hold team 0 still and turn the rest */
const pairs=w=>{const a=[0,...[1,2,3,4,5].map((_,i)=>1+(i+w)%5)];return[[a[0],a[5]],[a[1],a[4]],[a[2],a[3]]]};
function table(S){const r=S.T.map((_,i)=>({i,w:0,l:0,t:0,pf:0,pa:0}));for(const wk of S.R)for(const[a,b,x,y]of wk){r[a].pf+=x;r[a].pa+=y;r[b].pf+=y;r[b].pa+=x;if(x==y){r[a].t++;r[b].t++}else{r[x>y?a:b].w++;r[x>y?b:a].l++}}return r.sort((p,q)=>q.w+q.t/2-p.w-p.t/2||(q.pf-q.pa)-(p.pf-p.pa)||q.pf-p.pf||p.i-q.i)}
/* a made-up score for games you are not in. Better teams win more often, not always */
function simGame(S,a,b,tie){const one=(p,q)=>{let m=14+(S.s[p]-S.s[q])*9+rnd(-9,9),n=0;while(m>5){if(R()<.74){n+=R()<.9?7:R()<.5?6:8;m-=7}else{n+=3;m-=4}}return n};let x=one(a,b),y=one(b,a);if(x==y&&!(tie&&R()<.2))R()<.5+(S.s[a]-S.s[b])*.3?x+=3:y+=3;return[a,b,x,y]}
const winner=g=>g[2]>g[3]?g[0]:g[1];
function newSeason(){const me=cleanTeam(mine0()),o=shuffle([...STOCK,...BONUS.filter((t,i)=>!lockOf('team',i))].filter(t=>t.name!=me.name)).slice(0,5);O.sea={n:C('se')+1,q:O.qlen,d:O.diff,T:[me,...o.map(cleanTeam)],s:[0,...o.map(()=>n2(rnd(-.8,.8)))],R:[],po:null,champ:null};save()}
/* your next game: [opponent, what it is] or null when the season is over for you */
function nextGame(S){if(S.champ!=null)return null;if(S.R.length<WEEKS){const p=pairs(S.R.length).find(p=>p.includes(0));return[p[0]||p[1],`Week ${S.R.length+1} of ${WEEKS}`]}
 const P=S.po;if(P.f)return null;const g=P.s?P.fin:P.semi.find(p=>p.includes(0));return[g[0]||g[1],P.s?'Championship':'Semifinal']}
/* write down your result and play everyone else's game. my = your points, op = theirs */
function seaDone(S,my,op){const mine=p=>p[0]==0?[0,p[1],my,op]:[p[0],0,op,my];
 if(S.R.length<WEEKS){S.R.push(pairs(S.R.length).map(p=>p.includes(0)?mine(p):simGame(S,...p,1)));if(S.R.length==WEEKS){const t=table(S).slice(0,4).map(r=>r.i);S.po={semi:[[t[0],t[3]],[t[1],t[2]]],s:null,fin:null,f:null};if(t.includes(0))O.car.po=C('po')+1;else{S.po.s=S.po.semi.map(p=>simGame(S,...p));S.po.fin=S.po.s.map(winner);S.po.f=simGame(S,...S.po.fin);seaOver(S)}}}
 else if(!S.po.s){S.po.s=S.po.semi.map(p=>p.includes(0)?mine(p):simGame(S,...p));S.po.fin=S.po.s.map(winner);if(!S.po.fin.includes(0)){S.po.f=simGame(S,...S.po.fin);seaOver(S)}}
 else{S.po.f=mine(S.po.fin);seaOver(S)}save()}
function seaOver(S){S.champ=winner(S.po.f);O.car.se=C('se')+1;if(!S.champ)O.car.ti=C('ti')+1}
function seaPlay(){const S=O.sea,g=nextGame(S);if(!g)return;keepO={qlen:O.qlen,diff:O.diff};O.qlen=S.q;O.diff=S.d;const a=champ(side(seaTeam(S,0),O.kit)),o=S.T[g[0]];begin(1,a,side(o,far(o,a.kit)),0);G.sea={po:S.R.length>=WEEKS,name:g[1]}}
/* after any finished game: career totals, the season, then whatever that unlocked */
function tally(){const me=mineT(),[p,q]=[+G.score[me],+G.score[1-me]],s=G.stats[me]||{},add=(k,n)=>O.car[k]=C(k)+(+n||0),lost=G.sea&&G.qt;
 if(G.qt&&!G.sea)return[];
 const w=lost?0:p>q?1:0,l=lost||p<q?1:0;
 for(const c of[O.car,G.sea?O.carS:O.carR]){const v=k=>+c[k]||0,put=(k,n)=>c[k]=v(k)+(+n||0),top=(k,n)=>c[k]=Math.max(v(k),+n||0);put('g',1);put('w',w);put('l',l);put('t',!w&&!l?1:0);c.cs=w?v('cs')+1:l?0:v('cs');top('bs',c.cs);put('td',s.td);put('py',s.pass);put('ry',s.rush);put('sk',s.sack);put('pk',s.pick);put('pf',p);put('pa',q);top('hi',p);top('lg',s.long);if(w&&!q)put('so',1)}
 if(w&&G.mode==1&&O.diff==2)add('lw',1);if(G.mode==3)add('on',1);
 if(G.sea&&O.sea)lost?seaDone(O.sea,Math.min(p,q),Math.max(q,Math.min(p,q)+7)):seaDone(O.sea,p,q);const f=freshGoals();
 if(keepO){const t={qlen:O.qlen,diff:O.diff};Object.assign(O,keepO);save();Object.assign(O,t)}else save();return f}
const wonHTML=f=>f.length?`<div class="won"><b>Unlocked</b>${f.map(g=>`<span>${esc(prize(g))}</span>`).join('')}</div>`:'';
const recd=r=>`${r.w}-${r.l}${r.t?'-'+r.t:''}`;
function cup(g,x,y0){const h=y0+57,D='#a3761f',L='#f6d888';box(g,x-15,h-10,30,8,INK);box(g,x-13,h-8,26,4,'#5a3a22');box(g,x-9,h-15,18,6,INK);box(g,x-7,h-14,14,5,'#7a4f2e');box(g,x-3,h-24,6,10,INK);box(g,x-2,h-24,4,10,D);
  for(const s of[-1,1]){disc(g,x+s*13,y0+18,7,8,INK);disc(g,x+s*13,y0+18,5,6,GOLD);disc(g,x+s*13,y0+18,3,4,'#26334a')}for(let y=0;y<26;y++){const r=y<14?14:14-(y-14)*.95;box(g,x-r-1,y0+8+y,r*2+2,1,INK);box(g,x-r,y0+8+y,r*2,1,GOLD);box(g,x-r+2,y0+8+y,3,1,L);box(g,x+r-4,y0+8+y,3,1,D)}box(g,x-15,y0+6,30,3,INK);box(g,x-14,y0+7,28,2,L);ball(g,x,y0+18,5,.8)}
function trophy(c){pix(c,3,(g,w,h)=>{g.clearRect(0,0,w,h);cup(g,w>>1,0)})}
function season(){wake();const S=O.sea,B=$('#saB'),go=$('#saGo');show('sea');$('#sea h2').textContent=S?'Season '+S.n:'Season';go.hidden=false;
 if(!S){B.innerHTML=`<p>Six teams. You play each one once, then the top four play off for the trophy.</p><h3>Your team</h3><button class="opt pickT" id="saT"><canvas></canvas><span>${esc(mine0().name)}<small>${KITN[O.kit]} jersey</small></span><b>Change</b></button><h3>Quarter length</h3>${pills('qlen',[['1 min',1],['2 min',2],['3 min',3],['5 min',5]])}<h3>Difficulty</h3>${pills('diff',[['Rookie',0],['Pro',1],['Legend',2]])}<p class="dn">${DIFFN[O.diff]}</p><p class="dn">These stay the same all season.</p>`;
  portrait($('#saT canvas'),myTeam().kit,24,0,mine0().skin);$('#saT').onclick=()=>{sfx.click();chooseTeam(season,season)};wire(B,season);go.textContent='Start the season';go.onclick=()=>{sfx.click();withTeam(()=>{newSeason();season();$('#saB').scrollTop=0},season)};return}
 const nm=i=>esc(seaTeam(S,i).name),tb=table(S),n=nextGame(S),rec=i=>recd(tb.find(r=>r.i==i)),sd=i=>side(seaTeam(S,i),0),line=g=>`<div><span class="${g[2]>=g[3]?'w':'x'}">${nm(g[0])}</span><b>${g[2]} - ${g[3]}</b><span class="${g[3]>=g[2]?'w':'x'}">${nm(g[1])}</span></div>`,P=S.po;let h='';
 if(n){const a=champ(side(seaTeam(S,0),O.kit)),q=S.T[n[0]],b=side(q,far(q,a.kit)),half=(x,i)=>`<div style="background:${x.c1};color:${inkOn(x.c1)}"><canvas></canvas>${esc(x.name)}<small>${rec(i)}</small></div>`;h+=`<h3>${n[1]}</h3><div class="vsc">${half(a,0)}<b>vs</b>${half(b,n[0])}</div>`}
 else h+=`<div class="champ">${S.champ==0?'<canvas id="cup"></canvas>':''}<h2>${S.champ==0?'You are the champions!':nm(S.champ)+' win it all'}</h2><p>${S.champ==0?`${nm(0)} beat ${nm(S.po.f[0]||S.po.f[1])} ${Math.max(S.po.f[2],S.po.f[3])} to ${Math.min(S.po.f[2],S.po.f[3])} for the trophy.`:P.semi.some(p=>p.includes(0))?(P.fin.includes(0)?'You lost in the championship game.':'You lost in the semifinal.')+' There is always next season.':'You missed the playoffs. The top four get in, so every game counts next season.'}</p></div>`;
 if(P)h+=`<h3>Playoffs</h3><div class="games">${P.s?P.s.map(line).join(''):P.semi.map(p=>`<div><span>${nm(p[0])}</span><b>vs</b><span>${nm(p[1])}</span></div>`).join('')}</div>${P.f?`<h3>Championship</h3><div class="games">${line(P.f)}</div>`:P.fin?`<h3>Championship</h3><div class="games"><div><span>${nm(P.fin[0])}</span><b>vs</b><span>${nm(P.fin[1])}</span></div></div>`:''}`;
 h+=`<h3>Standings</h3><table class="stand"><tr><th></th><th>Team</th><th>W-L${tb.some(r=>r.t)?'-T':''}</th><th>+/-</th></tr>${tb.map((r,k)=>`<tr class="${r.i?'':'me '}${k==4?'cut':''}"><td>${k+1}</td><td><i style="background:${sd(r.i).c1}"></i>${nm(r.i)}</td><td class="st">${recd(r)}</td><td>${r.pf-r.pa>0?'+':''}${r.pf-r.pa}</td></tr>`).join('')}</table><p class="dn">The top four make the playoffs.</p>`;
 if(S.R.length&&!P)h+=`<h3>Week ${S.R.length} scores</h3><div class="games">${S.R[S.R.length-1].map(line).join('')}</div>`;
 if(n)h+=`<button class="quiet" id="saEnd">End this season</button>`;B.innerHTML=h;
 if(n){const cs=B.querySelectorAll('.vsc canvas'),a=side(seaTeam(S,0),O.kit),q=S.T[n[0]];portrait(cs[0],a.kit,30,0,a.skin);portrait(cs[1],side(q,far(q,a.kit)).kit,30,0,-1);$('#saEnd').onclick=()=>{sfx.click();dialog('<h2>End this season?</h2><p>The standings are cleared and you start over. Your career stats stay.</p><button class="go">Keep playing</button><button>End season</button>');const b=$('#box').querySelectorAll('button');b[0].onclick=closeDlg;b[1].onclick=()=>{closeDlg();O.sea=null;save();season()}}}
 else if($('#cup'))trophy($('#cup'));
 go.textContent=n?'Play':'Next season';go.onclick=()=>{sfx.click();if(n)return seaPlay();O.sea=null;save();season();$('#saB').scrollTop=0}}
$('#mSea').onclick=()=>{sfx.click();season();$('#saB').scrollTop=0};$('#saX').onclick=()=>{sfx.click();show('menu')};
/* ---------- Career page ---------- */
let carTab=0;
/* one time only, for games played before the split: they landed in regular, and the player can say they were season games */
function toSeason(){const a=O.carS,b=O.carR,n=k=>+a[k]||0;if(!n('g'))a.cs=+b.cs||0;for(const k in b)if(k!='cs')a[k]=['hi','lg','bs'].includes(k)?Math.max(n(k),+b[k]||0):n(k)+(+b[k]||0);O.carR={};O.mv=1;save();carTab=1;career();$('#caB').scrollTop=0}
function career(){wake();show('car');const big=(v,n)=>`<div><b>${v}</b>${n}</div>`,num=v=>v.toLocaleString('en-US'),B=$('#caB'),c=[O.car,O.carS,O.carR][carTab],v=k=>+c[k]||0,GL=[...GOALS.reduce((m,g)=>m.set(g.t,[...(m.get(g.t)||[]),g]),new Map()).values()];freshGoals();save();
 B.innerHTML=`<div class="seg" id="caT">${['All games','Season','Regular'].map((n,i)=>`<button aria-pressed="${i==carTab}">${n}</button>`).join('')}</div>${carTab==1?`<div class="big3">${big(C('se'),'Seasons')}${big(C('po'),'Playoffs made')}${big(C('ti'),'Championships')}</div>`:''}<div class="big3">${big(`${v('w')}-${v('l')}${v('t')?'-'+v('t'):''}`,'Record')}${big(v('g'),'Games played')}${big(v('bs'),'Best streak')}${big(num(v('td')),'Touchdowns')}${big(num(v('py')),'Pass yards')}${big(num(v('ry')),'Run yards')}${big(v('sk'),'Sacks')}${big(v('pk'),'Picks')}${big(v('lg'),'Longest play')}${big(v('hi'),'Most points')}${big(v('so'),'Shutouts')}${big(num(v('pf')),'Points scored')}</div>${carTab==2?'<p class="dn">Quick, full and online games.</p>':''}${carTab==2&&!O.mv&&v('g')?'<button id="caMv">Move these to Season</button>':''}
 <h3>Goals and unlocks ${GL.filter(q=>doneG(q[0])).length}/${GL.length}</h3><p class="dn">Every game counts toward these.</p>${GL.sort((a,b)=>doneG(a[0])-doneG(b[0])||b[0].v()/b[0].n-a[0].v()/a[0].n).map(q=>{const g=q[0],d=doneG(g),v=Math.min(g.n,g.v());return`<div class="goal${d?' ok':''}"><span>${g.t}</span><b>${d?'Done':num(v)+'/'+num(g.n)}</b><small>${d?'Unlocked: ':'Unlocks: '}${esc(q.map(prize).join(', '))}</small><u><i style="width:${v/g.n*100}%"></i></u></div>`}).join('')}`;
 if($('#caMv'))$('#caMv').onclick=()=>{sfx.click();dialog(`<h2>Move to Season?</h2><p>All ${v('g')} games on this tab will count as season games, and Regular starts over at zero. You can only do this once.</p><button class="go">Move them</button><button>Cancel</button><button>Leave them in Regular for good</button>`);const q=$('#box').querySelectorAll('button');q[0].onclick=()=>{sfx.click();closeDlg();toSeason()};q[1].onclick=closeDlg;q[2].onclick=()=>{closeDlg();O.mv=1;save();career()}};
 B.querySelectorAll('#caT button').forEach((b,i)=>b.onclick=()=>{sfx.click();carTab=i;career()})}
$('#mCar').onclick=()=>{sfx.click();carTab=0;career();$('#caB').scrollTop=0};$('#caX').onclick=()=>{sfx.click();show('menu')};
/* Customize tiles: open ones choose, locked ones say how to get them */
const tile=(k,i,art,n)=>{const g=lockOf(k,i);return`<button ${g?`class="lk" data-g="${g.id}"`:`data-k="${k}" data-v="${i}"`} aria-pressed="${O[k]==i}">${art}${n}</button>`};
function locks(el){el.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{const g=GOALS[+b.dataset.g];sfx.click();dialog(`<h2>${esc(prize(g))}</h2><p>Locked. ${g.t} to get it. You have ${Math.min(g.n,g.v()).toLocaleString('en-US')} of ${g.n.toLocaleString('en-US')}.</p><button class="go">OK</button>`);$('#box .go').onclick=closeDlg})}

function startSolo(){withTeam(setup)}
const MODES=[['Practice','Pick any play and run it again and again'],['Quick game','One quarter, winner takes it'],['Full game','Four quarters with a halftime show'],['Tutorial','Learn it all, then win a 30-second game']];let gm=2;const DIFFN=['Easier computer. You get 15 seconds to snap and 3 timeouts a half.','Even computer. 10 seconds to snap and 2 timeouts a half.','Tough computer. No routes on the field, so remember your play card.'];
function setup(){show('setup');const el=$('#suB');el.innerHTML=`<div class="modes">${[3,0,1,2].map(i=>`<button data-m="${i}" aria-pressed="${gm==i}"><b>${MODES[i][0]}</b><span>${MODES[i][1]}</span></button>`).join('')}</div>${gm==3?'':(gm?`<h3>Quarter length</h3>${pills('qlen',[['1 min',1],['2 min',2],['3 min',3],['5 min',5]])}`:'')+`<h3>Difficulty</h3>${pills('diff',[['Rookie',0],['Pro',1],['Legend',2]])}<p class="dn">${gm?DIFFN[O.diff]:DIFFN[O.diff].split('.')[0]+'.'}</p><h3>Your team</h3><button class="opt pickT" id="suT"><canvas></canvas><span>${esc(mine0().name)}<small>${KITN[O.kit]} jersey</small></span><b>Change</b></button>`}`;if(gm!=3)portrait($('#suT canvas'),myTeam().kit,24,0,mine0().skin),$('#suT').onclick=()=>{sfx.click();chooseTeam(setup,setup)};
 el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{gm=+b.dataset.m;sfx.click();setup()});wire(el,setup);
 $('#suX').onclick=()=>{sfx.click();show('menu')};$('#suGo').onclick=()=>{sfx.click();if(gm==3)return tutorial();if(!gm)return startPractice();const min=n=>n+(n==1?' minute':' minutes');dialog(`<h2>${MODES[gm][0]}</h2><p>${gm==1?'One quarter of '+min(O.qlen):'Four quarters of '+min(O.qlen)+' each'}, ${['Rookie','Pro','Legend'][O.diff]} difficulty. ${esc(myTeam().name)} take the field.</p><button class="go">Confirm</button><button>Change</button>`);const q=$('#box').querySelectorAll('button');q[0].onclick=()=>{closeDlg();spin(myTeam())};q[1].onclick=closeDlg}}
let spinId=0;function spin(a){show('spin');const id=++spinId,me=a,k=a.kit,L=$('#spL');L.style.background=me.c1;L.style.color=inkOn(me.c1);L.querySelector('h2').textContent=me.name;portrait(L.querySelector('canvas'),k,56,.25,a.skin);$('#spGo').hidden=true;
 const o=shuffle(allTeams().filter(t=>t.name!=a.name)),n=16,all=Array.from({length:n+6},(_,i)=>o[i%o.length]),opp=all[n];$('#strip').innerHTML=all.map(t=>{const q=side(t,0);return`<div style="background:${q.c1};color:${inkOn(q.c1)}">${esc(t.name)}</div>`}).join('');
 let u=0,rest=1.1,last=-1,t0=performance.now();$('#spin .ff').hidden=false;const go=()=>{if(id!=spinId)return;spinId++;begin(1,a,side(opp,far(opp,k)),gm==1)};$('#spGo').onclick=go;
 (function f(){if(id!=spinId)return;const now=performance.now(),d=Math.min(.05,(now-t0)/1000)*(hurry?5:1);t0=now;if(u<1){u=Math.min(1,u+d/1.3);const p=(1-(1-u)**3.2)*n;$('#strip').style.transform=`translateY(${-36-p*72}px)`;if((p+.5|0)!=last){last=p+.5|0;tone(700,.02,'square',.03)}if(u>=1){sfx.cheer();$('#spGo').hidden=false;$('#spin .ff').hidden=true}}else if((rest-=d)<=0)return go();requestAnimationFrame(f)})()}
function begin(m,a,b,quick){newGame(m,a,b);G.quick=quick?1:0;if(quick)G.q=4;/* a quick game is just the last quarter */G.st='intro';if(m!=3)ME=0}
const newToss=()=>{G.st='coin';G.toss={res:R()<.5?'Heads':'Tails',u:0,call:'',late:0,win:null,by:G.mode==1?0:1}};
let hurry=false;/* finger held on the wheel or coin screen */
function tossStep(dt){const s=G.toss;if(G.tut&&!s.call&&s.u>.5){s.x=(s.x||0)+dt*3;return}/* the coin hangs in the air until a learner calls it */
 s.u=Math.min(1,s.u+dt/3.4*(s.call&&(hurry||(G.mode==3&&U[1].sp))?5:1));if(s.u>=1&&s.win==null){if(!s.call){s.call=s.res=='Heads'?'Tails':'Heads';s.late=1}s.win=s.call==s.res?s.by:1-s.by;fx('grab')}}
let tk='';cv.addEventListener('pointerdown',()=>{if(G&&G.st=='intro')hurry=true});
for(const e of['#spin','#toss'])$(e).addEventListener('pointerdown',v=>{if(!v.target.closest('button'))hurry=true});for(const v of['pointerup','pointercancel','blur'])addEventListener(v,()=>hurry=false);
function tossUI(){const s=G.toss,h=$('#toss h2'),row=$('#toss .row');if(!s)return;const may=t=>t==mineT(),u=s.u,turn=(u*13+(s.x||0)+(s.res=='Heads'?0:.5)-13)*TAU,cs=Math.cos(turn);
 pix($('#coin'),3,(g,w,h)=>{g.clearRect(0,0,w,h);const up=Math.sin(u*Math.PI),r=20+up*9,ry=Math.max(2,r*Math.abs(cs)),y=h-34-up*(h-70),f=cs>=0;disc(g,w/2,h-8,r*(1-up*.4),4,'rgba(20,26,30,.35)');disc(g,w/2,y+3,r,ry,'#8a641c');disc(g,w/2,y,r,ry,GOLD);disc(g,w/2,y,r-3,Math.max(1,ry-3*Math.abs(cs)),'#c08f2b');disc(g,w/2,y,r-4,Math.max(1,ry-4*Math.abs(cs)),'#ecc35c');
  const k=ry/r;if(k>.25){const m=f?['.####..','#######','#######','###.###','##..###','#######','.##.##.']:['...##..','.######','#######','##.####','#######','######.','..##...'],z=r/7.5;m.forEach((q,j)=>[...q].forEach((c,i)=>{if(c=='#')box(g,w/2+(i-3.5)*z,y+(j-3.5)*z*k,Math.ceil(z),Math.max(1,Math.ceil(z*k)),'#7a5514')}))}});
 $('#toss .ff').style.visibility=s.call&&s.win==null?'':'hidden';
 const k=[G.gid,s.call,s.win].join();if(k==tk)return;tk=k;let b=[];
 if(s.win==null){h.textContent=s.call?`${may(s.by)?'You':T(s.by).nick} called ${s.call.toLowerCase()}`:may(s.by)?'Call it in the air':`${T(s.by).nick} are calling it`;if(!s.call&&may(s.by)){b=[['Heads',{k:'call',v:'Heads'},1],['Tails',{k:'call',v:'Tails'},1]];tone(1500,.25,'sine',.08,2200)}}
 else{const me=human(s.win)&&may(s.win);h.textContent=(s.late?'No call in time. ':'')+s.res+'. '+(me?'You won the toss':G.mode==1?T(s.win).nick+' will receive':T(s.win).nick+' are choosing');b=me?[['Receive',{k:'recv',v:1},1],['Kick',{k:'recv',v:0}]]:G.mode==1?[['Kick off',{k:'recv',v:1},1]]:[]}
 row.innerHTML='';for(const[l,q,g]of b){const e=document.createElement('button');e.textContent=l;if(g)e.className='go';e.onclick=()=>{sfx.click();cmd(q)};row.append(e)}}
function final(){G.st='final';fx('cheer')}
function finalUI(){const[a,b]=G.score,s=G.stats,w=a==b?null:a>b?0:1,rw=(n,k)=>`<tr><td>${n}</td><td>${+s[0][k]||0}</td><td>${+s[1][k]||0}</td></tr>`,when=G.q>4?'overtime':`the ${ord(G.q)} quarter`,side=t=>`<div style="background:${T(t).c1};color:${inkOn(T(t).c1)}"><span>${esc(T(t).nick)}</span><b>${+G.score[t]}</b></div>`;
 dialog(`<h2>${G.qt?'Final score':w==null?'It ends in a tie':esc(T(w).name)+' win'}</h2><div class="fs">${side(0)}${side(1)}</div>${G.qt?`<p>${G.mode==3?(G.qt-1==mineT()?'You':'Your friend')+' ended the game':'Game ended'} ${G.quick&&G.q<5?'early':'in '+when}${w==null?', all tied up':`, ${esc(T(w).nick)} ahead`}.</p>`:''}<table><tr><td></td><th>${esc(T(0).ab)}</th><th>${esc(T(1).ab)}</th></tr>${rw('First downs','first')}${rw('Passing yards','pass')}${rw('Rushing yards','rush')}${rw('Sacks','sack')}${rw('Interceptions','pick')}</table>${wonHTML(fresh)}${G.sea?'<button class="go" id="fSea">Continue</button>':`<button class="${G.qt?'':'go'}" id="fRe">Rematch</button><button class="${G.qt?'go':''}" id="fMenu">Main menu</button>`}`);
 if(G.sea)return void($('#fSea').onclick=()=>{sfx.click();closeDlg();quit();season()});$('#fRe').onclick=()=>{$('#fRe').disabled=true;cmd({k:'re'})};$('#fMenu').onclick=()=>{closeDlg();quit()}}
function quit(){spinId++;tutEnd();if(keepO){Object.assign(O,keepO);keepO=null;save()}if(Net.on)Net.bye();if(/^#join-/i.test(location.hash))history.replaceState(null,'',location.pathname+location.search);shut();G=null;ME=0;over=false;cam.f=1;P=[];todo=[];sceneKey='';clearCtrl();paused=false;banT=0;outQ.length=0;paintField();show('menu')}
const HOW=`<ul><li>Drag anywhere to move. Let go and he keeps running.</li><li>As quarterback, tap the field to throw. Aim ahead of the runner.</li><li>On a run play, one receiver lines up behind you as the running back. He glows: tap him to hand off.</li><li>Want to catch it instead? Before the snap, tap a receiver. Follow his lit route and the quarterback throws ahead of you, even at a sprint. Stray off it and you are harder to hit.</li><li>On defense and returns, tap a teammate to become him.</li><li><b>Tackle</b> lunges at the runner. With the ball, it dives for one more yard.</li><li><b>Jump</b> hops a tackle but burns a lot of stamina.</li><li><b>Sprint</b>: hold it to run faster. It drains stamina twice as fast.</li><li><b>Push</b>: play as a lineman and tap it fast to beat your blocker.</li><li>You have 10 seconds to pick a play and snap it. Each team gets two timeouts a half, and only the team that calls one gets to change its play. Read how they line up: if the corners move in, call timeout and switch to a pass.</li><li><b>Rookie</b> gives you 15 seconds and three timeouts. <b>Legend</b> hides the routes on the field, so remember your play card.</li><li>You can start dragging before the snap, and your player takes off the moment the ball moves.</li><li>Every player is a little different: quick, explosive, tireless or springy.</li><li>Running drains stamina, shown by the ring around your player. Tired players slow down.</li></ul>`;
let over=false;/* settings opened on top of a paused game */
function pauseMenu(){dialog(`<h2>Paused</h2><button class="go">Resume</button><button>Settings</button><button>How to play</button><button>Quit game</button>`);const q=$('#box').querySelectorAll('button');
 q[0].onclick=()=>{closeDlg();paused=false;cmd({k:'pz',v:0})};q[1].onclick=()=>{closeDlg();over=true;settings()};
 q[2].onclick=()=>{dialog(`<h2>How to play</h2>${HOW}<button class="go">Back</button>`);$('#box .go').onclick=pauseMenu};q[3].onclick=()=>{const pr=G.prac||G.tut;dialog(`<h2>${G.tut?'Leave the tutorial?':pr?'Leave practice?':'Quit this game?'}</h2><p>${G.tut?'You can start it again any time from the Play screen.':pr?'You will go back to the main menu.':G.sea?'Leaving a season game counts as a loss.':'It ends right now and you will see the final score.'}</p><button class="go">Keep playing</button><button id="qY">${pr?'Leave':'Quit game'}</button>`);
  $('#box .go').onclick=pauseMenu;$('#qY').onclick=()=>{closeDlg();paused=false;cmd({k:'pz',v:0});if(pr)quit();else cmd({k:'quit'})}}}
$('#pause').onclick=()=>{if(!G||G.st=='final'||!$('#dlg').hidden)return;paused=true;cmd({k:'pz',v:1});pauseMenu()};
/* a pixel canvas filling its element. pxl = screen pixels per art pixel */
function pix(c,pxl,fn){const r=c.getBoundingClientRect(),w=Math.max(8,R0(r.width/pxl)),h=Math.max(8,R0(r.height/pxl));if(c.width!=w||c.height!=h){c.width=w;c.height=h}const g=c.getContext('2d');g.imageSmoothingEnabled=false;fn(g,w,h)}
function portrait(c,k,s,a=0,sk=-1){pix(c,2.5,(g,w,h)=>{g.clearRect(0,0,w,h);sprite(g,w/2,h/2,a,s/2.5,k,{ph:.9,num:12,skin:SK[sk<0?2:sk],ball:true})})}
/* little icons, one character per pixel */
const ICON={note:'...###### ...###### ...#....# ...#....# ...#....# ...#....# .###..### ####.#### .##...##.',buzz:'..#####.. #.#...#.# #.#...#.# #.#...#.# #.#...#.# #.#...#.# #.#...#.# #.#.#.#.# ..#####..',clock:'..#####.. .#.....#. #...#...# #...#...# #...###.# #.......# #.......# .#.....#. ..#####..',star:'....#.... ....#.... ...###... ######### .#######. ..#####.. ..#####.. .###.###. .#.....#.',flag:'##....... #######.. ########. ########. #######.. ##....... ##....... ##....... ##.......',run:'....##... ....##... ..####... .#.##.##. #..##.... ...###... ..#..#... .#....#.. #.....##.',route:'......### ......### ......#.. ......#.. ..#####.. ..#...... ..#...... .###..... .###.....',hand:'..#.#.#.. ..#.#.#.# ..#.#.#.# #.####### ######### .######## ..######. ..######. ...####..',sound:'...#..... ..##..#.. ####...#. ####.#.#. ####.#.#. ####.#.#. ####...#. ..##..#.. ...#.....',ball:'......### ...###### ..###.### .###.###. .##.####. ###.####. ######... #####.... ##.......'};
const icon=(n,c=INK)=>{const[v,g]=cvs(9,9);[...ICON[n].replace(/ /g,'')].forEach((q,i)=>{if(q=='#')box(g,i%9,i/9|0,1,1,c)});return v.toDataURL()};
const pills=(k,v)=>`<div class="seg">${v.map(([l,x])=>`<button data-k="${k}" data-v="${x}" aria-pressed="${O[k]==x}">${l}</button>`).join('')}</div>`;
const sw=(k,n)=>`<button class="sw2" role="switch" data-t="${k}" aria-checked="${!!O[k]}" aria-label="${n}"><i></i></button>`;
function wire(el,redo){el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{O[b.dataset.k]=+b.dataset.v;save();sfx.click();apply();redo()});el.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const k=b.dataset.t;O[k]=O[k]?0:1;save();sfx.click();b.setAttribute('aria-checked',!!O[k])})}
/* a volume slider. All the way down is off */
const fader=(i,n,k,on)=>`<div class="opt vol"><img src="${icon(i)}" alt=""><span>${n}</span><b>${O[on]&&O[k]?O[k]+'%':'Off'}</b><input type="range" min="0" max="100" step="5" value="${O[on]?O[k]:0}" data-vol="${k}" data-on="${on}" aria-label="${n} volume"></div>`;
function faderWire(el){el.querySelectorAll('[data-vol]').forEach(e=>{e.oninput=()=>{const v=+e.value,k=e.dataset.vol;O[e.dataset.on]=v?1:0;if(v)O[k]=v;e.parentNode.querySelector('b').textContent=v?v+'%':'Off';wake();setVol()};e.onchange=()=>{save();if(e.dataset.vol=='vs')sfx.whistle()}})}
function settings(){show('set');const row=(i,n,h,c)=>`<div class="opt ${c||''}"><img src="${icon(i)}" alt=""><span>${n}</span>${h}</div>`;
 $('#setB').innerHTML=`<h3>Game</h3>${row('flag','Penalties',sw('pen','Penalties'))}<h3>Controls</h3>${row('run','Keep running when you let go',sw('coast','Keep running'))}${row('route','Show routes before the snap',sw('routes','Show routes'))}${row('hand','Buttons on the',pills('side',[['Left',1],['Right',0]]))}${row('ball','Instant replays',sw('rep','Instant replays'))}<h3>Sound and feel</h3>${fader('sound','Sound effects','vs','sound')}${fader('note','Music','vm','music')}${canBuzz?row('buzz','Vibration',sw('buzz','Vibration')):''}<button id="setHow">How to play</button><p id="kept"${kept?'':' hidden'}>Saved on this phone. Everything but multiplayer works with no internet.</p>`;
 wire($('#setB'),()=>{const y=$('#setB').scrollTop;settings();$('#setB').scrollTop=y});faderWire($('#setB'));$('#setHow').onclick=()=>{dialog(`<h2>How to play</h2>${HOW}<button class="go">Got it</button>`);$('#box .go').onclick=closeDlg}}
/* ---------- Customize. The Team tab is also the team and jersey picker ---------- */
const allTeams=()=>[...STOCK,...BONUS.filter((t,i)=>!lockOf('team',i)),...O.teams],mine0=()=>allTeams().find(t=>t.id==O.sel)||STOCK[0],myTeam=()=>champ(side(mine0(),O.kit)),myRaw=()=>({...mine0(),k:O.kit,cel:O.cel,...myPerks()});
const cz={tab:0,ed:null,dirty:false,isNew:false,part:0,take:0,done:null,back:null},curT=()=>cz.ed||mine0();
const chooseTeam=(done,back)=>{Object.assign(cz,{tab:1,ed:O.teams.some(t=>t.id==O.sel)?structuredClone(mine0()):null,dirty:false,isNew:false,done,back:back||(()=>show('menu'))});customize()},withTeam=(done,back)=>O.picked?done(myTeam()):chooseTeam(done,back);
/* unsaved changes are never lost quietly */
function leaveEdit(then){if(!cz.dirty){cz.ed=null;return then()}dialog(`<h2>Save ${esc(cleanName(cz.ed.name)||'this team')}?</h2><button class="go">Save</button><button>Don't save</button><button>Keep editing</button>`);const q=$('#box').querySelectorAll('button');q[0].onclick=()=>{closeDlg();if(badName())return;saveTeam();cz.ed=null;then()};q[1].onclick=()=>{closeDlg();cz.ed=null;cz.dirty=false;then()};q[2].onclick=closeDlg}
function badName(){if(!naughty(cz.ed.name))return false;dialog('<h2>Pick another name</h2><p>That team name is not allowed. Your colors and jerseys are still here.</p><button class="go">OK</button>');$('#box .go').onclick=()=>{closeDlg();$('#tName')?.focus()};return true}
function saveTeam(){const t=cleanTeam({...cz.ed,name:cleanName(cz.ed.name)||`My Team ${O.teams.length+1}`,ab:''}),i=O.teams.findIndex(q=>q.id==t.id);if(i<0)O.teams.push(t);else O.teams[i]=t;O.sel=t.id;O.picked=1;cz.ed=structuredClone(t);cz.dirty=cz.isNew=false;save();sceneKey=''}
const useTeam=id=>leaveEdit(()=>{O.sel=id;O.picked=1;save();sceneKey='';cz.ed=O.teams.some(t=>t.id==id)?structuredClone(mine0()):null;customize()});
function newTeam(from){leaveEdit(()=>{if(O.teams.length>=20)return dialog('<h2>That is a full league</h2><p>You can keep 20 teams. Delete one to make room.</p><button class="go">OK</button>'),void($('#box .go').onclick=closeDlg);const id='c'+Date.now().toString(36);let kits;if(from)kits=structuredClone(from.kits);else{const[a,b,c]=shuffle(PAL.filter(c=>lum(c)<.75)),h={body:a,trim:b,hel:pickOf([a,b,CREAM]),str:c,pants:pickOf([CREAM,b,a]),glove:b,pat:R()*4|0};if(h.str==h.hel)h.str=CREAM;kits=[h,suggest(h,1),suggest(h,2)]}
 cz.ed={id,name:from?cleanName(from.name.slice(0,14)+' 2'):'',kits,skin:from?from.skin:-1,hand:from?from.hand:'R'};cz.isNew=cz.dirty=true;cz.part=0;O.kit=0;customize();$('#cust .body').scrollTop=$('#tEdit').offsetTop-$('#cust .body').offsetTop-6})}
function customize(){show('cust');const y=$('#cust .body').scrollTop,B=$('#cuB'),t=curT(),s=side({...t,name:t.name||'New team'},O.kit),plate=$('#cuN');$('#cuS').classList.toggle('game',!cz.tab);
 $('#cust .bar2 h2').textContent=tu?'Your team':cz.done?'Pick your team':'Customize';$('#cuX').textContent=cz.done?'Choose':'Done';$('#cuBack').hidden=!cz.done;$('#cuTabs').innerHTML=['Gameplay','Team'].map((n,i)=>`<button role="tab" aria-pressed="${cz.tab==i}">${n}</button>`).join('');[...$('#cuTabs').children].forEach((b,i)=>b.onclick=()=>{cz.tab=i;sfx.click();customize();$('#cust .body').scrollTop=0});
 plate.hidden=!cz.tab;plate.textContent=t.name||'New team';plate.style.background=s.c1;plate.style.color=inkOn(s.c1);$('#cuFoot').hidden=!(cz.tab&&cz.dirty);
 if(!cz.tab){B.innerHTML=`<h3>Field color</h3><div class="tiles">${TURF.map((f,i)=>tile('turf',i,`<i class="tf" style="background:linear-gradient(${f[3]},${f[3]}) center/100% 3px no-repeat,repeating-linear-gradient(${f[1]} 0 12px,${f[2]} 12px 24px)"></i>`,f[0])).join('')}</div><h3>Ball</h3><div class="tiles">${BALL.map((f,i)=>tile('ball',i,'<canvas class="bl"></canvas>',f[0])).join('')}</div><h3>Ball trail</h3><div class="tiles">${TRAILS.map((n,i)=>tile('trail',i,`<canvas class="trc" data-n="${i}"></canvas>`,n)).join('')}</div><h3>Touchdown dance</h3><div class="tiles four dn3">${CELS.map((n,i)=>tile('cel',i,'',n)).join('')}</div><h3>Champion perks</h3>${PERKS.map(([n,d],i)=>{const g=lockOf('perk',i),on=!O.poff.includes(i);return`<div class="opt perk${g?' no':''}"><span>${n}<small>${g?g.t:d}</small></span>${g?'<i class="lk"></i>':`<button class="sw2" data-perk="${i}" role="switch" aria-checked="${on}" aria-label="${n}"><i></i></button>`}</div>`}).join('')}`;
  B.querySelectorAll('[data-perk]').forEach(b=>b.onclick=()=>{const i=+b.dataset.perk;O.poff=O.poff.includes(i)?O.poff.filter(q=>q!=i):[...O.poff,i];save();sceneKey='';sfx.click();customize()});
  B.querySelectorAll('.trc').forEach(c=>pix(c,2,(g,w,h)=>{g.fillStyle='#5d9a4e';g.fillRect(0,0,w,h);const n=+c.dataset.n,m=myTeam();if(n)for(let i=7;i;i--)puff(g,w-12-i*((w-22)/8),h/2+Math.sin(i*.45)*3,i,n,[m.c1,m.c2]);ball(g,w-9,h/2,5,1.35)}));wire(B,customize);locks(B);B.querySelectorAll('.bl').forEach((c,i)=>pix(c,2.5,(g,w,h)=>{const o=O.ball;O.ball=i;ball(g,w/2,h/2,9,.8);O.ball=o}));}
 else{const list=allTeams(),own=!!cz.ed;
  B.innerHTML=`<h3>Teams</h3><div class="strip tm2">${list.map(q=>`<button data-id="${esc(q.id)}" aria-pressed="${!cz.isNew&&(cz.ed?cz.ed.id:O.sel)==q.id}"><canvas></canvas><span>${esc(q.name)}</span></button>`).join('')}<button id="tNew"${cz.isNew?' aria-pressed="true"':teamLock()?` class="lk" data-g="${teamLock().id}"`:''}><i class="plus"></i><span>New team</span></button></div>
  <h3>Jersey</h3><div class="tiles" id="tJ">${t.kits.map((k,i)=>`<button aria-pressed="${O.kit==i}"><canvas class="jk"></canvas>${KITN[i]}</button>`).join('')}</div>
  ${own?`<div id="tEdit" class="edit"><label for="tName">Team name</label><input id="tName" maxlength="18" autocomplete="off" spellcheck="false" placeholder="Name your team" value="${esc(t.name)}">
   <h3>${KITN[O.kit]} colors</h3><div class="parts">${PARTS.map((p,i)=>`<button aria-pressed="${cz.part==i}"><i style="background:${t.kits[O.kit][p[0]]}"></i>${p[1]}</button>`).join('')}</div><div class="pal">${PAL.map(c=>`<button style="background:${c}" aria-label="${c}" aria-pressed="${t.kits[O.kit][PARTS[cz.part][0]]==c}"></button>`).join('')}</div>
   <div class="seg" id="tPat">${PATS.map((n,i)=>{const g=lockOf('pat',i);return`<button ${g?`class="lk" data-g="${g.id}"`:''} aria-pressed="${t.kits[O.kit].pat==i}">${n}</button>`}).join('')}</div><button id="tSug">Make my other two jerseys</button><p class="note">Builds them from your ${KITN[O.kit].toLowerCase()} colors. Tap again for a different take.</p>
   <h3>Players</h3><div class="pal skin"><button class="mixd" aria-pressed="${t.skin<0}">Mixed</button>${SK.map((c,i)=>`<button style="background:${c}" aria-label="Skin tone ${i+1}" aria-pressed="${t.skin==i}"></button>`).join('')}</div><div class="opt"><span>Running hand</span><div class="seg" id="tHand"><button aria-pressed="${t.hand=='L'}">Left</button><button aria-pressed="${t.hand!='L'}">Right</button></div></div>${cz.isNew?'':'<button id="tDel">Delete this team</button>'}</div>`:`<button id="tCopy"${teamLock()?` class="lk" data-g="${teamLock().id}"`:''}>Make my own version</button>`}`;
  const row=B.querySelector('.tm2');row.querySelectorAll('[data-id]').forEach((b,i)=>{portrait(b.firstChild,side(list[i],0).kit,21);b.onclick=()=>{sfx.click();useTeam(list[i].id)}});const on=row.querySelector('[aria-pressed=true]');if(on)row.scrollLeft=on.offsetLeft-row.clientWidth/2+on.clientWidth/2;
  $('#tNew').onclick=()=>{sfx.click();newTeam()};if(!own)$('#tCopy').onclick=()=>{sfx.click();newTeam(t)};if(!cz.isNew)locks(B);[...$('#tJ').children].forEach((b,i)=>{portrait(b.firstChild,side(t,i).kit,27,0,t.skin);b.onclick=()=>{O.kit=i;save();sfx.click();customize()}});
  if(own){const ch=f=>()=>{f();cz.dirty=true;sfx.click();customize()},K=t.kits[O.kit];
   $('#tName').oninput=e=>{t.name=e.target.value;cz.dirty=true;plate.textContent=cleanName(t.name)||'New team';$('#cuFoot').hidden=false};$('#tName').onkeydown=e=>{if(e.key=='Enter')e.target.blur()};
   [...B.querySelector('.parts').children].forEach((b,i)=>b.onclick=()=>{cz.part=i;sfx.click();customize()});[...B.querySelector('.pal').children].forEach((b,i)=>b.onclick=ch(()=>K[PARTS[cz.part][0]]=PAL[i]));[...$('#tPat').children].forEach((b,i)=>b.onclick=ch(()=>K.pat=i));locks($('#tPat'));
   $('#tSug').onclick=ch(()=>{for(const i of[0,1,2])if(i!=O.kit)t.kits[i]=suggest(K,i,cz.take);cz.take++});[...B.querySelector('.skin').children].forEach((b,i)=>b.onclick=ch(()=>t.skin=i-1));[...$('#tHand').children].forEach((b,i)=>b.onclick=ch(()=>t.hand=i?'R':'L'));
   const d=$('#tDel');if(d)d.onclick=()=>{dialog(`<h2>Delete ${esc(t.name)}?</h2><p>You cannot get it back.${O.teams.length>teamRoom()?` You also cannot make another until you ${(teamLock()?.t||'').toLowerCase()}.`:''}</p><button class="go">Keep it</button><button>Delete</button>`);const q=$('#box').querySelectorAll('button');q[0].onclick=closeDlg;q[1].onclick=()=>{closeDlg();O.teams=O.teams.filter(q=>q.id!=t.id);O.sel='d0';cz.ed=null;cz.dirty=false;save();sceneKey='';customize()}}}}
 $('#cust .body').scrollTop=y;const step=d=>{const l=allTeams(),i=l.findIndex(q=>q.id==(cz.ed&&!cz.isNew?cz.ed.id:O.sel));sfx.click();useTeam(l[(i+d+l.length)%l.length].id)};$('#cuL').onclick=()=>step(-1);$('#cuR').onclick=()=>step(1);$('#cuL').hidden=$('#cuR').hidden=!cz.tab}
$('#cuSave').onclick=()=>{sfx.click();if(badName())return;saveTeam();customize()};
$('#cuX').onclick=()=>{sfx.click();leaveEdit(()=>{const d=cz.done;cz.done=null;O.picked=1;save();if(d)d(myTeam());else show('menu')})};$('#cuBack').onclick=()=>{sfx.click();leaveEdit(()=>{const b=cz.back;cz.done=null;b()})};
/* the preview: your player jogging on the chosen field, or the stands and ball */
let pt=0;function preview(dt){pt+=dt;pix($('#cuV'),2.5,(g,w,h)=>{const f=TURF[O.turf];if(cz.tab){const y=R0(pt*26)%48;for(let i=-1;i<h/24+1;i++)box(g,0,i*24+y,w,24,(i+2)%2?f[1]:f[2]);for(let i=-1;i<h/48+1;i++){const q=i*48+y;box(g,0,q,w,2,f[3]);for(const x of[.3,.7])for(let j=1;j<4;j++)box(g,w*x-3,q+j*12,6,1,f[3])}
  const t=curT(),s=side({...t,name:t.name||'x'},O.kit);const s2=champ(s);sprite(g,w/2,h*.4,Math.sin(pt*1.4)*.22,19,s2.kit,{ph:pt*9,num:12,skin:SK[t.skin<0?2:t.skin],ball:true});return}
 const m=R0(h*.52);stands(g,0,w,m,pt,myTeam(),null);box(g,0,m-6,w,5,'#26334a');box(g,0,m-1,w,2,f[3]);for(let i=0;i<8;i++)box(g,0,m+1+i*14,w,14,i%2?f[1]:f[2]);for(let x=w*.1;x<w;x+=w*.2)box(g,x,m+1,2,h,f[3]);
 const u=(pt*.55)%1,at2=q=>[w*(-.1+q*1.2),m+18-Math.sin(q*Math.PI)*h*.42];if(O.trail)for(let i=1;i<8;i++){const q=u-i*.022;if(q>0){const[a,b]=at2(q);g.globalAlpha=.8-i*.09;puff(g,a,b,i,O.trail,[myTeam().c1,myTeam().c2],1.4)}}g.globalAlpha=1;const[a,b]=at2(u);disc(g,a,m+26,7,2,'rgba(24,30,34,.3)');ball(g,a,b,8,pt*9);
 const me=myTeam();dance(g,w*.5,m+(h-m)*.62,0,13,me.kit,SK[me.skin<0?2:me.skin],O.cel,pt%3.1,has(me,4))})}
$('#seX').onclick=()=>{sfx.click();if(over){over=false;show('hud');pauseMenu()}else show('menu')};$('#mSet').onclick=()=>{wake();settings()};$('#mCust').onclick=()=>{wake();Object.assign(cz,{tab:0,done:null,ed:O.teams.some(t=>t.id==O.sel)?structuredClone(mine0()):null,dirty:false,isNew:false});customize()};
function apply(){$('#app').classList.toggle('lefty',!!O.side);paintField()}
$('#mPlay').onclick=()=>{wake();if(O.seen)return startSolo();
 dialog(`<h2>First time here?</h2><p>The tutorial shows you everything: your team, offense, defense and the coin toss. Then you play a 30-second game.</p><button class="go">Start the tutorial</button><button>Skip it</button><p>You can find it later on the Play screen.</p>`);const q=$('#box').querySelectorAll('button'),go=f=>()=>{sfx.click();O.seen=1;save();closeDlg();f()};q[0].onclick=go(tutorial);q[1].onclick=go(startSolo)};$('#mMulti').onclick=()=>{wake();multi()};
$('#act').addEventListener('pointerdown',e=>{e.preventDefault();wake();if(!G||paused)return;cmd({k:'snap'})});
let sprint=null;const press=(id,fn)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();if(!G||paused)return;fn(e)});
press('#bT',()=>cmd({k:'dive'}));press('#bJ',()=>{const c=myC();if(c)cmd({k:lineman(c)?'push':'jump'})});press('#bS',e=>{sprint=e.pointerId;$('#bS').classList.add('on');try{$('#bS').setPointerCapture(sprint)}catch(_){}});
for(const v of['pointerup','pointercancel'])addEventListener(v,e=>{if(e.pointerId===sprint){sprint=null;$('#bS').classList.remove('on')}});
/* ---------- Two linked phones. The host runs the game; the guest sends its stick and taps and mirrors G ---------- */
const lost=()=>Net.on&&Net.age()>3500;const LET='ABCDEFGHJKMNPQRSTUVWXYZ';let hostPick=null,inSid='',inAck=0,mySid='',guestPick=null,gRk=0,asked=false,lobbyOn=false,taken=false,beacon=()=>{};
const HOME=Net.inClaude?'https://claude.ai/artifact/FsqNrDKhEoZBtc864BpKQD':location.origin+location.pathname;
const NOWEB='You are offline. Multiplayer needs the internet, but you can still play the bot or practice.';
function multi(code){dialog(`<h2>Multiplayer</h2><p>Play a friend on two phones. You each call your own offense and defense.</p><button class="go" id="oHost">Create a game</button><button id="oNear">Join nearby</button><div class="join"><label for="oCode">Have a code?</label><div class="row"><input id="oCode" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE"><button id="oJoin">Join</button></div></div><p id="oNote" aria-live="polite"></p><button id="oBack">Back</button>`);
 $('#oHost').onclick=()=>{closeDlg();withTeam(hostLobby)};
 $('#oNear').onclick=()=>{sfx.click();nearby()};
 $('#oJoin').onclick=()=>{const c=$('#oCode').value.toUpperCase().replace(/[^A-Z]/g,'');if(c.length!=5)return void($('#oNote').textContent='A game code is five letters.');joinGame(c)};
 $('#oBack').onclick=()=>{Net.close();closeDlg()};if(!navigator.onLine)note(NOWEB);if(code){$('#oCode').value=code;joinGame(code)}}
/* games being hosted on this Wi-Fi. Names and colours come from other phones, so they are cleaned before use */
function nearby(){Net.close();let list=[],state='',busy='';const t0=Date.now();dialog(`<h2>Nearby games</h2><div id="nList"></div><p id="oNote" aria-live="polite"></p><button id="nBack">Back</button>`);
 const draw=()=>{const el=$('#nList');if(!el)return;const key=JSON.stringify([list,busy]);if(el._k!=key){el._k=key;el.innerHTML='';for(const g of list){const b=document.createElement('button'),c=HEX.test(g.c)?g.c:'#26406e';b.style.background=c;b.style.color=inkOn(c);b.innerHTML=`<span>${esc(kindName(cleanName(g.name)||'A game','A game'))}</span><b>${busy==g.code?'Joining…':'Join'}</b>`;b.onclick=()=>{if(busy)return;busy=g.code;sfx.click();draw();joinGame(g.code)};el.append(b)}}
  if(!busy)note(!navigator.onLine?NOWEB:state=='hidden'?'This network keeps phones hidden from each other. Use the code or QR instead.':state=='failed'?'Could not look for games. Check your internet and try again.':list.length?'':Date.now()-t0<9000?(Net.inClaude?'Looking for open games…':'Looking on your Wi-Fi…'):Net.inClaude?'Nobody is hosting yet. Ask your friend to tap Create a game.':'Nothing yet. Both phones need the same Wi-Fi, and your friend needs to tap Create a game.')};
 const stop=Net.find(l=>{list=l.filter(g=>g&&/^[A-Z]{5}$/.test(g.code)).slice(0,4);draw()},x=>{state=x;draw()}),tick=setInterval(()=>{if($('#nList'))draw();else{clearInterval(tick);stop()}},1000);
 draw();$('#nBack').onclick=()=>{clearInterval(tick);stop();Net.close();sfx.click();multi()}}
function hostLobby(a){hostPick=a;lobbyOn=true;const code=Array.from(crypto.getRandomValues(new Uint8Array(5)),b=>LET[b%23]).join(''),link=HOME+'#join-'+code.toLowerCase();inSid='';inAck=0;taken=false;show('menu');
 dialog(`<h2>Invite your friend</h2><div id="qr"></div><p id="bigc">${code}</p><p id="nearOn">On the same Wi-Fi, they can tap Join nearby. Otherwise they scan this or type the code.</p><div class="opt near"><span>Show to nearby players</span>${sw('near','Show to nearby players')}</div><div class="opt near"><span>Minutes per quarter</span>${pills('qlen',[['1',1],['2',2],['3',3],['5',5]])}</div>${Net.inClaude?'<p>Here in Claude, share this artifact with them first.</p>':''}<p id="oNote" aria-live="polite"></p><button class="go" id="oCopy">Copy invite link</button><button id="oBack">Cancel</button>`);
 const qr=()=>{const q=qrcode(0,'M');q.addData(link);q.make();if($('#qr'))$('#qr').innerHTML=q.createSvgTag({cellSize:4,margin:8,scalable:true})};window.qrcode?qr():Net.loadLib('lib/qrcode.js').then(qr).catch(()=>{});
 $('#oCopy').onclick=()=>navigator.clipboard.writeText('Play me at Sunday Sixes! '+link).then(()=>note('Copied. Send it, then keep this screen open.'),()=>note('Could not copy. Read them the code instead.'));$('#oBack').onclick=()=>{lobbyOn=false;Net.hide();Net.close();closeDlg()};
 beacon=()=>O.near?Net.advertise({code,name:a.name,c:a.c1},ok=>{const e=$('#nearOn');if(e&&!ok)e.textContent='Nearby joining is not available on this network. They can scan this or type the code.'}):Net.hide();wire($('#box'),()=>$('#box').querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',O[b.dataset.k]==b.dataset.v)));const sb=$('#box .sw2'),flip=sb.onclick;sb.onclick=()=>{flip();beacon()};beacon();
 Net.open('host',code,{note:t=>note(!navigator.onLine?NOWEB:t=='ready'?'Waiting for your friend…':t),data:fromGuest})}
const note=t=>{const e=$('#oNote');if(e)e.textContent=t};
function joinGame(code){mySid=Math.random().toString(36).slice(2,9);guestPick=null;asked=false;gRk=0;outQ.length=0;outN=0;Net.open('guest',code,{note:t=>note(navigator.onLine?t:NOWEB),data:fromHost});try{history.replaceState(null,'','#join-'+code.toLowerCase())}catch(e){}}
function friendLeft(){if(!Net.on)return;Net.close();lobbyOn=false;if(G&&G.st=='final'){const e=$('#fRe');if(e){e.disabled=true;e.textContent='Your friend left'}return}if(G)quit();else show('menu');dialog('<h2>Your friend left</h2><p>The game has ended.</p><button class="go">Main menu</button>');$('#box .go').onclick=closeDlg}
function fromGuest(d){if(d.bye){if(!lobbyOn)return friendLeft();taken=false;beacon();return note('Your friend left. Waiting…')}if(typeof d.sid!='string')return;if(d.sid!=inSid){inSid=d.sid;inAck=0}
 if(lobbyOn){if(!taken){taken=true;Net.hide()}/* one friend per game, so stop offering it */note('Your friend is picking a team…');const h=d.hello;if(!h||!h.kits||![0,1,2].includes(h.k))return;const ft=cleanTeam(h);ft.name=kindName(ft.name,'Visitors');if(naughty(ft.ab))delete ft.ab;let k=h.k;if(cdist(ft.kits[k].body,hostPick.kit.body)<95)k=far(ft,hostPick.kit);lobbyOn=false;closeDlg();ME=0;begin(3,hostPick,dress({...side(ft,k),cel:cleanCel(h.cel),pk:h.pk&127,ti:cl(h.ti|0,0,99)}));ME=0;return}
 if(!G||G.mode!=3)return;gRk=d.rk;const v=d.v;let sv=null;if(Array.isArray(v)&&isFinite(v[0])&&isFinite(v[1])){const m=Math.max(1,hyp(v[0],v[1]));sv=[v[0]/m,v[1]/m]}U[1].sv=sv;U[1].stop=!!d.stop;U[1].sp=!!d.sp;
 for(const e of Array.isArray(d.q)?d.q.slice(0,12):[])if(e[0]>inAck&&e[1]){inAck=e[0];if(G)act(1,e[1])}}
const KEY=['gid','st','t','q','clock','score','off','los','bx','down','fd','pc','pat','kick','kt','fg','run','thrown','crossed','toss','ban','pz','fx','rk','fl','ft','to','sk','qt','unit','cel','rd'],trim=v=>typeof v=='number'&&!Number.isInteger(v)?n2(v):v;
function pack(){const s={};for(const k of KEY)s[k]=trim(G[k]);if(G.toss)s.toss={...G.toss,u:n2(G.toss.u)};if(G.st=='final')s.stats=G.stats;s.ack=inAck;s.sid=inSid;const i=PLAYS.indexOf(G.off==1?G.play:G.dp);s.pl=i;const q=G.pend[1];if(q){const{cb,...o}=q;s.ask=o}s.c=P.indexOf(U[1].c);
 s.P=P.map(p=>[n2(p.x),n2(p.y),n2(p.a),n2(p.vx),n2(p.vy),(p.down>0?1:0)|(p.dive>0?2:0)|(p.stun>0?4:0),n2(p.stam),n2(p.jump>0?p.jump:0),p.pw||0]);
 const b=B;s.B={m:b.m,k:b.k,x:n2(b.x),y:n2(b.y),h:n2(b.h||0),i:P.indexOf(b.by),t:n2(b.t||0)};if(b.m=='air')Object.assign(s.B,{x0:n2(b.x0),y0:n2(b.y0),x1:n2(b.x1),y1:n2(b.y1),T:n2(b.T),pk:n2(b.pk)});
 if(gRk!=G.rk+'/'+G.gid)s.tm=G.tm,s.ro=P.map(p=>[p.t,p.role,p.slot,p.num,SK.indexOf(p.skin),n2(p.hx||0),n2(p.hy||0),p.t==1&&p.job||0,p.t==1&&p.path?p.path.map(w=>w.map(n2)):0]);return s}
function fromHost(d){if(d.bye)return friendLeft();
 if(d.lobby){if(asked)return;asked=true;closeDlg();const back=()=>{Net.bye();show('menu')};withTeam(a=>{guestPick=myRaw();show('menu');dialog('<h2>Starting…</h2><p id="oNote"></p>')},back);return}
 const s=d.s;if(!s||!Array.isArray(s.P)||s.sid!=mySid)return;
 if(!G||G.gid!=s.gid){if(!s.tm?.[0]||!s.tm[1])return;closeDlg();ME=1;newGame(3,cleanSide(s.tm[0]),cleanSide(s.tm[1]));G.gid=s.gid;P=[];G.rk=-1;cam.f=-1;paintField();for(const k in seen)delete seen[k];paused=false}
 if(s.unit&&s.rk!=G.rk&&s.ro)runOff(G.unit,s.unit,P);else if(s.unit)s.unit=G.unit;
 const rk=G.rk;for(const k of KEY)if(s[k]!==undefined)G[k]=s[k];else if(k!='rk')G[k]=null;G.rk=rk;if(s.stats)G.stats=s.stats;G.pend=[null,s.ask||null];while(outQ.length&&outQ[0][0]<=s.ack)outQ.shift();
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
const down=(id,[x,y])=>{if(!G||paused)return;wake();pts.set(id,{x,y,t:performance.now()});if(!joy.on)Object.assign(joy,{on:true,show:false,id,x,y,dx:0,dy:0})};
const drag=(id,[x,y])=>{if(id!==joy.id||!joy.on)return;const dx=x-joy.x,dy=y-joy.y,m=hyp(dx,dy);if(!joy.show&&m<9)return;joy.show=true;const q=Math.min(1,m/42)/(m||1);joy.dx=dx*q;joy.dy=dy*q;if(m>70){joy.x=x-dx/m*70;joy.y=y-dy/m*70}};
const up=(id,[x,y],ok)=>{const p=pts.get(id);if(!p)return;pts.delete(id);const mine=id===joy.id,moved=mine?joy.show:hyp(x-p.x,y-p.y)>16;if(mine)Object.assign(joy,{on:false,id:null,dx:0,dy:0,show:false});if(ok&&G&&!paused&&!moved&&performance.now()-p.t<400){const[a,b]=toW(x*JK,y*JK);cmd({k:'tap',x:+a.toFixed(1),y:+b.toFixed(1)})}};
/* phones: raw touches, which stay with the field until the finger lifts. Mouse and pen use pointer events */
const TOUCH='ontouchstart'in window,each=(e,f)=>{e.preventDefault();for(const t of e.changedTouches)f('t'+t.identifier,pos(t))};
cv.addEventListener('touchstart',e=>{const on=new Set([...e.touches].map(t=>'t'+t.identifier));for(const k of[...pts.keys()])if(k[0]=='t'&&!on.has(k))up(k,[0,0],false);each(e,down)},{passive:false});
cv.addEventListener('touchmove',e=>each(e,drag),{passive:false});cv.addEventListener('touchend',e=>each(e,(i,p)=>up(i,p,true)),{passive:false});cv.addEventListener('touchcancel',e=>each(e,(i,p)=>up(i,p,false)),{passive:false});
$('#ctl').addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
const ptr=f=>e=>{if(TOUCH&&e.pointerType=='touch')return;f('p'+e.pointerId,pos(e),e)};
cv.addEventListener('pointerdown',ptr((i,p,e)=>{e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}down(i,p)}));cv.addEventListener('pointermove',ptr(drag));cv.addEventListener('pointerup',ptr((i,p)=>up(i,p,true)));cv.addEventListener('pointercancel',ptr((i,p)=>up(i,p,false)));
$('#to').onclick=()=>{sfx.click();cmd({k:'to'})};$('#skip').onclick=()=>{sfx.click();cmd({k:'sk'})};
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=1;if(k==' '&&G&&!paused&&!e.repeat&&!/BUTTON|INPUT/.test(document.activeElement.tagName)){e.preventDefault();cmd({k:G.st=='pre'&&mine(G.off)?'snap':'dive'})}});addEventListener('keydown',e=>{const k=e.key.toLowerCase(),c=G&&!paused&&myC();if(c&&k=='j'&&!e.repeat)cmd({k:lineman(c)?'push':'jump'})});addEventListener('keyup',e=>delete keys[e.key.toLowerCase()]);
document.addEventListener('visibilitychange',()=>{if(AC)document.hidden?AC.suspend().catch(()=>{}):AC.resume().catch(()=>{});if(document.hidden){for(const k in keys)delete keys[k];if(G&&cur=='hud'&&$('#dlg').hidden)$('#pause').onclick()}});
size();apply();show('menu');const ro=new ResizeObserver(size);ro.observe($('#app'));if(document.fonts)Promise.all(['400 20px "Jersey 25"','400 20px "Jersey 10"','400 20px "Jersey 15"'].map(f=>document.fonts.load(f))).then(()=>{fontsIn=1;paintField();sceneKey=''}).catch(()=>{});
let lt=performance.now();(function loop(t){requestAnimationFrame(loop);const raw=t-lt,dt=Math.min(.05,Math.max(0,raw/1000)||0);lt=t;if(AUTO)return;if(G){const u=U[mineT()];u.sv=paused?null:stick();u.stop=!O.coast&&!tu;u.sp=!paused&&(sprint!=null||!!keys.shift||((!!G.toss||G.st=='intro')&&hurry));
  if(guest())mirror(dt);else if(!G.pz&&!G.frz&&!(G.mode==3&&lost())){for(let n=G.st=='intro'&&(hurry||U[1].sp)?8:2;n--&&G;)step(dt/2)}}
 if(G){pace(raw);if(!live())prepare()}tutTick();musicTick();if(G)record();
 if(!G){if(cur=='cust')preview(dt);else if(!['set','setup','sea','car'].includes(cur))draw(dt);return}const want=G.toss?'toss':'hud';if(cur!=want&&!over){show(want);tk=''}
 if((G.st=='final')!=!!seen.fin){seen.fin=G.st=='final';if(seen.fin){over=paused=false;fresh=G.tut||G.prac?[]:tally();G.tut?tutFinal():finalUI()}else closeDlg()}
 draw(G.pz?0:dt);news();prompts();if(G.toss)tossUI();hud(dt)})(lt);
/* on the website, keep a copy of the whole game on the phone so it opens and plays with no internet */
let kept=false;if(!Net.inClaude&&'serviceWorker'in navigator){navigator.serviceWorker.register('sw.js').catch(()=>{});navigator.serviceWorker.ready.then(()=>{kept=true;const e=$('#kept');if(e)e.hidden=false}).catch(()=>{});if(matchMedia('(display-mode:standalone)').matches)navigator.storage?.persist?.().catch(()=>{})}
invited();
if(location.hash=='#selftest'||window.SIXES_TEST)window.SS={PERKS,STOCK,has,champ,myPerks,teamRoom,confetti,cup,crownArt,fans:()=>fans(),puff,faders,setVol,TRAILS,CELS,lockOf,async tuneCheck(n,sec){const live=AC,k=mus.out,nz=mus.noise,S=SONGS[n],q=new OfflineAudioContext(1,44100*sec,44100);AC=q;mus.out=q.createGain();mus.out.gain.value=S.vol;mus.out.connect(q.destination);const b=q.createBuffer(1,22050,44100),d=b.getChannelData(0);for(let i=0;i<22050;i++)d[i]=R()*2-1;mus.noise=b;const e=30/S.bpm;for(let i=0;i*e<sec-.5;i++)playStep(S,i,.05+i*e,e);const r=(await q.startRendering()).getChannelData(0);AC=live;mus.out=k;mus.noise=nz;return Array.from(r,v=>Math.round(v*32767))},naughty,GOALS,tally,season,career,seaPlay,seaDone,table,dance,SONGS,playStep,get rec(){return rec},get mus(){return mus},get keepO(){return keepO},BONUS,tutorial,LESSONS,lead,get tu(){return tu},tutGame,act,JKs:()=>JK,suggest,cz,side,myTeam,allTeams,get leaving(){return leaving.length},ref,startPractice,runDrill,toPrac,routeAt,cam,get flag(){return flag},get K(){return K},get todo(){return todo.length},get parts(){return parts.length},toW,foul,throwFlag,O,reach,DBG:()=>B,traits,shows:show,settings,customize,pre:toPre,run:runAI,ready,sim(n){AUTO=true;const out=[];for(let i=0;i<n;i++){newGame(1,{t:i%32,k:0},{t:(i+7)%32,k:1});G.first=i%2;G.st='wait';kickoff(1-G.first);let s=0,stuck=0;while(G.st!='final'&&s++<200000)step(1/60);out.push({score:G.score,q:G.q,s:s/60|0,st:G.st,stats:G.stats});closeDlg()}AUTO=false;quit();return out},get G(){return G},get P(){return P},get B(){return B},get ctrl(){return myC()},PLAYS,DFORM,FORM,rel,U,cmd,Net,get ME(){return ME},toS,step,series,kickoff,patTry,begin:(m,a,b)=>{spinId++;newGame(m,a,b);G.st='wait'}};
}
