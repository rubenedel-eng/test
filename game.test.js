const test = require('node:test');
const assert = require('node:assert/strict');
const Engine = require('./game.js');

test('createGameState initializes empty 3x3 board with X starting', () => {
  const state = Engine.createGameState();
  assert.deepEqual(state.board, Array(9).fill(null));
  assert.equal(state.currentPlayer, 'X');
  assert.equal(state.round, 1);
  assert.equal(state.winner, null);
  assert.equal(state.isDraw, false);
  assert.deepEqual(state.scores, { X: 0, O: 0, draws: 0 });
});

test('makeMove alternates turns and rejects occupied or invalid cells', () => {
  let state = Engine.createGameState();
  const r1 = Engine.makeMove(state, 0);
  assert.equal(r1.ok, true);
  state = r1.state;
  assert.equal(state.board[0], 'X');
  assert.equal(state.currentPlayer, 'O');

  const occupied = Engine.makeMove(state, 0);
  assert.equal(occupied.ok, false);
  assert.equal(occupied.reason, 'cell_occupied');

  const invalid = Engine.makeMove(state, 9);
  assert.equal(invalid.ok, false);
  assert.equal(invalid.reason, 'invalid_index');
});

test('detects row, column, and diagonal wins and blocks further moves', () => {
  let state = Engine.createGameState();
  // X: 0, 4, 8 (diagonal), O: 1, 2
  for (const idx of [0, 1, 4, 2, 8]) {
    state = Engine.makeMove(state, idx).state;
  }
  assert.equal(state.winner, 'X');
  assert.deepEqual(state.winningLine, [0, 4, 8]);
  assert.equal(state.scores.X, 1);

  const afterWin = Engine.makeMove(state, 3);
  assert.equal(afterWin.ok, false);
  assert.equal(afterWin.reason, 'round_over');
});

test('detects draw when board is full without a winner', () => {
  let state = Engine.createGameState();
  // X O X / X O O / O X X
  const moves = [0, 1, 2, 4, 3, 5, 7, 6, 8];
  for (const idx of moves) {
    state = Engine.makeMove(state, idx).state;
  }
  assert.equal(state.winner, null);
  assert.equal(state.isDraw, true);
  assert.equal(state.scores.draws, 1);
});

test('undoMove reverts last move during active round but not after win', () => {
  let state = Engine.createGameState();
  state = Engine.makeMove(state, 4).state;
  const undone = Engine.undoMove(state);
  assert.equal(undone.ok, true);
  state = undone.state;
  assert.equal(state.board[4], null);
  assert.equal(state.currentPlayer, 'X');

  // Win a round and verify undo is blocked
  for (const idx of [0, 3, 1, 4, 2]) {
    state = Engine.makeMove(state, idx).state;
  }
  assert.equal(state.winner, 'X');
  assert.equal(Engine.undoMove(state).ok, false);
});

test('startNextRound alternates starting player when alternateStarter is true', () => {
  let state = Engine.createGameState({ alternateStarter: true });
  assert.equal(state.startingPlayer, 'X');
  state = Engine.startNextRound(state);
  assert.equal(state.round, 2);
  assert.equal(state.startingPlayer, 'O');
  assert.equal(state.currentPlayer, 'O');
});

test('Best of 3 mode declares matchWinner after 2 round wins', () => {
  let state = Engine.createGameState({ mode: 'bo3', alternateStarter: false });
  // Round 1: X wins
  for (const idx of [0, 3, 1, 4, 2]) {
    state = Engine.makeMove(state, idx).state;
  }
  assert.equal(state.matchWinner, null);

  // Round 2: X wins again
  state = Engine.startNextRound(state);
  for (const idx of [0, 3, 1, 4, 2]) {
    state = Engine.makeMove(state, idx).state;
  }
  assert.equal(state.scores.X, 2);
  assert.equal(state.matchWinner, 'X');

  // Next round resets match when matchWinner exists
  const nextMatch = Engine.startNextRound(state);
  assert.equal(nextMatch.round, 1);
  assert.equal(nextMatch.scores.X, 0);
  assert.equal(nextMatch.matchWinner, null);
});

test('forfeitByTimeout awards win to opponent, blocks moves, and defaults to 120s limit', () => {
  let state = Engine.createGameState({ mode: 'bo3' });
  assert.equal(state.turnTimeLimitSec, 120);

  // X moves -> now O's turn
  state = Engine.makeMove(state, 4).state;
  assert.equal(state.currentPlayer, 'O');

  // O times out -> X wins round
  const t1 = Engine.forfeitByTimeout(state);
  assert.equal(t1.ok, true);
  state = t1.state;
  assert.equal(state.winner, 'X');
  assert.equal(state.winReason, 'timeout');
  assert.equal(state.timeoutLoser, 'O');
  assert.equal(state.scores.X, 1);
  assert.equal(Engine.makeMove(state, 0).ok, false);
  assert.equal(Engine.forfeitByTimeout(state).ok, false);

  // Next round clears timeout flags
  state = Engine.startNextRound(state);
  assert.equal(state.winReason, null);
  assert.equal(state.timeoutLoser, null);
});

test('starterMode random chooses X or O, preserves mode on resetMatch, and supports explicit override', () => {
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    const s = Engine.createGameState({ starterMode: 'random', alternateStarter: false });
    assert.equal(s.starterMode, 'random');
    assert.ok(s.startingPlayer === 'X' || s.startingPlayer === 'O');
    assert.equal(s.currentPlayer, s.startingPlayer);
    seen.add(s.startingPlayer);
  }
  assert.equal(seen.size, 2, 'Expected both X and O over 40 random draws');

  const s0 = Engine.createGameState({ starterMode: 'random', alternateStarter: false });
  const forcedNext = Engine.startNextRound(s0, 'O');
  assert.equal(forcedNext.startingPlayer, 'O');
  assert.equal(forcedNext.currentPlayer, 'O');
  assert.equal(forcedNext.starterMode, 'random');

  const forcedReset = Engine.resetMatch(s0, 'X');
  assert.equal(forcedReset.startingPlayer, 'X');
  assert.equal(forcedReset.starterMode, 'random');
});
