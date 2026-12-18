(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TicTacToeEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const WINNING_LINES = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
  ];

  const MATCH_TARGETS = {
    free: null,
    bo3: 2,
    bo5: 3
  };

  const DEFAULT_TURN_TIME_SEC = 120;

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

  function createGameState(options = {}) {
    const mode = MATCH_TARGETS[options.mode] !== undefined ? options.mode : 'free';
    const alternateStarter = options.alternateStarter !== undefined ? Boolean(options.alternateStarter) : true;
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
      board: Array(9).fill(null),
      history: [],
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
    for (const line of WINNING_LINES) {
      const [a, b, c] = line;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return {
          winner: board[a],
          winningLine: line,
          isDraw: false
        };
      }
    }

    const isDraw = board.every((cell) => cell !== null);
    return {
      winner: null,
      winningLine: null,
      isDraw
    };
  }

  function makeMove(state, index) {
    if (index < 0 || index > 8 || !Number.isInteger(index)) {
      return { ok: false, reason: 'invalid_index', state };
    }
    if (state.winner || state.isDraw || state.matchWinner) {
      return { ok: false, reason: 'round_over', state };
    }
    if (state.board[index] !== null) {
      return { ok: false, reason: 'cell_occupied', state };
    }

    const nextBoard = state.board.slice();
    nextBoard[index] = state.currentPlayer;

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

    const nextPlayer =
      evaluation.winner || evaluation.isDraw
        ? state.currentPlayer
        : state.currentPlayer === 'X'
        ? 'O'
        : 'X';

    const nextState = {
      ...state,
      board: nextBoard,
      history: [...state.history, index],
      currentPlayer: nextPlayer,
      winner: evaluation.winner,
      winningLine: evaluation.winningLine,
      winReason: evaluation.winner ? 'line' : null,
      timeoutLoser: null,
      isDraw: evaluation.isDraw,
      scores: nextScores,
      matchWinner
    };

    return { ok: true, state: nextState };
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
    const lastIndex = state.history[state.history.length - 1];
    const nextBoard = state.board.slice();
    nextBoard[lastIndex] = null;

    return {
      ok: true,
      state: {
        ...state,
        board: nextBoard,
        history: nextHistory,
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
      board: Array(9).fill(null),
      history: [],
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
    WINNING_LINES,
    MATCH_TARGETS,
    DEFAULT_TURN_TIME_SEC,
    createGameState,
    evaluateBoard,
    makeMove,
    forfeitByTimeout,
    undoMove,
    startNextRound,
    resetMatch
  };
});
