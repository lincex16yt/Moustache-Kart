// Moustache Kart GP: real human multiplayer extension for the original game.
(()=>{
'use strict';
const el=(tag,attrs={},text='')=>{const n=document.createElement(tag);Object.assign(n,attrs);if(text)n.textContent=text;return n};
const css=el('style');css.textContent=`
#real-online{position:fixed;z-index:70;bottom:16px;right:16px;width:min(350px,calc(100vw - 32px));box-sizing:border-box;padding:14px;border:3px solid #fff;border-radius:16px;background:#132842ed;color:#fff;box-shadow:0 6px 24px #091b36bb;font:700 14px system-ui;max-height:65vh;overflow:auto}
#real-online h2{font-size:19px;color:#ffe04a;margin:0 0 8px}#real-online label{display:block;margin:7px 0}#real-online input{display:block;width:100%;box-sizing:border-box;padding:9px;color:#15283c;background:white;border:1px solid #8bb5d3;border-radius:8px}
#real-online button{position:static!important;padding:9px 12px;margin:3px;border:0;border-radius:9px;background:#ffd43b;color:#14213d;font:800 13px system-ui;cursor:pointer;width:auto;height:auto}
#real-online button:disabled{opacity:.5}#real-online [hidden]{display:none!important}
#real-online #ro-status{font-size:12px;line-height:1.4;color:#d4eafa}#ro-friends{font-size:12px;margin:5px 0}#ro-hide{float:right}`;
document.head.append(css);
const ui=el('section',{id:'real-online'});ui.innerHTML=`<button id="ro-hide" type="button">−</button><h2>🌐 MULTIPLAYER REALE</h2><div id="ro-body"><label>Nome giocatore<input id="ro-name" maxlength="16" value="Giocatore"></label><label>Codice stanza<input id="ro-code" maxlength="6" placeholder="6 caratteri"></label><div><button id="ro-create" type="button">CREA</button><button id="ro-join" type="button">ENTRA</button><button id="ro-leave" type="button" hidden>ESCI</button><button id="ro-start" type="button" hidden>🏁 AVVIA ONLINE</button></div><p id="ro-status" role="status">Crea una stanza oppure entra con il codice.</p><div id="ro-friends"></div><small>2-6 persone in stanza. Solo i giocatori reali gareggiano in modalità online.</small></div>`;
document.body.append(ui);
const $=id=>document.getElementById(id);
$('ro-hide').onclick=()=>{const b=$('ro-body');b.hidden=!b.hidden;$('ro-hide').textContent=b.hidden?'+':'−'};
const state={ws:null,id:null,host:null,code:null,players:[],live:false,peers:new Map(),sent:0};
const status=t=>$('ro-status').textContent=t,send=m=>{if(state.ws?.readyState===1)state.ws.send(JSON.stringify(m))};
function removePeers(){for(const o of state.peers.values())try{sc.remove(o.g)}catch{}state.peers.clear()}
function disconnect(text){const w=state.ws;state.ws=null;if(w){w.onclose=null;w.close()}removePeers();state.id=null;state.code=null;state.live=false;window.__realOnlinePlaying=false;$('ro-start').hidden=true;$('ro-leave').hidden=true;status(text||'Disconnesso.');$('ro-friends').textContent=''}
function nameSprite(name,color){
 const cv=document.createElement('canvas');cv.width=512;cv.height=128;
 const ctx=cv.getContext('2d');ctx.fillStyle='#152536';ctx.fillRect(4,5,504,113);ctx.fillStyle=color;ctx.fillRect(14,15,484,92);
 ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 36px system-ui';ctx.strokeStyle='#172132';ctx.lineWidth=6;ctx.strokeText(name,256,64);ctx.fillText(name,256,64);
 return new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false}));
}
function addPeer(player,i){if(state.peers.has(player.id))return;
 const colors=[0x24ddfc,0xffcd32,0xf350aa,0x55df68,0xaa75ff,0xff7c44],c=colors[i%6],g=new T.Group(),material=x=>new T.MeshLambertMaterial({color:x});
 const body=new T.Mesh(new T.BoxGeometry(1.12,.46,1.65),material(c));body.position.y=.55;g.add(body);
 const seat=new T.Mesh(new T.BoxGeometry(.65,.45,.67),material(0x343f52));seat.position.set(0,.8,-.2);g.add(seat);
 const head=new T.Mesh(new T.SphereGeometry(.35,14,10),material(0xffc18a));head.position.set(0,1.21,-.26);g.add(head);
 for(const x of[-.63,.63])for(const z of[-.59,.59]){const wheel=new T.Mesh(new T.CylinderGeometry(.3,.3,.23,14),material(0x192535));wheel.rotation.z=Math.PI/2;wheel.position.set(x,.3,z);g.add(wheel)}
 const tag=nameSprite(player.name,'#'+c.toString(16).padStart(6,'0'));tag.position.y=2.35;tag.scale.set(2.8,.7,1);g.add(tag);
 g.position.y=-1000;sc.add(g);state.peers.set(player.id,{g,target:null,progress:0,name:player.name});
}
function updateMembers(msg){state.players=msg.members||msg.players||[];state.host=msg.host||state.host;
 const keep=new Set(state.players.filter(p=>p.id!==state.id).map(p=>p.id));
 for(const [id,v] of state.peers)if(!keep.has(id)){sc.remove(v.g);state.peers.delete(id)}
 state.players.forEach((p,i)=>{if(p.id!==state.id)addPeer(p,i)});
 $('ro-friends').textContent=state.players.map(p=>p.name+(p.id===state.id?' (tu)':'')).join(' • ');
 $('ro-start').hidden=state.host!==state.id||state.live;
 $('ro-start').disabled=state.players.length<2;
}
function startRace(){if(state.live)return;state.live=true;state.finished=false;window.__realOnlinePlaying=true;
 // Only real humans race: hide the five computer rivals and move them out of the way in this session.
 try{for(const a of AI){a.g.visible=false;a.g.position.y=-1000;a.p=-10;a.v=0;a.tg=null}}catch{}
 try{for(const t of rivalTags)t.sprite.visible=false}catch{}
 const play=$('play');if(play&&play.disabled){status('Il gioco sta ancora caricando.');return}
 if($('menu')&&!$('menu').hidden&&play){play.click()}
 ui.style.zIndex='7';status('🏁 GARA ONLINE! Kart reali collegati: '+state.players.length);
}
function connect(type){if(state.ws)return status('Sei gia collegato. Premi ESCI prima.');
 const name=($('ro-name').value.trim()||'Giocatore').slice(0,16),code=$('ro-code').value.trim().toUpperCase();
 if(type==='join'&&!/^[A-F0-9]{6}$/.test(code))return status('Inserisci il codice di sei lettere/numeri della stanza.');
 if(location.protocol==='file:')return status('Apri il gioco usando il link di Render, non il file locale.');
 const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws');state.ws=ws;
 status('Connessione…');ws.onopen=()=>send({type,name,code});
 ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}
 if(m.type==='error'){status(m.message);if(!state.id)disconnect(m.message)}
 if(m.type==='joined'){state.id=m.id;state.host=m.host;state.code=m.code;$('ro-code').value=m.code;$('ro-leave').hidden=false;status('Stanza: '+m.code+'. Condividi questo codice!');updateMembers({players:m.players,host:m.host})}
 if(m.type==='members')updateMembers(m);
 if(m.type==='start')startRace();
 if(m.type==='state'){const p=state.peers.get(m.id);if(p){p.target=m.pos;p.progress=m.progress||0}}
 if(m.type==='finish')status('Un giocatore ha completato la gara!');
 };
 ws.onerror=()=>status('Connessione non riuscita. Controlla il server Render.');
 ws.onclose=()=>{if(state.ws===ws)disconnect('Connessione persa.')};
}
$('ro-create').onclick=()=>connect('create');$('ro-join').onclick=()=>connect('join');$('ro-leave').onclick=()=>disconnect('Hai lasciato la stanza.');
$('ro-start').onclick=()=>{if(state.players.length>=2&&state.host===state.id)send({type:'start'})};
// Separate runner keeps all 3D peers visible in the original Three.js scene.
let last=performance.now();function tick(now){requestAnimationFrame(tick);const dt=Math.min(.1,(now-last)/1000);last=now;
 if(state.live){
  try{for(const a of AI){a.g.visible=false;a.g.position.y=-1000;a.v=0;a.tg=null}for(const t of rivalTags)t.sprite.visible=false}catch{}
  if(state.ws?.readyState===1&&now-state.sent>55){state.sent=now;
   try{const track=roadProjection(k.x,k.z);const progress=(lap-1)+(track.index/N);send({type:'state',pos:{x:k.x,z:k.z,h:k.h},progress});if(fin&&!state.finished){state.finished=true;send({type:'finish'})}}catch{}
  }
 }
 for(const p of state.peers.values())if(p.target){const a=p.target,f=Math.min(1,dt*12);
  if(p.g.position.y<-100)p.g.position.set(a.x,0,a.z);
  else{p.g.position.x+=(a.x-p.g.position.x)*f;p.g.position.z+=(a.z-p.g.position.z)*f}
  p.g.rotation.y+=Math.atan2(Math.sin(a.h-p.g.rotation.y),Math.cos(a.h-p.g.rotation.y))*f;
 }
}
requestAnimationFrame(tick);
})();
