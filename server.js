// Moustache Kart GP: experimental room server.
// npm install; npm start; then open http://localhost:3000
'use strict';
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {WebSocketServer,WebSocket}=require('ws');
const PORT=Number(process.env.PORT)||3000;
const FILE=path.join(__dirname,'Moustache_Kart_GP_online.html');
const rooms=new Map();
const server=http.createServer((req,res)=>{
 if(req.url!=='/'&&req.url!=='/Moustache_Kart_GP_online.html'){res.writeHead(404);return res.end('Non trovato')}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
 fs.createReadStream(FILE).pipe(res);
});
const wss=new WebSocketServer({server,path:'/ws',maxPayload:2048});
const send=(ws,data)=>{if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(data))};
const members=room=>[...room.players].map(p=>({id:p.id,name:p.name}));
const broadcast=(room,data,except=null)=>{for(const p of room.players)if(p.ws!==except)send(p.ws,data)};
const validCode=c=>typeof c==='string'&&/^[A-Z0-9]{6}$/.test(c);
function leave(ws){const p=ws.player;if(!p)return;ws.player=null;const room=rooms.get(p.code);if(!room)return;
 room.players.delete(p);if(!room.players.size){rooms.delete(p.code);return}
 if(room.host===p.id)room.host=room.players.values().next().value.id;
 for(const member of room.players)member.host=member.id===room.host;
 broadcast(room,{type:'members',members:members(room)});
 // The new host reconnects to become host for this prototype: notify all via role.
 for(const member of room.players)send(member.ws,{type:'role',host:member.host});
}
wss.on('connection',ws=>{
 let lastUpdate=0;
 ws.on('message',raw=>{let m;try{m=JSON.parse(raw.toString())}catch{return}
  if(!m||typeof m.type!=='string')return;
  if(m.type==='create'||m.type==='join'){
   if(ws.player)return send(ws,{type:'error',message:'Sei già in una stanza.'});
   const name=String(m.name||'Giocatore').replace(/[<>]/g,'').trim().slice(0,16)||'Giocatore';
   let code,room;
   if(m.type==='create'){
    do{code=crypto.randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(code));
    room={players:new Set(),host:null};rooms.set(code,room);
   }else{code=String(m.code||'').toUpperCase();if(!validCode(code)||!rooms.has(code))return send(ws,{type:'error',message:'Stanza non trovata.'});room=rooms.get(code)}
   if(room.players.size>=6)return send(ws,{type:'error',message:'Stanza piena (massimo 6).'});
   const id=crypto.randomUUID(),p={id,name,code,ws,host:!room.host};ws.player=p;
   if(!room.host)room.host=id;room.players.add(p);
   send(ws,{type:'joined',id,code,host:p.host,members:members(room)});
   broadcast(room,{type:'members',members:members(room)});
   return;
  }
  const p=ws.player;if(!p)return;const room=rooms.get(p.code);if(!room)return;
  if(m.type==='start'){
   if(room.host!==p.id||room.players.size<2)return;
   broadcast(room,{type:'start'});return;
  }
  if(m.type==='state'&&m.pos&&typeof m.pos==='object'){
   if(Date.now()-lastUpdate<40)return;lastUpdate=Date.now();
   const v=m.pos,coords={};
   for(const key of ['x','z','h','v']){if(typeof v[key]!=='number'||!Number.isFinite(v[key]))return;coords[key]=Math.max(-300,Math.min(300,v[key]))}
   broadcast(room,{type:'state',id:p.id,pos:coords},ws);
  }
 });
 ws.on('close',()=>leave(ws));ws.on('error',()=>leave(ws));
});
server.listen(PORT,()=>console.log(`Moustache Kart GP online: http://localhost:${PORT}`));
