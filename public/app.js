const socket=io(),$=id=>document.getElementById(id);
let currentCode='',playerId='',myState=null;
$('year').textContent=new Date().getFullYear();
function showError(m){$('error').textContent=m||'';}
function gameError(m){$('gameError').textContent=m||'';}
function enterRoom(payload){
  currentCode=payload.code;playerId=payload.playerId;
  $('lobby').classList.add('hidden');$('roomPanel').classList.remove('hidden');
  $('roomCodeDisplay').textContent=currentCode;
}
$('createBtn').onclick=()=>{showError('');socket.emit('room:create',{name:$('playerName').value});};
$('joinBtn').onclick=()=>{showError('');socket.emit('room:join',{name:$('playerName').value,code:$('roomCode').value});};
$('copyBtn').onclick=async()=>{try{await navigator.clipboard.writeText(currentCode);$('copyBtn').textContent='تم النسخ ✓';}catch{$('copyBtn').textContent=currentCode;}};
$('startBtn').onclick=()=>socket.emit('game:start',{code:currentCode});
$('drawBtn').onclick=()=>{gameError('');socket.emit('game:draw',{code:currentCode});};
socket.on('room:joined',enterRoom);
socket.on('app:error',m=>{showError(m);gameError(m);});
socket.on('room:update',room=>{
  $('roomCodeDisplay').textContent=room.code;
  $('playerCount').textContent=`${room.players.length}/4`;
  $('players').innerHTML=room.players.map(p=>`<div class="player"><span class="seat">${p.seat+1}</span><strong>${escapeHtml(p.name)}</strong><span class="team">الفريق ${p.team+1}</span><small>${p.connected?'متصل':'انقطع الاتصال'}</small></div>`).join('');
  $('startBtn').disabled=room.players.length!==4||room.status!=='lobby';
  $('waiting').textContent=room.players.length===4?'اكتمل العدد! منشئ الغرفة بيقدر يبدأ.':`ناطرين ${4-room.players.length} لاعب/لاعبين…`;
});
socket.on('game:state',state=>{
  myState=state;
  $('roomPanel').classList.add('hidden');$('lobby').classList.add('hidden');$('gamePanel').classList.remove('hidden');
  renderGame();
});
function renderGame(){
  const s=myState;if(!s)return;
  const mine=s.turnIndex===s.seat;
  $('turnMessage').textContent=mine?(s.hasDrawn?'دورك: اختر ورقة من إيدك لترميها.':'دورك: اسحب ورقة من الكوم.'):`الدور على ${s.players[s.turnIndex]?.name||'لاعب آخر'}.`;
  $('gameInfo').textContent=`أنت اللاعب ${s.seat+1} · الفريق ${s.players[s.seat].team+1} · أوراقك: ${s.hand.length}`;
  $('drawCount').textContent=s.cardsRemaining;
  $('discardCount').textContent=`${s.discardCount} ورقة`;
  $('discardTop').textContent=s.topDiscard?cardName(s.topDiscard):'فارغ';
  $('gamePlayers').innerHTML=s.players.map((p,i)=>`<div class="player ${i===s.turnIndex?'activeTurn':''}"><span class="seat">${i+1}</span><strong>${escapeHtml(p.name)}</strong><span class="team">الفريق ${p.team+1}</span><small>${s.handCounts[i]} ورقة ${i===s.turnIndex?'· دوره':''}</small></div>`).join('');
  $('drawBtn').disabled=!mine||s.hasDrawn||s.cardsRemaining===0;
  $('drawBtn').textContent=s.hasDrawn?'تم السحب':'اسحب من الكوم';
  $('handHint').textContent=!mine?'انتظر دورك.':s.hasDrawn?'اضغط على الورقة التي تريد رميها.':'اسحب أولاً من الكوم.';
  $('hand').innerHTML=s.hand.map(c=>`<button class="playingCard ${c.rank==='2'?'wildCard':''}" data-card="${escapeHtml(c.id)}" ${!mine||!s.hasDrawn?'disabled':''}><b>${escapeHtml(c.rank)}</b><span>${suitSymbol(c.suit)}</span></button>`).join('');
  $('hand').querySelectorAll('[data-card]').forEach(btn=>btn.onclick=()=>{
    gameError('');socket.emit('game:discard',{code:currentCode,cardId:btn.dataset.card});
  });
}
function suitSymbol(s){return {hearts:'♥',diamonds:'♦',clubs:'♣',spades:'♠'}[s]||'?';}
function cardName(c){return `${c.rank} ${suitSymbol(c.suit)}`;}
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
