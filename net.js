/* Linking two phones. Everything sent is a full, repeatable state, so a lost message never matters.
   On a normal website the phones talk directly over WebRTC; the free PeerJS server only matches the code.
   Inside Claude, WebRTC is blocked, so the page uses Claude's own live room instead.
   If two phones cannot reach each other, add a TURN relay to PEER: {config:{iceServers:[...]}} */
const Net=(()=>{
const PEER=window.SIXES_PEER||{},PRE='sunday-sixes-v10-',inClaude=/claude/i.test(location.hostname)||!!window.SIXES_ROOM;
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
return{open,close,loadLib,inClaude,send:d=>cur?.out?.(d),bye(){cur?.out?.({bye:Date.now()});const m=cur;cur=null;if(m)setTimeout(()=>{m.live=false;m.lock?.release().catch(()=>{});m.end?.()},400)},get on(){return!!cur},get role(){return cur?.role},get code(){return cur?.code},age:()=>cur&&cur.rx?performance.now()-cur.rx:0}})();
