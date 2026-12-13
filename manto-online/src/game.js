function createDeck() {
  const suits = ['hearts', 'diamonds', 'clubs', 'spades'];
  const ranks = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const deck = [];
  for (let pack = 0; pack < 2; pack++) {
    for (const suit of suits) for (const rank of ranks) {
      deck.push({ id: `${pack}-${suit}-${rank}`, suit, rank, isWild: false });
    }
  }
  return deck;
}
function shuffle(deck) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
function createRoom(code) {
  return { code, status: 'lobby', players: [], teams: [[0,2],[1,3]], dealerIndex: 0, hands: [], drawPile: [], morPiles: [], discardPile: [], turnIndex: 0 };
}
function joinRoom(room, id, name) {
  const index = room.players.length;
  room.players.push({ id, name, seat: index, team: index % 2, connected: true });
}
function startGame(room) {
  const deck = shuffle(createDeck());
  room.hands = [[],[],[],[]];
  for (let round = 0; round < 11; round++) {
    for (let p = 0; p < 4; p++) room.hands[p].push(deck.pop());
  }
  room.morPiles = [deck.splice(0, 11), deck.splice(0, 11)];
  room.drawPile = deck; // 38 cards remain
  room.discardPile = [];
  room.turnIndex = (room.dealerIndex + 1) % 4; // first player to the dealer's right
  room.status = 'playing';
}
function publicRoom(room) {
  return {
    code: room.code, status: room.status,
    players: room.players.map(p => ({ name: p.name, seat: p.seat, team: p.team, connected: p.connected })),
    cardsRemaining: room.drawPile.length,
    handCounts: room.hands.map(h => h.length),
    turnIndex: room.turnIndex
  };
}
module.exports = { createRoom, joinRoom, startGame, publicRoom };
