const test = require('node:test');
const assert = require('node:assert/strict');
const Muehle = require('./muehle.js');

test('Mühle initializes 24 empty points with 9 stones in hand per player', () => {
  const s = Muehle.createGameState();
  assert.equal(s.variant, 'muehle');
  assert.equal(s.board.length, 24);
  assert.equal(s.inHand.X, 9);
  assert.equal(s.inHand.O, 9);
  assert.equal(s.pendingCapture, false);
  assert.equal(s.currentPlayer, 'X');
  assert.equal(Muehle.EDGES.length, 32);
  assert.equal(Muehle.MILLS.length, 16);
  // Verify adjacency symmetry
  for (let i = 0; i < 24; i++) {
    for (const j of Muehle.ADJACENCY[i]) {
      assert.ok(Muehle.ADJACENCY[j].includes(i), `Adjacency ${i}->${j} must be symmetric`);
    }
  }
});

test('Mühle placing phase forms mills, enforces capture, and respects mill protection', () => {
  let s = Muehle.createGameState({ startingPlayer: 'X' });

  // X builds mill on [0,1,2]; O builds mill on [21,22,23] plus a loose stone at 10
  s = Muehle.makeMove(s, { type: 'place', to: 0 }).state;
  s = Muehle.makeMove(s, { type: 'place', to: 21 }).state;
  s = Muehle.makeMove(s, { type: 'place', to: 1 }).state;
  s = Muehle.makeMove(s, { type: 'place', to: 22 }).state;
  s = Muehle.makeMove(s, { type: 'place', to: 14 }).state;
  s = Muehle.makeMove(s, { type: 'place', to: 23 }).state; // O forms mill [21,22,23]!
  assert.equal(s.pendingCapture, true);
  assert.equal(s.currentPlayer, 'O');
  assert.deepEqual(s.activeMillLines, [[21, 22, 23]]);

  // O cannot place while capture is pending
  assert.equal(Muehle.makeMove(s, { type: 'place', to: 10 }).ok, false);
  // O removes X's stone at 14
  s = Muehle.makeMove(s, { type: 'remove', index: 14 }).state;
  assert.equal(s.pendingCapture, false);
  assert.equal(s.board[14], null);
  assert.equal(s.captured.O, 1);
  assert.equal(s.currentPlayer, 'X');

  // Place a loose O stone at 10, then let X complete [0,1,2]
  s = Muehle.makeMove(s, { type: 'place', to: 9 }).state;
  s = Muehle.makeMove(s, { type: 'place', to: 10 }).state;
  s = Muehle.makeMove(s, { type: 'place', to: 2 }).state; // X forms mill [0,1,2]
  assert.equal(s.pendingCapture, true);
  assert.equal(s.currentPlayer, 'X');

  // O's mill [21,22,23] is protected because 10 is NOT in a mill
  const removable = Muehle.getRemovableIndices(s.board, 'O');
  assert.deepEqual(removable, [10]);
  assert.equal(Muehle.makeMove(s, { type: 'remove', index: 21 }).ok, false);

  // Removing loose stone 10 works
  s = Muehle.makeMove(s, { type: 'remove', index: 10 }).state;
  assert.equal(s.pendingCapture, false);
  assert.equal(s.board[10], null);
  assert.equal(s.currentPlayer, 'O');
});

test('Mühle allows capturing from opponent mill when all opponent stones are in mills', () => {
  let s = Muehle.createGameState({ startingPlayer: 'X' });
  s.board[21] = 'O';
  s.board[22] = 'O';
  s.board[23] = 'O';
  s.board[0] = 'X';
  s.board[1] = 'X';
  s.inHand = { X: 1, O: 0 };

  s = Muehle.makeMove(s, { type: 'place', to: 2 }).state;
  assert.equal(s.pendingCapture, true);
  // All O stones are in mill [21,22,23], so all 3 are removable
  assert.deepEqual(Muehle.getRemovableIndices(s.board, 'O'), [21, 22, 23]);

  // Removing one reduces O to 2 stones with 0 in hand -> X wins!
  s = Muehle.makeMove(s, { type: 'remove', index: 22 }).state;
  assert.equal(s.winner, 'X');
  assert.equal(s.winReason, 'stones');
  assert.equal(s.scores.X, 1);
});

