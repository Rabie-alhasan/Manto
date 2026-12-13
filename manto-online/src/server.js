const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { createRoom, joinRoom, startGame, publicRoom } = require('./game');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const rooms = new Map();
app.use(express.static(path.join(__dirname, '..', 'public')));
app.get('/health', (_req, res) => res.json({ ok: true, app: 'Manto Online' }));

function sendRoom(code) {
  const room = rooms.get(code);
  if (room) io.to(code).emit('room:update', publicRoom(room));
}
function fail(socket, message) { socket.emit('app:error', message); }

io.on('connection', socket => {
  socket.on('room:create', ({ name } = {}) => {
    const playerName = String(name || '').trim().slice(0, 18);
    if (!playerName) return fail(socket, 'اكتب اسمك أولاً.');
    let code;
    do { code = Math.random().toString(36).slice(2, 6).toUpperCase(); } while (rooms.has(code));
    const room = createRoom(code);
    rooms.set(code, room);
    const result = joinRoom(room, socket.id, playerName);
    socket.join(code);
    socket.emit('room:joined', { code, playerId: socket.id });
    sendRoom(code);
  });

  socket.on('room:join', ({ code, name } = {}) => {
    const roomCode = String(code || '').trim().toUpperCase();
    const playerName = String(name || '').trim().slice(0, 18);
    const room = rooms.get(roomCode);
    if (!room) return fail(socket, 'ما لقينا غرفة بهالرمز.');
    if (!playerName) return fail(socket, 'اكتب اسمك أولاً.');
    if (room.players.length >= 4) return fail(socket, 'الغرفة مكتملة، فيها 4 لاعبين.');
    if (room.status !== 'lobby') return fail(socket, 'اللعبة بلّشت بالفعل.');
    joinRoom(room, socket.id, playerName);
    socket.join(roomCode);
    socket.emit('room:joined', { code: roomCode, playerId: socket.id });
    sendRoom(roomCode);
  });

  socket.on('game:start', ({ code } = {}) => {
    const room = rooms.get(String(code || '').toUpperCase());
    if (!room) return fail(socket, 'الغرفة غير موجودة.');
    if (room.players[0]?.id !== socket.id) return fail(socket, 'بس منشئ الغرفة بيقدر يبدأ اللعبة حالياً.');
    if (room.players.length !== 4) return fail(socket, 'لازم يكتملوا 4 لاعبين قبل البداية.');
    if (room.status !== 'lobby') return fail(socket, 'اللعبة بدأت بالفعل.');
    startGame(room);
    io.to(room.code).emit('game:started', publicRoom(room));
    sendRoom(room.code);
  });

  socket.on('disconnect', () => {
    for (const [code, room] of rooms) {
      const player = room.players.find(p => p.id === socket.id);
      if (!player) continue;
      player.connected = false;
      sendRoom(code);
      // Keep the seat reserved so a reconnect feature can be added safely.
    }
  });
});

const port = process.env.PORT || 3000;
server.listen(port, () => console.log(`Manto Online running on port ${port}`));
