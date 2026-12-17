'use strict';
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {WebSocketServer,WebSocket}=require('ws');
const port=Number(process.env.PORT)||3000;
const rooms=new Map();
const root=__dirname;
const server=http.createServer((req,res)=>{
 let pathname;try{pathname=new URL(req.url,'http://localhost').pathname}catch{res.writeHead(400).end();return}
 if(pathname==='/'||pathname==='/index.html'){
  fs.readFile(path.join(root,'index.html'),'utf8',(err,html)=>{
   if(err){res.writeHead(404).end('Carica index.html nella stessa cartella di server.js');return}
   html=html.replace('function collide(dt){','function collide(dt){if(window.__realOnlinePlaying)return;');
   if(!html.includes('src="/online-client.js"'))html=html.replace(/<\/body>/i,'<script src="/online-client.js"></script></body>');
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(html);
  });return;
 }
 if(pathname==='/online-client.js'){
  res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-store'});
  fs.createReadStream(path.join(root,'online-client.js')).on('error',()=>res.end('// client missing')).pipe(res);return;
 }
 if(pathname==='/health'){res.writeHead(200).end('ok');return}
 res.writeHead(404).end('Not found');
});
const wss=new WebSocketServer({server,path:'/ws',maxPayload:2048});
const send=(ws,data)=>{if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(data))};
function broadcast(room,data,except){for(const p of room.players.values())if(p.ws!==except)send(p.ws,data)}
function members(room){return [...room.players.values()].map(p=>({id:p.id,name:p.name,progress:p.progress||0,ready:p.ready}))}
function update(room){broadcast(room,{type:'members',members:members(room),host:room.host,started:room.started})}
function leave(ws){const p=ws.player;if(!p)return;ws.player=null;const room=rooms.get(p.code);if(!room)return;room.players.delete(p.id);if(room.players.size===0){rooms.delete(p.code);return}if(room.host===p.id)room.host=room.players.keys().next().value;update(room)}
wss.on('connection',ws=>{
 let last=0;
 ws.on('message',raw=>{
  let m;try{m=JSON.parse(raw.toString())}catch{return}
  if(!m||typeof m.type!=='string')return;
  if(m.type==='create'||m.type==='join'){
   if(ws.player)return send(ws,{type:'error',message:'Sei gia in una stanza.'});
   const name=String(m.name||'Giocatore').replace(/[<>\x00-\x1f]/g,'').trim().slice(0,16)||'Giocatore';
   let code,room;
   if(m.type==='create'){
    do{code=crypto.randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(code));
    room={players:new Map(),host:null,started:false};rooms.set(code,room);
   }else{
    code=String(m.code||'').toUpperCase();room=rooms.get(code);
    if(!/^[A-F0-9]{6}$/.test(code)||!room)return send(ws,{type:'error',message:'Codice stanza non valido.'});
    if(room.started)return send(ws,{type:'error',message:'Gara gia iniziata.'});
    if(room.players.size>=6)return send(ws,{type:'error',message:'Stanza piena (6 giocatori).'});
   }
   const id=crypto.randomUUID(),p={id,code,name,ws,ready:true,progress:0};ws.player=p;room.players.set(id,p);
   if(!room.host)room.host=id;
   send(ws,{type:'joined',id,code,host:room.host,players:members(room)});update(room);return;
  }
  const p=ws.player;if(!p)return;const room=rooms.get(p.code);if(!room)return;
  if(m.type==='start'){
   if(p.id!==room.host||room.players.size<2||room.started)return;
   room.started=true;broadcast(room,{type:'start',at:Date.now()});update(room);return;
  }
  if(m.type==='state'&&room.started){
   if(Date.now()-last<45)return;last=Date.now();
   const q=m.pos;if(!q||typeof q!=='object')return;
   for(const key of ['x','z','h'])if(typeof q[key]!=='number'||!Number.isFinite(q[key]))return;
   if(Math.abs(q.x)>250||Math.abs(q.z)>250||Math.abs(q.h)>10000)return;
   let progress=Number(m.progress);if(!Number.isFinite(progress))progress=0;
   p.progress=Math.max(0,Math.min(3,progress));
   broadcast(room,{type:'state',id:p.id,pos:{x:q.x,z:q.z,h:q.h},progress:p.progress},ws);return;
  }
  if(m.type==='finish'&&room.started){p.progress=3;broadcast(room,{type:'finish',id:p.id});update(room)}
 });
 ws.on('close',()=>leave(ws));ws.on('error',()=>leave(ws));
});
setInterval(()=>{for(const w of wss.clients){if(w.isAlive===false){w.terminate();continue}w.isAlive=false;w.ping()}},30000);
wss.on('connection',w=>{w.isAlive=true;w.on('pong',()=>w.isAlive=true)});
server.listen(port,'0.0.0.0',()=>console.log(`Moustache Kart Online attivo su porta ${port}`));
