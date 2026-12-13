const socket = io();
const $ = id => document.getElementById(id);
let currentCode = '', playerId = '';
$('year').textContent = new Date().getFullYear();
function showError(message) { $('error').textContent = message || ''; }
function enterRoom(payload) { currentCode = payload.code; playerId = payload.playerId; $('lobby').classList.add('hidden'); $('roomPanel').classList.remove('hidden'); $('roomCodeDisplay').textContent = currentCode; }
$('createBtn').onclick = () => { showError(''); socket.emit('room:create', { name: $('playerName').value }); };
$('joinBtn').onclick = () => { showError(''); socket.emit('room:join', { name: $('playerName').value, code: $('roomCode').value }); };
$('copyBtn').onclick = async () => { try { await navigator.clipboard.writeText(currentCode); $('copyBtn').textContent = 'تم النسخ ✓'; } catch { $('copyBtn').textContent = currentCode; } };
$('startBtn').onclick = () => socket.emit('game:start', { code: currentCode });
socket.on('room:joined', enterRoom);
socket.on('app:error', showError);
socket.on('room:update', room => {
  $('roomCodeDisplay').textContent = room.code;
  $('playerCount').textContent = `${room.players.length}/4`;
  $('players').innerHTML = room.players.map(p => `<div class="player"><span class="seat">${p.seat+1}</span><strong>${escapeHtml(p.name)}</strong><span class="team">الفريق ${p.team+1}</span><small>${p.connected ? 'متصل' : 'انقطع الاتصال'}</small></div>`).join('');
  $('startBtn').disabled = room.players.length !== 4 || room.status !== 'lobby';
  $('waiting').textContent = room.players.length === 4 ? 'اكتمل العدد! منشئ الغرفة بيقدر يبدأ.' : `ناطرين ${4-room.players.length} لاعب/لاعبين…`;
});
socket.on('game:started', room => {
  $('roomPanel').classList.add('hidden'); $('gamePanel').classList.remove('hidden');
  $('gameInfo').textContent = `الكوم: ${room.cardsRemaining} ورقة · تم توزيع 11 ورقة لكل لاعب وتجهيز مورين.`;
});
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
