const test = require('node:test');
const assert = require('node:assert/strict');
const Classic = require('./game.js');
const Ultimate = require('./ultimate.js');
const Connect4 = require('./connect4.js');
const Muehle = require('./muehle.js');
const Bot = require('./bot.js');

test('Classic hard bot takes immediate win and blocks immediate threat', () => {
  // X has 0 and 1, O has 3 and 4 -> X's turn must play 2 to win
  let winState = Classic.createGameState();
  winState.board = ['X', 'X', null, 'O', 'O', null, null, null, null];
  winState.currentPlayer = 'X';
  assert.equal(Bot.chooseMove(winState, 'hard'), 2);

  // X has 0 and 4, O's turn must block 8
  let blockState = Classic.createGameState();
  blockState.board = ['X', null, null, null, 'X', null, null, null, null];
  blockState.currentPlayer = 'O';
  assert.equal(Bot.chooseMove(blockState, 'hard'), 8);
});

test('Classic hard bot never loses against random play over 25 games', () => {
  for (let g = 0; g < 25; g++) {
    let state = Classic.createGameState();
    const botSymbol = g % 2 === 0 ? 'X' : 'O';

    while (!state.winner && !state.isDraw) {
      let move;
      if (state.currentPlayer === botSymbol) {
        move = Bot.chooseMove(state, 'hard');
      } else {
        const open = state.board
          .map((v, i) => (v === null ? i : -1))
          .filter((i) => i !== -1);
        move = open[Math.floor(Math.random() * open.length)];
      }
      const res = Classic.makeMove(state, move);
      assert.equal(res.ok, true);
      state = res.state;
    }

    assert.notEqual(
      state.winner,
      botSymbol === 'X' ? 'O' : 'X',
      `Hard bot lost game ${g} playing as ${botSymbol}`
    );
  }
});

test('Classic easy and medium bots always return legal moves and null on finished boards', () => {
  for (const diff of ['easy', 'medium', 'hard']) {
    let state = Classic.createGameState();
    while (!state.winner && !state.isDraw) {
      const idx = Bot.chooseMove(state, diff);
      assert.equal(typeof idx, 'number');
      const res = Classic.makeMove(state, idx);
      assert.equal(res.ok, true);
      state = res.state;
    }
    assert.equal(Bot.chooseMove(state, diff), null);
  }
});

test('Ultimate hard bot takes immediate macro-board win and stays fast within time budget', () => {
  let state = Ultimate.createGameState();
  state.microWinners = ['X', 'X', null, 'O', 'O', null, null, null, null];
  state.boards[2] = ['X', 'X', null, 'O', 'O', null, null, null, null];
  state.activeBoard = 2;
  state.currentPlayer = 'X';

  const start = Date.now();
  const move = Bot.chooseMove(state, 'hard');
  const elapsed = Date.now() - start;

  assert.deepEqual(move, { boardIndex: 2, cellIndex: 2 });
  assert.ok(elapsed < 300, `Expected fast move, took ${elapsed}ms`);
});

test('Ultimate bot obeys activeBoard rules across all difficulties and completes fast', () => {
  for (const diff of ['easy', 'medium', 'hard']) {
    let state = Ultimate.createGameState();
    for (let ply = 0; ply < 16 && !state.winner && !state.isDraw; ply++) {
      const start = Date.now();
      const move = Bot.chooseMove(state, diff);
      const elapsed = Date.now() - start;

      assert.ok(move && Number.isInteger(move.boardIndex) && Number.isInteger(move.cellIndex));
      assert.ok(elapsed < 350, `Ultimate ${diff} ply ${ply} took ${elapsed}ms`);

      const res = Ultimate.makeMove(state, move.boardIndex, move.cellIndex);
      assert.equal(res.ok, true, `Illegal Ultimate move by ${diff}: ${res.reason}`);
      state = res.state;
    }
  }
});

test('Connect4 bot takes immediate win, blocks threat, and plays legal fast moves', () => {
  // X has 3 in a row horizontally on bottom row (cols 0,1,2) -> must win at col 3
  let winState = Connect4.createGameState();
  winState.board[Connect4.toIndex(5, 0)] = 'X';
  winState.board[Connect4.toIndex(5, 1)] = 'X';
  winState.board[Connect4.toIndex(5, 2)] = 'X';
  winState.board[Connect4.toIndex(4, 0)] = 'O';
  winState.board[Connect4.toIndex(4, 1)] = 'O';
  winState.currentPlayer = 'X';
  winState.history = [{}, {}, {}, {}, {}];
  assert.equal(Bot.chooseMove(winState, 'hard'), 3);

  // X threatens vertical win in col 2 -> O must block col 2
  let blockState = Connect4.createGameState();
  blockState.board[Connect4.toIndex(5, 2)] = 'X';
  blockState.board[Connect4.toIndex(4, 2)] = 'X';
  blockState.board[Connect4.toIndex(3, 2)] = 'X';
  blockState.currentPlayer = 'O';
  blockState.history = [{}, {}, {}];
  assert.equal(Bot.chooseMove(blockState, 'hard'), 2);
  assert.equal(Bot.chooseMove(blockState, 'medium'), 2);

  // All difficulties produce legal moves quickly
  for (const diff of ['easy', 'medium', 'hard']) {
    let state = Connect4.createGameState();
    for (let ply = 0; ply < 10 && !state.winner && !state.isDraw; ply++) {
      const start = Date.now();
      const col = Bot.chooseMove(state, diff);
      const elapsed = Date.now() - start;
      assert.ok(Number.isInteger(col) && col >= 0 && col < 7);
      assert.ok(elapsed < 400, `Connect4 ${diff} ply ${ply} took ${elapsed}ms`);
      const res = Connect4.makeMove(state, col);
      assert.equal(res.ok, true);
      state = res.state;
    }
  }
});

test('Mühle bot completes immediate mill, chooses legal capture, and plays fast across all difficulties', () => {
  let millState = Muehle.createGameState({ startingPlayer: 'X' });
  millState = Muehle.makeMove(millState, { type: 'place', to: 0 }).state;
  millState = Muehle.makeMove(millState, { type: 'place', to: 21 }).state;
  millState = Muehle.makeMove(millState, { type: 'place', to: 1 }).state;
  millState = Muehle.makeMove(millState, { type: 'place', to: 22 }).state;

  const move = Bot.chooseMove(millState, 'hard');
  assert.deepEqual(move, { type: 'place', to: 2 });

  const afterMill = Muehle.makeMove(millState, move).state;
  assert.equal(afterMill.pendingCapture, true);
  const captureMove = Bot.chooseMove(afterMill, 'hard');
  assert.equal(captureMove.type, 'remove');
  assert.ok(captureMove.index === 21 || captureMove.index === 22);

  for (const diff of ['easy', 'medium', 'hard']) {
    let state = Muehle.createGameState();
    for (let ply = 0; ply < 24 && !state.winner && !state.isDraw; ply++) {
      const start = Date.now();
      const m = Bot.chooseMove(state, diff);
      const elapsed = Date.now() - start;
      assert.ok(m && typeof m === 'object');
      assert.ok(elapsed < 400, `Mühle ${diff} ply ${ply} took ${elapsed}ms`);
      const res = Muehle.makeMove(state, m);
      assert.equal(res.ok, true, `Illegal Mühle move by ${diff}: ${res.reason}`);
      state = res.state;
    }
  }
});


