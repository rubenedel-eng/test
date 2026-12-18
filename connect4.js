(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Connect4Engine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const ROWS = 6;
  const COLS = 7;
  const CONNECT = 4;
  const SIZE = ROWS * COLS;

  const MATCH_TARGETS = {
    free: null,
    bo3: 2,
    bo5: 3
  };

  const DEFAULT_TURN_TIME_SEC = 120;

  const DIRECTIONS = [
    [0, 1],  // horizontal
    [1, 0],  // vertical
    [1, 1],  // diagonal down-right
    [1, -1]  // diagonal down-left
  ];

  function normalizeTurnTimeSec(val) {
    if (val === undefined || val === null) return DEFAULT_TURN_TIME_SEC;
    const num = Number(val);
    if (!Number.isFinite(num) || num < 0) return DEFAULT_TURN_TIME_SEC;
    return Math.round(num);
  }

  function normalizeStarterMode(val, fallback = 'X') {
    if (val === 'random' || val === 'O' || val === 'X') return val;
    return fallback;
  }

  function resolveStartingPlayer(starterMode) {
    if (starterMode === 'random') {
      return Math.random() < 0.5 ? 'X' : 'O';
    }
    return starterMode === 'O' ? 'O' : 'X';
  }

  function toIndex(row, col) {
    return row * COLS + col;
  }

  function getDropRow(board, col) {
    if (!Number.isInteger(col) || col < 0 || col >= COLS) return -1;
    for (let row = ROWS - 1; row >= 0; row--) {
      if (board[toIndex(row, col)] === null) return row;
    }
    return -1;
  }

  function createGameState(options = {}) {
    const mode = MATCH_TARGETS[options.mode] !== undefined ? options.mode : 'free';
    const alternateStarter =
      options.alternateStarter !== undefined ? Boolean(options.alternateStarter) : true;
    const starterMode = normalizeStarterMode(
      options.starterMode,
      options.startingPlayer === 'random'
        ? 'random'
        : options.startingPlayer === 'O'
        ? 'O'
        : 'X'
    );
    const startingPlayer =
      options.startingPlayer === 'X' || options.startingPlayer === 'O'
        ? options.startingPlayer
        : resolveStartingPlayer(starterMode);
    const turnTimeLimitSec = normalizeTurnTimeSec(options.turnTimeLimitSec);

    return {
      variant: 'connect4',
      rows: ROWS,
      cols: COLS,
      board: Array(SIZE).fill(null),
      history: [],
      lastMove: null,
      starterMode,
      startingPlayer,
      currentPlayer: startingPlayer,
      winner: null,
      winningLine: null,
      winReason: null,
      timeoutLoser: null,
      isDraw: false,
      round: 1,
      mode,
      alternateStarter,
      turnTimeLimitSec,
      scores: {
        X: 0,
        O: 0,
        draws: 0
      },
      matchWinner: null
    };
  }

  function evaluateBoard(board) {
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const player = board[toIndex(row, col)];
        if (!player) continue;

        for (const [dr, dc] of DIRECTIONS) {
          const endRow = row + (CONNECT - 1) * dr;
          const endCol = col + (CONNECT - 1) * dc;
          if (endRow < 0 || endRow >= ROWS || endCol < 0 || endCol >= COLS) continue;

          const line = [toIndex(row, col)];
          let matched = true;
          for (let step = 1; step < CONNECT; step++) {
            const idx = toIndex(row + step * dr, col + step * dc);
            if (board[idx] !== player) {
              matched = false;
              break;
            }
            line.push(idx);
          }

          if (matched) {
            return {
              winner: player,
              winningLine: line,
              isDraw: false
            };
          }
        }
      }
    }

    let isDraw = true;
    for (let col = 0; col < COLS; col++) {
      if (board[col] === null) {
        isDraw = false;
        break;
      }
    }

    return {
      winner: null,
      winningLine: null,
      isDraw
    };
  }

  function makeMove(state, col) {
    if (!Number.isInteger(col) || col < 0 || col >= COLS) {
      return { ok: false, reason: 'invalid_column', state };
    }
    if (state.winner || state.isDraw || state.matchWinner) {
      return { ok: false, reason: 'round_over', state };
    }

    const row = getDropRow(state.board, col);
    if (row === -1) {
      return { ok: false, reason: 'column_full', state };
    }

    const idx = toIndex(row, col);
    const nextBoard = state.board.slice();
    nextBoard[idx] = state.currentPlayer;

    const evaluation = evaluateBoard(nextBoard);
    const nextScores = { ...state.scores };
    let matchWinner = state.matchWinner;

    if (evaluation.winner) {
      nextScores[evaluation.winner] += 1;
      const target = MATCH_TARGETS[state.mode];
      if (target && nextScores[evaluation.winner] >= target) {
        matchWinner = evaluation.winner;
      }
    } else if (evaluation.isDraw) {
      nextScores.draws += 1;
    }

    const moveRecord = {
      row,
      col,
      index: idx,
      player: state.currentPlayer
    };

    const nextPlayer =
      evaluation.winner || evaluation.isDraw
        ? state.currentPlayer
        : state.currentPlayer === 'X'
        ? 'O'
        : 'X';

    return {
      ok: true,
      state: {
        ...state,
        board: nextBoard,
        history: [...state.history, moveRecord],
        lastMove: moveRecord,
        currentPlayer: nextPlayer,
        winner: evaluation.winner,
        winningLine: evaluation.winningLine,
        winReason: evaluation.winner ? 'line' : null,
        timeoutLoser: null,
        isDraw: evaluation.isDraw,
        scores: nextScores,
        matchWinner
      }
    };
  }

  function forfeitByTimeout(state) {
    if (state.winner || state.isDraw || state.matchWinner) {
      return { ok: false, reason: 'round_over', state };
    }

    const loser = state.currentPlayer;
    const winner = loser === 'X' ? 'O' : 'X';
    const nextScores = { ...state.scores };
    nextScores[winner] += 1;

    let matchWinner = state.matchWinner;
    const target = MATCH_TARGETS[state.mode];
    if (target && nextScores[winner] >= target) {
      matchWinner = winner;
    }

    return {
      ok: true,
      state: {
        ...state,
        winner,
        winningLine: null,
        winReason: 'timeout',
        timeoutLoser: loser,
        isDraw: false,
        scores: nextScores,
        matchWinner
      }
    };
  }

  function undoMove(state) {
    if (state.history.length === 0 || state.winner || state.isDraw || state.matchWinner) {
      return { ok: false, reason: 'cannot_undo', state };
    }

    const nextHistory = state.history.slice(0, -1);
    const lastEntry = state.history[state.history.length - 1];
    const nextBoard = state.board.slice();
    nextBoard[toIndex(lastEntry.row, lastEntry.col)] = null;
    const prevLastMove = nextHistory.length > 0 ? nextHistory[nextHistory.length - 1] : null;

    return {
      ok: true,
      state: {
        ...state,
        board: nextBoard,
        history: nextHistory,
        lastMove: prevLastMove,
        currentPlayer: state.currentPlayer === 'X' ? 'O' : 'X'
      }
    };
  }

  function startNextRound(state, explicitStarter) {
    if (state.matchWinner) {
      return resetMatch(state, explicitStarter);
    }

    const nextRound = state.round + 1;
    let nextStarter;
    if (explicitStarter === 'X' || explicitStarter === 'O') {
      nextStarter = explicitStarter;
    } else if (state.alternateStarter) {
      nextStarter = state.startingPlayer === 'X' ? 'O' : 'X';
    } else if (state.starterMode === 'random') {
      nextStarter = resolveStartingPlayer('random');
    } else {
      nextStarter = state.startingPlayer;
    }

    return {
      ...state,
      board: Array(SIZE).fill(null),
      history: [],
      lastMove: null,
      startingPlayer: nextStarter,
      currentPlayer: nextStarter,
      winner: null,
      winningLine: null,
      winReason: null,
      timeoutLoser: null,
      isDraw: false,
      round: nextRound
    };
  }

  function resetMatch(state, explicitStarter) {
    const starterMode = normalizeStarterMode(state.starterMode, 'X');
    const opts = {
      mode: state.mode,
      alternateStarter: state.alternateStarter,
      starterMode,
      turnTimeLimitSec: state.turnTimeLimitSec
    };
    if (explicitStarter === 'X' || explicitStarter === 'O') {
      opts.startingPlayer = explicitStarter;
    }
    return createGameState(opts);
  }

  return {
    ROWS,
    COLS,
    CONNECT,
    SIZE,
    MATCH_TARGETS,
    DEFAULT_TURN_TIME_SEC,
    toIndex,
    getDropRow,
    createGameState,
    evaluateBoard,
    makeMove,
    forfeitByTimeout,
    undoMove,
    startNextRound,
    resetMatch
  };
});
