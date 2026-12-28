/* Linking two phones. Everything sent is a full, repeatable state, so a lost message never matters.
   On a normal website the phones talk directly over WebRTC; the free PeerJS server only matches the code.
   Inside Claude, WebRTC is blocked, so the page uses Claude's own live room instead.
   If two phones cannot reach each other, add a TURN relay to PEER: {config:{iceServers:[...]}} */
const Net=(()=>{
const PEER=window.SIXES_PEER||{},PRE='sunday-sixes-v12-',inClaude=/claude/i.test(location.hostname)||!!window.SIXES_ROOM;
let cur=null;
const loadLib=src=>new Promise((y,n)=>{const s=document.createElement('script');s.src=src;s.onload=y;s.onerror=()=>n(Error('load'));document.head.append(s)});
function open(role,code,cb){
 close();const me=cur={role,code,live:true,rx:0,out:null};code=code.toLowerCase();
 me.got=d=>{if(cur!==me||!d||typeof d!='object')return;me.rx=performance.now();try{cb.data(d)}catch(e){console.warn(e)}};
 me.note=t=>{if(cur===me)cb.note(t)};me.note('Connecting…');(inClaude?viaRoom:viaPeer)(me,code);navigator.wakeLock?.request('screen').then(l=>{cur===me?me.lock=l:l.release()}).catch(()=>{});return me}
async function viaRoom(me,code){try{
  const room=await Promise.race([Promise.resolve(self.claude?.use?.('room')),new Promise(r=>setTimeout(r,20000,null))]);if(!me.live)return;
  if(!room)return me.note('Online play is not available in this view. Open the game from its own link while signed in.');
  const R=await room.join('sixes-'+code);if(!me.live)return R.leave();let last=null,peer=null;
  R.onPeers(c=>{const want=me.role=='host'?'guest':'host',all=c.peers.filter(p=>!p.sameTab&&p.presence.r==want);const p=all.find(q=>q.peer==peer&&Date.now()-q.updatedAt<4000)||all.sort((a,b)=>b.updatedAt-a.updatedAt)[0];peer=p?.peer;if(p&&p.presence.d!==last){last=p.presence.d;me.got(last)}},()=>me.note('The connection closed.'));
  me.out=d=>R.presence({r:me.role,d}).catch(()=>{});me.end=()=>R.leave().catch(()=>{});me.note(me.role=='host'?'ready':'Looking for the game…')}catch(e){me.note('Could not connect. Check your internet and try again.')}}
async function viaPeer(me,code){
 try{if(!window.Peer)await loadLib('lib/peerjs.min.js')}catch(e){return me.note('The online part did not load. Check your internet and reload.')}
 const host=me.role=='host',id=PRE+code;let peer,con=null,again=0,dial=0,seen=0;
 const drop=c=>{if(con===c){con=null;me.out=null}try{c.close()}catch(e){}if(!host)redial(1200)};
 const hook=c=>{c.on('open',()=>{if(!me.live)return c.close();if(host&&con&&performance.now()-seen<4000)return c.close();clearTimeout(dial);const old=con;con=c;seen=performance.now();if(old)try{old.close()}catch(e){}me.out=d=>{try{if(c.open&&(c.dataChannel?.bufferedAmount||0)<60000)c.send(d)}catch(e){}};if(!host)me.note('Connected')});
  c.on('data',d=>{if(c===con){seen=performance.now();me.got(d)}});c.on('close',()=>drop(c));c.on('error',()=>drop(c))};
 const redial=ms=>{clearTimeout(again);again=setTimeout(()=>{if(!me.live||con)return;if(!peer||peer.destroyed)return start();if(peer.disconnected){try{peer.reconnect()}catch(e){}return redial(2500)}
  const c=peer.connect(id,{reliable:false,serialization:'json'});if(!c)return redial(2500);hook(c);clearTimeout(dial);dial=setTimeout(()=>{if(con!==c){me.note('Your networks are not letting the phones connect. Try the same Wi-Fi.');try{c.close()}catch(e){}redial(500)}},14000)},ms)};
 const start=()=>{if(!me.live)return;const p=peer=host?new Peer(id,PEER):new Peer(PEER);
  p.on('open',()=>{if(!me.live)return p.destroy();me.note(host?'ready':'Looking for the game…');if(!host)redial(0)});p.on('connection',c=>host?hook(c):c.close());
  p.on('disconnected',()=>setTimeout(()=>{if(me.live&&p===peer&&!p.destroyed&&p.disconnected)try{p.reconnect()}catch(e){}},1500));
  p.on('error',e=>{if(!me.live||p!==peer)return;if(e.type=='peer-unavailable'){clearTimeout(dial);me.note('No game with that code yet. Check it, and make sure your friend is still on the code screen.');return redial(2000)}
   if(e.type=='browser-incompatible')return me.note('This browser cannot link to another phone.');if(e.type!='webrtc')me.note('Could not reach the matching server. Trying again…');
   if(p.destroyed||!p.open)setTimeout(()=>{if(me.live&&p===peer&&!p.open){if(!p.destroyed)p.destroy();start()}},2500)})};
 const watch=setInterval(()=>{if(con&&performance.now()-seen>9000)drop(con)},2000),bye=()=>peer?.destroy();addEventListener('pagehide',bye);
 me.end=()=>{clearInterval(watch);clearTimeout(again);clearTimeout(dial);removeEventListener('pagehide',bye);peer?.destroy()};start()}
function close(){const m=cur;if(!m)return;cur=null;m.live=false;m.lock?.release().catch(()=>{});m.end?.()}
/* ---- Join nearby. Phones on one Wi-Fi share a public internet address. A host also claims an id made from a scramble of
   that address, and anyone on the same Wi-Fi can work out the same id and ask what game is there. No location, no permission. */
const NEAR='sunday-sixes-near3-',SLOTS=4;let shown=null;
const wifi=()=>window.SIXES_WIFI?Promise.resolve(window.SIXES_WIFI):new Promise(res=>{let pc,v6=null,done=x=>{done=()=>{};clearTimeout(t);try{pc.close()}catch(e){}res(x)};const t=setTimeout(()=>done(v6),6000);
 try{pc=new RTCPeerConnection({iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]});pc.createDataChannel('x');pc.onicecandidate=e=>{if(!e.candidate)return done(v6);const c=e.candidate.candidate.split(' ');if(c[7]!='srflx')return;if(/^\d+\.\d+\.\d+\.\d+$/.test(c[4]))done(c[4]);else if(c[4].includes(':'))v6=c[4].split(':').slice(0,4).join(':')};pc.createOffer().then(o=>pc.setLocalDescription(o)).catch(()=>done(null))}catch(e){done(null)}});
const spotId=async ip=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('sixes|'+ip)))].slice(0,10).map(b=>b.toString(16).padStart(2,'0')).join('');
function hide(){const s=shown;shown=null;s?.end?.()}
/* host: be findable. say(true) once it is */
async function advertise(info,say){hide();const me=shown={};const live=()=>shown===me;try{
  if(inClaude){const room=await self.claude?.use?.('room');if(!room||!live())return say(false);const R=await room.join('sixes-near3');if(!live())return R.leave();me.end=()=>R.leave().catch(()=>{});await R.presence({host:info});return say(true)}
  if(!window.Peer)await loadLib('lib/peerjs.min.js');const ip=await wifi();if(!live())return;if(!ip)return say(false);const id=NEAR+await spotId(ip);let slot=0,p;const claim=()=>{if(!live())return;p=new Peer(id+'-'+slot,PEER);me.end=()=>p.destroy();
   p.on('open',()=>live()&&say(true));p.on('connection',c=>c.on('open',()=>{if(live())try{c.send(info)}catch(e){}setTimeout(()=>{try{c.close()}catch(e){}},2500)}));p.on('disconnected',()=>setTimeout(()=>{if(live()&&!p.destroyed&&p.disconnected)try{p.reconnect()}catch(e){}},1500));
   p.on('error',e=>{if(!live())return;if(e.type=='unavailable-id'){p.destroy();if(++slot<SLOTS)claim();else say(false)}})};claim()}catch(e){if(live())say(false)}}
