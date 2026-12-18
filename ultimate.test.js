const test = require('node:test');
const assert = require('node:assert/strict');
const Ultimate = require('./ultimate.js');

test('first move allows any micro-board and forces target micro-board for next player', () => {
  let state = Ultimate.createGameState();
  assert.equal(state.activeBoard, null);

  // X plays board 4, cell 7 -> next move must be in board 7
  const r1 = Ultimate.makeMove(state, 4, 7);
  assert.equal(r1.ok, true);
  state = r1.state;
  assert.equal(state.activeBoard, 7);
  assert.equal(state.currentPlayer, 'O');
  assert.deepEqual(state.lastMove, { boardIndex: 4, cellIndex: 7, player: 'X' });

  // O tries wrong board (e.g. board 0) -> rejected
  const wrong = Ultimate.makeMove(state, 0, 1);
  assert.equal(wrong.ok, false);
  assert.equal(wrong.reason, 'wrong_board');

  // O plays board 7, cell 2 -> next move must be in board 2
  const r2 = Ultimate.makeMove(state, 7, 2);
  assert.equal(r2.ok, true);
  assert.equal(r2.state.activeBoard, 2);
});

test('winning a micro-board locks it and redirects to free choice when targeted', () => {
  let state = Ultimate.createGameState();
  const exactMoves = [
    [0, 0], // 1 X -> 0
    [0, 3], // 2 O -> 3
    [3, 0], // 3 X -> 0
    [0, 4], // 4 O -> 4
    [4, 1], // 5 X -> 1
    [1, 0], // 6 O -> 0
    [0, 1], // 7 X -> 1
    [1, 2], // 8 O -> 2
    [2, 5], // 9 X -> 5 (leaves (2, 0) open)
    [5, 0], // 10 O -> 0
    [0, 2]  // 11 X wins board 0 ([0,1,2]) and sends O to board 2
  ];

  for (const [b, c] of exactMoves) {
    const res = Ultimate.makeMove(state, b, c);
    assert.equal(res.ok, true, `Move (${b}, ${c}) failed: ${res.reason}`);
    state = res.state;
  }

  assert.equal(state.microWinners[0], 'X');
  assert.deepEqual(state.microWinningLines[0], [0, 1, 2]);
  assert.equal(state.activeBoard, 2);

  // Now O plays in board 2, cell 0 -> tries to send X to won board 0 -> FREE CHOICE!
  const toWon = Ultimate.makeMove(state, 2, 0);
  assert.equal(toWon.ok, true);
  state = toWon.state;
  assert.equal(state.activeBoard, null);

  // During free choice, X CANNOT play inside locked board 0
  const lockedAttempt = Ultimate.makeMove(state, 0, 5);
  assert.equal(lockedAttempt.ok, false);
  assert.equal(lockedAttempt.reason, 'board_locked');

  // X CAN play in another open board, e.g. board 4, cell 4
  const validFree = Ultimate.makeMove(state, 4, 4);
  assert.equal(validFree.ok, true);
});

test('winning a micro-board by playing its own index grants free choice immediately', () => {
  let state = Ultimate.createGameState();
  // Suppose board 0 is won by playing (0, 0) as the winning move:
  // X plays (0, 1), O(1, 0), X(0, 2), O(2, 0), X(0, 0) -> X wins board 0 and cellIndex=0 points to board 0!
  const moves = [
    [0, 1], // X -> 1
    [1, 0], // O -> 0
    [0, 2], // X -> 2
    [2, 0], // O -> 0
    [0, 0]  // X wins board 0 on [0,1,2] and cellIndex is 0 -> board 0 is now won!
  ];
  for (const [b, c] of moves) {
    state = Ultimate.makeMove(state, b, c).state;
  }
  assert.equal(state.microWinners[0], 'X');
  assert.equal(state.activeBoard, null);
});

test('micro-board draw locks board with D and triggers free choice when targeted', () => {
  // Craft a micro-board 4 draw state via evaluateMicroBoard and direct state setup for clean verification
  const drawCells = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', null];
  let state = Ultimate.createGameState();
  state.boards[4] = drawCells;
  state.activeBoard = 4;
  state.currentPlayer = 'X';

  // X plays cell 8 -> fills board 4 with no 3-in-a-row -> microWinners[4] = 'D'
  // Because cellIndex = 8 and board 8 is open, activeBoard becomes 8;
  // then O plays (8, 4) -> points to drawn board 4 -> activeBoard becomes null!
  const res1 = Ultimate.makeMove(state, 4, 8);
  assert.equal(res1.ok, true);
  state = res1.state;
  assert.equal(state.microWinners[4], 'D');
  assert.equal(state.activeBoard, 8);

  const res2 = Ultimate.makeMove(state, 8, 4);
  assert.equal(res2.ok, true);
  state = res2.state;
  assert.equal(state.activeBoard, null);

  // Locked drawn board rejects moves
  const locked = Ultimate.makeMove(state, 4, 0);
  assert.equal(locked.ok, false);
  assert.equal(locked.reason, 'board_locked');
});

test('macro-board win triggers winner, scores, and blocks further moves', () => {
  let state = Ultimate.createGameState({ mode: 'bo3' });
  // Pre-win boards 0 and 1 for X, leave board 2 one move away from X win
  state.microWinners = ['X', 'X', null, 'O', 'O', null, null, null, null];
  state.boards[2] = ['X', 'X', null, 'O', 'O', null, null, null, null];
  state.activeBoard = 2;
  state.currentPlayer = 'X';

  const winRes = Ultimate.makeMove(state, 2, 2);
  assert.equal(winRes.ok, true);
  state = winRes.state;

  assert.equal(state.winner, 'X');
  assert.deepEqual(state.winningLine, [0, 1, 2]);
  assert.equal(state.scores.X, 1);
  assert.equal(state.activeBoard, null);

  const afterWin = Ultimate.makeMove(state, 5, 0);
  assert.equal(afterWin.ok, false);
  assert.equal(afterWin.reason, 'round_over');
});

