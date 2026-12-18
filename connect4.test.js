const test = require('node:test');
const assert = require('node:assert/strict');
const Connect4 = require('./connect4.js');

test('Connect4 initializes empty 7x6 board with variant connect4', () => {
  const state = Connect4.createGameState();
  assert.equal(state.variant, 'connect4');
  assert.equal(state.rows, 6);
  assert.equal(state.cols, 7);
  assert.equal(state.board.length, 42);
  assert.equal(state.currentPlayer, 'X');
  assert.equal(state.lastMove, null);
});

test('Connect4 drops discs with gravity and rejects full or invalid columns', () => {
  let state = Connect4.createGameState();

  const r1 = Connect4.makeMove(state, 3);
  assert.equal(r1.ok, true);
  state = r1.state;
  assert.equal(state.lastMove.row, 5);
  assert.equal(state.lastMove.col, 3);
  assert.equal(state.board[Connect4.toIndex(5, 3)], 'X');
  assert.equal(state.currentPlayer, 'O');

  const r2 = Connect4.makeMove(state, 3);
  assert.equal(r2.ok, true);
  state = r2.state;
  assert.equal(state.lastMove.row, 4);
  assert.equal(state.board[Connect4.toIndex(4, 3)], 'O');

  // Fill remaining 4 rows in column 3
  for (let i = 0; i < 4; i++) {
    state = Connect4.makeMove(state, 3).state;
  }
  const full = Connect4.makeMove(state, 3);
  assert.equal(full.ok, false);
  assert.equal(full.reason, 'column_full');

  assert.equal(Connect4.makeMove(state, -1).ok, false);
  assert.equal(Connect4.makeMove(state, 7).ok, false);
});

test('Connect4 detects horizontal, vertical, and both diagonal wins', () => {
  // Horizontal
  let h = Connect4.createGameState();
  for (const col of [0, 0, 1, 1, 2, 2, 3]) {
    h = Connect4.makeMove(h, col).state;
  }
  assert.equal(h.winner, 'X');
  assert.equal(h.winningLine.length, 4);
  assert.equal(Connect4.makeMove(h, 4).ok, false);

  // Vertical
  let v = Connect4.createGameState();
  for (const col of [2, 3, 2, 3, 2, 3, 2]) {
    v = Connect4.makeMove(v, col).state;
  }
  assert.equal(v.winner, 'X');
  assert.deepEqual(v.winningLine, [
    Connect4.toIndex(2, 2),
    Connect4.toIndex(3, 2),
    Connect4.toIndex(4, 2),
    Connect4.toIndex(5, 2)
  ]);

  // Diagonal up-right (/)
  let d1 = Connect4.createGameState();
  // X wins (5,0), (4,1), (3,2), (2,3)
  const d1Moves = [0, 1, 1, 2, 3, 2, 2, 3, 3, 6, 3];
  for (const col of d1Moves) {
    d1 = Connect4.makeMove(d1, col).state;
  }
  assert.equal(d1.winner, 'X');
  assert.equal(d1.winningLine.length, 4);

  // Diagonal down-right (\)
  let d2 = Connect4.createGameState();
  // Construct board directly with 3 X in diagonal and let X drop into (5,3)
  d2.board[Connect4.toIndex(2, 0)] = 'X';
  d2.board[Connect4.toIndex(3, 1)] = 'X';
  d2.board[Connect4.toIndex(4, 2)] = 'X';
  d2.currentPlayer = 'X';
  d2 = Connect4.makeMove(d2, 3).state;
  assert.equal(d2.winner, 'X');
  assert.deepEqual(d2.winningLine, [
    Connect4.toIndex(2, 0),
    Connect4.toIndex(3, 1),
    Connect4.toIndex(4, 2),
    Connect4.toIndex(5, 3)
  ]);
});

test('Connect4 detects full-board draw, supports undo, timeout, and random starter', () => {
  // Known draw pattern (blocks of 2 alternating by pair of rows)
  const drawState = Connect4.createGameState();
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 7; c++) {
      if (r === 0 && c === 6) continue; // leave top-right empty for final drop
      const block = Math.floor(c / 2);
      const val = (block + r) % 2 === 0 ? 'X' : 'O';
      // Ensure no 4-in-a-row vertically or diagonally
      drawState.board[Connect4.toIndex(r, c)] = val;
    }
  }
  // Explicitly fill a verified no-4-in-a-row board (leaving only (0, 6) empty)
  const pattern = [
    ['X', 'O', 'X', 'O', 'X', 'O', null],
    ['X', 'O', 'X', 'O', 'X', 'O', 'X'],
    ['O', 'X', 'O', 'X', 'O', 'X', 'O'],
    ['O', 'X', 'O', 'X', 'O', 'X', 'O'],
    ['X', 'O', 'X', 'O', 'X', 'O', 'X'],
    ['X', 'O', 'X', 'O', 'X', 'O', 'X']
  ];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 7; c++) {
      drawState.board[Connect4.toIndex(r, c)] = pattern[r][c];
    }
  }
  drawState.currentPlayer = 'O';
  const drawn = Connect4.makeMove(drawState, 6);
  assert.equal(drawn.ok, true);
  assert.equal(drawn.state.isDraw, true);
  assert.equal(drawn.state.winner, null);
  assert.equal(drawn.state.scores.draws, 1);

  // Undo
  let u = Connect4.createGameState();
  u = Connect4.makeMove(u, 2).state;
  u = Connect4.makeMove(u, 4).state;
  const undone = Connect4.undoMove(u);
  assert.equal(undone.ok, true);
  assert.equal(undone.state.board[Connect4.toIndex(5, 4)], null);
  assert.equal(undone.state.lastMove.col, 2);
  assert.equal(undone.state.currentPlayer, 'O');

  // Timeout
  const to = Connect4.forfeitByTimeout(undone.state);
  assert.equal(to.ok, true);
  assert.equal(to.state.winner, 'X');
  assert.equal(to.state.winReason, 'timeout');

  // Random starter
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    const rs = Connect4.createGameState({ starterMode: 'random' });
    seen.add(rs.startingPlayer);
  }
  assert.equal(seen.size, 2);
});