/* guest: keep looking. list() gets the games found, status() gets ok, hidden or failed. Returns a stop function */
function find(list,status){let on=true,end=null,timer=0;const got=new Map(),push=()=>{const now=Date.now();for(const[k,v]of got)if(now-v.at>11000)got.delete(k);if(on)list([...got.values()].map(v=>v.info))};
 (async()=>{try{if(inClaude){const room=await self.claude?.use?.('room');if(!on)return;if(!room)return status('failed');const R=await room.join('sixes-near3');if(!on)return R.leave();end=()=>R.leave().catch(()=>{});status('ok');R.onPeers(c=>{if(on)list(c.peers.filter(p=>!p.sameTab&&p.presence.host).map(p=>p.presence.host))},()=>on&&status('failed'));return}
  if(!window.Peer)await loadLib('lib/peerjs.min.js');const ip=await wifi();if(!on)return;if(!ip)return status('hidden');const id=NEAR+await spotId(ip);if(!on)return;const p=new Peer(PEER);end=()=>{clearInterval(timer);p.destroy()};
  const ask=()=>{if(!on||!p.open)return;for(let i=0;i<SLOTS;i++){const c=p.connect(id+'-'+i,{reliable:true,serialization:'json'});if(!c)continue;c.on('data',d=>{if(on&&d&&typeof d=='object'){got.set(i,{info:d,at:Date.now()});push()}});setTimeout(()=>{try{c.close()}catch(e){}},4500)}push()};
  p.on('open',()=>{if(!on)return;status('ok');ask();clearInterval(timer);timer=setInterval(ask,3500)});p.on('disconnected',()=>setTimeout(()=>{if(on&&!p.destroyed&&p.disconnected)try{p.reconnect()}catch(e){}},1500));p.on('error',e=>{if(on&&e.type!='peer-unavailable'&&e.type!='webrtc')status('failed')})}catch(e){if(on)status('failed')}})();
 return()=>{on=false;end?.()}}
return{open,close,advertise,hide,find,loadLib,inClaude,send:d=>cur?.out?.(d),bye(){cur?.out?.({bye:Date.now()});const m=cur;cur=null;if(m)setTimeout(()=>{m.live=false;m.lock?.release().catch(()=>{});m.end?.()},400)},get on(){return!!cur},get role(){return cur?.role},get code(){return cur?.code},age:()=>cur&&cur.rx?performance.now()-cur.rx:0}})();