test('Mühle moving phase enforces adjacency and flying phase allows jumping at 3 stones', () => {
  let s = Muehle.createGameState({ startingPlayer: 'X' });
  s.inHand = { X: 0, O: 0 };
  // X has 4 stones (moving phase)
  s.board[0] = 'X';
  s.board[3] = 'X';
  s.board[6] = 'X';
  s.board[15] = 'X';
  // O has 3 stones (flying phase)
  s.board[23] = 'O';
  s.board[20] = 'O';
  s.board[17] = 'O';

  assert.equal(Muehle.getPlayerPhase(s, 'X'), 'moving');
  assert.equal(Muehle.getPlayerPhase(s, 'O'), 'flying');

  // X cannot jump to non-adjacent vertex 2
  assert.equal(Muehle.makeMove(s, { type: 'move', from: 0, to: 2 }).ok, false);
  // X can slide to adjacent vertex 1
  const moveRes = Muehle.makeMove(s, { type: 'move', from: 0, to: 1 });
  assert.equal(moveRes.ok, true);
  assert.equal(moveRes.state.lastMove.isFly, false);
  s = moveRes.state;

  // O has 3 stones and can fly from 23 to 8 (non-adjacent)
  const flyRes = Muehle.makeMove(s, { type: 'move', from: 23, to: 8 });
  assert.equal(flyRes.ok, true);
  assert.equal(flyRes.state.lastMove.isFly, true);
  assert.equal(flyRes.state.board[23], null);
  assert.equal(flyRes.state.board[8], 'O');
});

test('Mühle detects win by blocking all opponent moves', () => {
  let s = Muehle.createGameState({ startingPlayer: 'X' });
  s.inHand = { X: 0, O: 0 };
  // O has 4 stones trapped in corners/midpoints once X moves from 10 to 9:
  // O at 0 (neighbors 1,9), 2 (1,14), 21 (9,22), 23 (14,22)
  s.board[0] = 'O';
  s.board[2] = 'O';
  s.board[21] = 'O';
  s.board[23] = 'O';
  // X blocks 1, 14, 22 and is about to slide 10 -> 9
  s.board[1] = 'X';
  s.board[14] = 'X';
  s.board[22] = 'X';
  s.board[10] = 'X';

  const res = Muehle.makeMove(s, { type: 'move', from: 10, to: 9 });
  assert.equal(res.ok, true);
  assert.equal(res.state.winner, 'X');
  assert.equal(res.state.winReason, 'blocked');
});

test('Mühle supports undo across place, mill-capture, and move, plus timeout & random starter', () => {
  let s = Muehle.createGameState({ startingPlayer: 'X' });
  s = Muehle.makeMove(s, { type: 'place', to: 0 }).state;
  s = Muehle.makeMove(s, { type: 'place', to: 21 }).state;
  s = Muehle.makeMove(s, { type: 'place', to: 1 }).state;
  s = Muehle.makeMove(s, { type: 'place', to: 22 }).state;
  s = Muehle.makeMove(s, { type: 'place', to: 2 }).state; // X mill
  assert.equal(s.pendingCapture, true);
  s = Muehle.makeMove(s, { type: 'remove', index: 22 }).state;
  assert.equal(s.pendingCapture, false);
  assert.equal(s.board[22], null);

  // Undo capture restores pendingCapture and O's stone
  const u1 = Muehle.undoMove(s);
  assert.equal(u1.ok, true);
  assert.equal(u1.state.pendingCapture, true);
  assert.equal(u1.state.board[22], 'O');
  assert.equal(u1.state.currentPlayer, 'X');

  // Undo mill-forming placement restores normal placing turn
  const u2 = Muehle.undoMove(u1.state);
  assert.equal(u2.ok, true);
  assert.equal(u2.state.pendingCapture, false);
  assert.equal(u2.state.board[2], null);
  assert.equal(u2.state.inHand.X, 7);

  // Timeout forfeit works
  const to = Muehle.forfeitByTimeout(u2.state);
  assert.equal(to.ok, true);
  assert.equal(to.state.winner, 'O');
  assert.equal(to.state.winReason, 'timeout');

  // Random starter
  const r = Muehle.createGameState({ starterMode: 'random' });
  assert.ok(r.startingPlayer === 'X' || r.startingPlayer === 'O');
  assert.equal(r.starterMode, 'random');
});
