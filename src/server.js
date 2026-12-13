const express=require('express');
const http=require('http');
const {Server}=require('socket.io');
const path=require('path');
const {createRoom,joinRoom,startGame,publicRoom,playerState,drawCard,discardCard}=require('./game');
const app=express(),server=http.createServer(app),io=new Server(server);
const rooms=new Map();
app.use(express.static(path.join(__dirname,'..','public')));
app.get('/health',(_req,res)=>res.json({ok:true,app:'Manto Online'}));
function fail(socket,message){socket.emit('app:error',message);}
function sendRoom(code){
  const room=rooms.get(code); if(!room) return;
  io.to(code).emit('room:update',publicRoom(room));
  if(room.status==='playing') for(const p of room.players){
    const target=io.sockets.sockets.get(p.id);
    if(target) target.emit('game:state',playerState(room,p.id));
  }
}
function findPlayer(room,socket){
  return room?.players.find(p=>p.id===socket.id);
}
io.on('connection',socket=>{
  socket.on('room:create',({name}={})=>{
    const n=String(name||'').trim().slice(0,18);
    if(!n)return fail(socket,'اكتب اسمك أولاً.');
    let code; do{code=Math.random().toString(36).slice(2,6).toUpperCase();}while(rooms.has(code));
    const room=createRoom(code);rooms.set(code,room);joinRoom(room,socket.id,n);
    socket.join(code);socket.emit('room:joined',{code,playerId:socket.id});sendRoom(code);
  });
  socket.on('room:join',({code,name}={})=>{
    const c=String(code||'').trim().toUpperCase(),n=String(name||'').trim().slice(0,18),room=rooms.get(c);
    if(!room)return fail(socket,'ما لقينا غرفة بهالرمز.');
    if(!n)return fail(socket,'اكتب اسمك أولاً.');
    if(room.status!=='lobby')return fail(socket,'اللعبة بلّشت بالفعل.');
    if(room.players.length>=4)return fail(socket,'الغرفة مكتملة، فيها 4 لاعبين.');
    joinRoom(room,socket.id,n);socket.join(c);
    socket.emit('room:joined',{code:c,playerId:socket.id});sendRoom(c);
  });
  socket.on('game:start',({code}={})=>{
    const room=rooms.get(String(code||'').toUpperCase());
    if(!room)return fail(socket,'الغرفة غير موجودة.');
    if(room.players[0]?.id!==socket.id)return fail(socket,'بس منشئ الغرفة بيقدر يبدأ اللعبة.');
    if(room.players.length!==4)return fail(socket,'لازم يكتملوا 4 لاعبين.');
    if(room.status!=='lobby')return fail(socket,'اللعبة بدأت بالفعل.');
    startGame(room);sendRoom(room.code);
  });
  socket.on('game:draw',({code}={})=>{
    const room=rooms.get(String(code||'').toUpperCase()),p=findPlayer(room,socket);
    if(!room||!p)return fail(socket,'ما قدرت أتحقق من جلستك.');
    try{drawCard(room,p);sendRoom(room.code);}catch(e){fail(socket,e.message);}
  });
  socket.on('game:discard',({code,cardId}={})=>{
    const room=rooms.get(String(code||'').toUpperCase()),p=findPlayer(room,socket);
    if(!room||!p)return fail(socket,'ما قدرت أتحقق من جلستك.');
    try{discardCard(room,p,String(cardId||''));sendRoom(room.code);}catch(e){fail(socket,e.message);}
  });
  socket.on('disconnect',()=>{
    for(const [code,room] of rooms){
      const p=room.players.find(x=>x.id===socket.id);
      if(p){p.connected=false;sendRoom(code);}
    }
  });
});
const port=process.env.PORT||3000;
server.listen(port,()=>console.log(`Manto Online running on port ${port}`));
