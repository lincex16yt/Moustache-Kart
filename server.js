'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const {WebSocketServer,WebSocket}=require('ws');
const rooms=new Map(),PORT=Number(process.env.PORT)||3000,root=__dirname;
const server=http.createServer((req,res)=>{
 let url;try{url=new URL(req.url,'http://localhost')}catch{res.writeHead(400).end();return}
 if(url.pathname==='/health'){res.writeHead(200).end('ok');return}
 if(url.pathname!=='/'&&url.pathname!='/Moustache_Kart_GP_online.html'){res.writeHead(404).end('Not found');return}
 fs.readFile(path.join(root,'Moustache_Kart_GP_online.html'),'utf8',(err,text)=>{
  if(err){res.writeHead(404).end('Manca Moustache_Kart_GP_online.html accanto a server.js');return}
  try{const result=text;res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(result)}
  catch(e){console.error(e);res.writeHead(500).end('Versione index.html non compatibile: '+e.message)}
 });
});
const wss=new WebSocketServer({server,path:'/ws',maxPayload:2048});
function send(ws,m){if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(m))}
function emit(room,m,except){for(const p of room.players.values())if(p.ws!==except)send(p.ws,m)}
function memberList(r){return [...r.players.values()].map(p=>({id:p.id,name:p.name,progress:p.progress}))}
function members(r){emit(r,{type:'members',members:memberList(r),host:r.host})}
function endRace(r){if(!r.live)return;r.live=false;clearTimeout(r.timer);const d=new Set(r.finishes.map(f=>f.id)),rest=[...r.players.values()].filter(q=>!d.has(q.id)).sort((a,b)=>b.progress-a.progress).map(q=>({id:q.id,name:q.name,time:null}));emit(r,{type:'results',order:[...r.finishes,...rest]})}
function disconnect(ws){const p=ws.player;if(!p)return;ws.player=null;const r=rooms.get(p.code);if(!r)return;r.players.delete(p.id);if(r.live&&r.players.size&&(r.players.size<2||r.finishes.length>=r.players.size))endRace(r);if(!r.players.size){rooms.delete(p.code);return}if(r.host===p.id)r.host=r.players.keys().next().value;members(r)}
wss.on('connection',ws=>{
 let last=0;
 ws.on('message',raw=>{
  let m;try{m=JSON.parse(raw.toString())}catch{return}
  if(!m||typeof m.type!=='string')return;
  if(m.type==='create'||m.type==='join'){
   if(ws.player)return send(ws,{type:'error',message:'Già collegato'});
   const name=String(m.name||'Giocatore').replace(/[<>\x00-\x1f]/g,'').trim().slice(0,16)||'Giocatore';
   let code,r;
   if(m.type==='create'){
    do{code=crypto.randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(code));
    r={host:null,live:false,players:new Map(),cooldown:new Map(),finishes:[],timer:null};rooms.set(code,r);
   }else{
    code=String(m.code||'').toUpperCase();r=rooms.get(code);
    if(!/^[A-F0-9]{6}$/.test(code)||!r)return send(ws,{type:'error',message:'Stanza inesistente'});
    if(r.live)return send(ws,{type:'error',message:'Gara già iniziata'});
    if(r.players.size>=6)return send(ws,{type:'error',message:'Stanza piena'});
   }
   const id=crypto.randomUUID();const p={id,code,ws,name,progress:0,pos:null};ws.player=p;r.players.set(id,p);if(!r.host)r.host=id;
   send(ws,{type:'joined',id,code,host:r.host,players:memberList(r)});members(r);return;
  }
  const p=ws.player;if(!p)return;const r=rooms.get(p.code);if(!r)return;
  if(m.type==='start'){if(r.host!==p.id||r.live||r.players.size<2)return;r.live=true;r.finishes=[];clearTimeout(r.timer);const slots={};[...r.players.keys()].forEach((id,i)=>slots[id]=i);for(const q of r.players.values()){q.progress=0;q.pos=null}emit(r,{type:'start',slots});return}
  if(m.type==='ping'){send(ws,{type:'pong',t:m.t});return}
  if(m.type==='rematch'){if(r.host!==p.id||r.live)return;r.finishes=[];for(const q of r.players.values()){q.progress=0;q.pos=null}emit(r,{type:'rematch'});members(r);return}
  if(m.type==='state'&&r.live){
   const now=Date.now();if(now-last<30)return;last=now;
   const q=m.pos;if(!q||['x','z','h','v'].some(k=>typeof q[k]!=='number'||!Number.isFinite(q[k])))return;
   if(Math.abs(q.x)>250||Math.abs(q.z)>250||Math.abs(q.h)>10000||Math.abs(q.v)>100)return;
   p.pos={x:q.x,z:q.z,h:q.h,v:q.v};p.progress=Number.isFinite(m.progress)?Math.max(0,Math.min(3,m.progress)):0;
   emit(r,{type:'state',id:p.id,pos:p.pos,progress:p.progress},ws);
   for(const other of r.players.values()){
    if(other===p||!other.pos)continue;
    const dx=p.pos.x-other.pos.x,dz=p.pos.z-other.pos.z,d=Math.hypot(dx,dz);
    if(d<1.3 && d>.01){
     const pair=[p.id,other.id].sort().join(':'),lastHit=r.cooldown.get(pair)||0;
     if(now-lastHit<900)continue;r.cooldown.set(pair,now);
     send(p.ws,{type:'impact',id:p.id,dx:dx/d,dz:dz/d});
     send(other.ws,{type:'impact',id:other.id,dx:-dx/d,dz:-dz/d});
    }
   }
   return;
  }
  if(m.type==='finish'&&r.live){if(r.finishes.some(f=>f.id===p.id))return;p.progress=3;r.finishes.push({id:p.id,name:p.name,time:Number.isFinite(m.time)?Math.max(0,Math.min(3600,m.time)):null});emit(r,{type:'finish',id:p.id,name:p.name,place:r.finishes.length});members(r);if(r.finishes.length>=r.players.size)setTimeout(()=>endRace(r),1500);else if(r.finishes.length===1)r.timer=setTimeout(()=>endRace(r),25000)}
 });
 ws.on('close',()=>disconnect(ws));ws.on('error',()=>disconnect(ws));
 ws.isAlive=true;ws.on('pong',()=>{ws.isAlive=true});
});
setInterval(()=>{for(const ws of wss.clients){if(!ws.isAlive){ws.terminate();continue}ws.isAlive=false;ws.ping()}},30000);
server.listen(PORT,'0.0.0.0',()=>console.log('Moustache Kart GP online, porta '+PORT));
