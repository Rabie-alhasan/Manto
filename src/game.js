function createDeck() {
  const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
  const ranks = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const deck = [];
  for (let pack = 0; pack < 2; pack++)
    for (const suit of suits) for (const rank of ranks)
      deck.push({ id: `${pack}-${suit}-${rank}`, suit, rank });
  return deck;
}
function shuffle(deck) {
  for (let i=deck.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  return deck;
}
function createRoom(code) {
  return {code,status:'lobby',players:[],dealerIndex:0,hands:[[],[],[],[]],
    drawPile:[],morPiles:[],discardPile:[],turnIndex:0,hasDrawn:false,
    lastAction:'',round:1};
}
function joinRoom(room,id,name) {
  const seat=room.players.length;
  room.players.push({id,name,seat,team:seat%2,connected:true});
}
function startGame(room) {
  const deck=shuffle(createDeck());
  room.hands=[[],[],[],[]];
  for(let n=0;n<11;n++) for(let p=0;p<4;p++) room.hands[p].push(deck.pop());
  room.morPiles=[deck.splice(0,11),deck.splice(0,11)];
  room.drawPile=deck;
  room.discardPile=[];
  room.turnIndex=(room.dealerIndex+1)%4;
  room.hasDrawn=false;
  room.lastAction='تم توزيع الأوراق. يبدأ اللاعب على يمين الموزّع.';
  room.status='playing';
}
function publicRoom(room) {
  return {code:room.code,status:room.status,
    players:room.players.map(p=>({name:p.name,seat:p.seat,team:p.team,connected:p.connected})),
    cardsRemaining:room.drawPile.length,discardCount:room.discardPile.length,
    handCounts:room.hands.map(h=>h.length),turnIndex:room.turnIndex,
    hasDrawn:room.hasDrawn,lastAction:room.lastAction};
}
function playerState(room, playerId) {
  const player=room.players.find(p=>p.id===playerId);
  if(!player) return null;
  return {...publicRoom(room),playerId,seat:player.seat,hand:room.hands[player.seat],
    topDiscard:room.discardPile.at(-1)||null,
    morCount:room.morPiles[player.team]?.length||0};
}
function drawCard(room, player) {
  if(room.status!=='playing') throw Error('اللعبة مو بحالة لعب.');
  if(room.players[room.turnIndex]?.id!==player.id) throw Error('مو دورك هلأ.');
  if(room.hasDrawn) throw Error('سحبت ورقة بالفعل. لازم ترمي ورقة من إيدك.');
  const card=room.drawPile.pop();
  if(!card) throw Error('الكوم خلص.');
  room.hands[player.seat].push(card);
  room.hasDrawn=true;
  room.lastAction=`${player.name} سحب ورقة من الكوم.`;
}
function discardCard(room, player, cardId) {
  if(room.status!=='playing') throw Error('اللعبة مو بحالة لعب.');
  if(room.players[room.turnIndex]?.id!==player.id) throw Error('مو دورك هلأ.');
  if(!room.hasDrawn) throw Error('لازم تسحب ورقة أولاً.');
  const hand=room.hands[player.seat];
  const index=hand.findIndex(c=>c.id===cardId);
  if(index<0) throw Error('الورقة المحددة مو موجودة بإيدك.');
  const [card]=hand.splice(index,1);
  room.discardPile.push(card);
  room.hasDrawn=false;
  room.turnIndex=(room.turnIndex+1)%4;
  room.lastAction=`${player.name} رمى ورقة. الدور انتقل إلى ${room.players[room.turnIndex].name}.`;
}
module.exports={createRoom,joinRoom,startGame,publicRoom,playerState,drawCard,discardCard};