test('macro-board draw triggers when all 9 micro-boards decided or no macro win is theoretically possible', () => {
  // Case 1: All 9 decided with no 3-in-a-row
  const fullDrawMacro = Ultimate.evaluateMacroBoard([
    'X', 'O', 'X',
    'X', 'O', 'O',
    'O', 'X', 'X'
  ]);
  assert.equal(fullDrawMacro.winner, null);
  assert.equal(fullDrawMacro.isDraw, true);

  // Case 2: Remaining micro-boards open, but every macro line is blocked by 'D' or mixed 'X'/'O'
  // Board layout:
  // X  O  .
  // O  D  X
  // .  X  O
  // Lines:
  // rows: [X,O,.], [O,D,X], [.,X,O] -> all blocked
  // cols: [X,O,.], [O,D,X], [.,X,O] -> all blocked
  // diags: [X,D,O], [.,D,.] -> both contain D -> blocked!
  let state = Ultimate.createGameState();
  state.microWinners = ['X', 'O', null, 'O', null, 'X', null, 'X', 'O'];
  state.boards[4] = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', null];
  state.activeBoard = 4;
  state.currentPlayer = 'X';

  // Making board 4 a draw ('D') blocks both diagonals -> no macro win possible for either player
  const res = Ultimate.makeMove(state, 4, 8);
  assert.equal(res.ok, true);
  assert.equal(res.state.microWinners[4], 'D');
  assert.equal(res.state.winner, null);
  assert.equal(res.state.isDraw, true);
  assert.equal(res.state.scores.draws, 1);
});

test('undoMove reverts move, micro-board winner, activeBoard, and lastMove cleanly', () => {
  let state = Ultimate.createGameState();
  state.boards[0] = ['X', 'X', null, null, null, null, null, null, null];
  state.activeBoard = 0;
  state.currentPlayer = 'X';

  state = Ultimate.makeMove(state, 0, 2).state;
  assert.equal(state.microWinners[0], 'X');
  assert.equal(state.activeBoard, 2);

  const undone = Ultimate.undoMove(state);
  assert.equal(undone.ok, true);
  assert.equal(undone.state.boards[0][2], null);
  assert.equal(undone.state.microWinners[0], null);
  assert.equal(undone.state.activeBoard, 0);
  assert.equal(undone.state.currentPlayer, 'X');
});

test('startNextRound and resetMatch reset Ultimate state cleanly', () => {
  let state = Ultimate.createGameState({ mode: 'bo3', alternateStarter: true });
  state.microWinners = ['X', 'X', null, null, null, null, null, null, null];
  state.boards[2] = ['X', 'X', null, null, null, null, null, null, null];
  state.activeBoard = 2;
  state = Ultimate.makeMove(state, 2, 2).state;
  assert.equal(state.winner, 'X');
  assert.equal(state.scores.X, 1);

  const r2 = Ultimate.startNextRound(state);
  assert.equal(r2.round, 2);
  assert.equal(r2.startingPlayer, 'O');
  assert.equal(r2.currentPlayer, 'O');
  assert.equal(r2.activeBoard, null);
  assert.equal(r2.winner, null);
  assert.deepEqual(r2.microWinners, Array(9).fill(null));
  assert.equal(r2.scores.X, 1);

  const reset = Ultimate.resetMatch(r2);
  assert.equal(reset.round, 1);
  assert.equal(reset.startingPlayer, 'X');
  assert.deepEqual(reset.scores, { X: 0, O: 0, draws: 0 });
});

test('Ultimate forfeitByTimeout ends round for active player and locks board', () => {
  let state = Ultimate.createGameState();
  assert.equal(state.turnTimeLimitSec, 120);
  state = Ultimate.makeMove(state, 4, 2).state;
  assert.equal(state.currentPlayer, 'O');
  assert.equal(state.activeBoard, 2);

  const res = Ultimate.forfeitByTimeout(state);
  assert.equal(res.ok, true);
  assert.equal(res.state.winner, 'X');
  assert.equal(res.state.winReason, 'timeout');
  assert.equal(res.state.timeoutLoser, 'O');
  assert.equal(res.state.activeBoard, null);
  assert.equal(res.state.scores.X, 1);
  assert.equal(Ultimate.makeMove(res.state, 2, 0).ok, false);
});

test('Ultimate starterMode random chooses X or O and supports explicit override', () => {
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    const s = Ultimate.createGameState({ starterMode: 'random', alternateStarter: false });
    assert.equal(s.starterMode, 'random');
    assert.ok(s.startingPlayer === 'X' || s.startingPlayer === 'O');
    assert.equal(s.currentPlayer, s.startingPlayer);
    seen.add(s.startingPlayer);
  }
  assert.equal(seen.size, 2, 'Expected both X and O over 40 random draws');

  const s0 = Ultimate.createGameState({ starterMode: 'random', alternateStarter: false });
  const forcedNext = Ultimate.startNextRound(s0, 'O');
  assert.equal(forcedNext.startingPlayer, 'O');
  assert.equal(forcedNext.currentPlayer, 'O');

  const forcedReset = Ultimate.resetMatch(s0, 'X');
  assert.equal(forcedReset.startingPlayer, 'X');
  assert.equal(forcedReset.starterMode, 'random');
});
