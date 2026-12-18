(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.UltimateTicTacToeEngine = factory();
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

  function createEmptyBoards() {
    return Array.from({ length: 9 }, () => Array(9).fill(null));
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
      variant: 'ultimate',
      boards: createEmptyBoards(),
      microWinners: Array(9).fill(null), // null | 'X' | 'O' | 'D'
      microWinningLines: Array(9).fill(null),
      activeBoard: null, // null = free choice, 0..8 = forced micro-board
      lastMove: null, // { boardIndex, cellIndex, player }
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

  function evaluateMicroBoard(cells) {
    for (const line of WINNING_LINES) {
      const [a, b, c] = line;
      if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) {
        return {
          status: cells[a],
          winningLine: line
        };
      }
    }

    if (cells.every((cell) => cell !== null)) {
      return {
        status: 'D',
        winningLine: null
      };
    }

    return {
      status: null,
      winningLine: null
    };
  }

  function canPlayerWinMacro(microWinners, player) {
    const opponent = player === 'X' ? 'O' : 'X';
    return WINNING_LINES.some(([a, b, c]) => {
      const vals = [microWinners[a], microWinners[b], microWinners[c]];
      return !vals.includes(opponent) && !vals.includes('D');
    });
  }

  function evaluateMacroBoard(microWinners) {
    for (const line of WINNING_LINES) {
      const [a, b, c] = line;
      const val = microWinners[a];
      if ((val === 'X' || val === 'O') && val === microWinners[b] && val === microWinners[c]) {
        return {
          winner: val,
          winningLine: line,
          isDraw: false
        };
      }
    }

    const allDecided = microWinners.every((w) => w !== null);
    const anyWinnerPossible =
      canPlayerWinMacro(microWinners, 'X') || canPlayerWinMacro(microWinners, 'O');

    return {
      winner: null,
      winningLine: null,
      isDraw: allDecided || !anyWinnerPossible
    };
  }

  function makeMove(state, boardIndex, cellIndex) {
    if (
      !Number.isInteger(boardIndex) ||
      boardIndex < 0 ||
      boardIndex > 8 ||
      !Number.isInteger(cellIndex) ||
      cellIndex < 0 ||
      cellIndex > 8
    ) {
      return { ok: false, reason: 'invalid_index', state };
    }
    if (state.winner || state.isDraw || state.matchWinner) {
      return { ok: false, reason: 'round_over', state };
    }
    if (state.activeBoard !== null && state.activeBoard !== boardIndex) {
      return { ok: false, reason: 'wrong_board', state };
    }
    if (state.microWinners[boardIndex] !== null) {
      return { ok: false, reason: 'board_locked', state };
    }
    if (state.boards[boardIndex][cellIndex] !== null) {
      return { ok: false, reason: 'cell_occupied', state };
    }

    const nextBoards = state.boards.map((b, idx) => (idx === boardIndex ? b.slice() : b));
    nextBoards[boardIndex][cellIndex] = state.currentPlayer;

    const microEval = evaluateMicroBoard(nextBoards[boardIndex]);
    const nextMicroWinners = state.microWinners.slice();
    const nextMicroWinningLines = state.microWinningLines.slice();
    nextMicroWinners[boardIndex] = microEval.status;
    nextMicroWinningLines[boardIndex] = microEval.winningLine;

    const macroEval = evaluateMacroBoard(nextMicroWinners);
    const nextScores = { ...state.scores };
    let matchWinner = state.matchWinner;

    if (macroEval.winner) {
      nextScores[macroEval.winner] += 1;
      const target = MATCH_TARGETS[state.mode];
      if (target && nextScores[macroEval.winner] >= target) {
        matchWinner = macroEval.winner;
      }
    } else if (macroEval.isDraw) {
      nextScores.draws += 1;
    }

    const roundOver = Boolean(macroEval.winner || macroEval.isDraw);
    const nextActiveBoard = roundOver
      ? null
      : nextMicroWinners[cellIndex] !== null
      ? null
      : cellIndex;

    const nextPlayer = roundOver
      ? state.currentPlayer
      : state.currentPlayer === 'X'
      ? 'O'
      : 'X';

    const historyEntry = {
      boardIndex,
      cellIndex,
      prevActiveBoard: state.activeBoard,
      prevLastMove: state.lastMove
    };

    const nextState = {
      ...state,
      boards: nextBoards,
      microWinners: nextMicroWinners,
      microWinningLines: nextMicroWinningLines,
      activeBoard: nextActiveBoard,
      lastMove: {
        boardIndex,
        cellIndex,
        player: state.currentPlayer
      },
      history: [...state.history, historyEntry],
      currentPlayer: nextPlayer,
      winner: macroEval.winner,
      winningLine: macroEval.winningLine,
      winReason: macroEval.winner ? 'line' : null,
      timeoutLoser: null,
      isDraw: macroEval.isDraw,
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
        activeBoard: null,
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

    const lastEntry = state.history[state.history.length - 1];
    const nextHistory = state.history.slice(0, -1);
    const { boardIndex, cellIndex, prevActiveBoard, prevLastMove } = lastEntry;

    const nextBoards = state.boards.map((b, idx) => (idx === boardIndex ? b.slice() : b));
    nextBoards[boardIndex][cellIndex] = null;

    const microEval = evaluateMicroBoard(nextBoards[boardIndex]);
    const nextMicroWinners = state.microWinners.slice();
    const nextMicroWinningLines = state.microWinningLines.slice();
    nextMicroWinners[boardIndex] = microEval.status;
    nextMicroWinningLines[boardIndex] = microEval.winningLine;

    return {
      ok: true,
      state: {
        ...state,
        boards: nextBoards,
        microWinners: nextMicroWinners,
        microWinningLines: nextMicroWinningLines,
        activeBoard: prevActiveBoard,
        lastMove: prevLastMove,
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
      boards: createEmptyBoards(),
      microWinners: Array(9).fill(null),
      microWinningLines: Array(9).fill(null),
      activeBoard: null,
      lastMove: null,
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
    evaluateMicroBoard,
    evaluateMacroBoard,
    canPlayerWinMacro,
    makeMove,
    forfeitByTimeout,
    undoMove,
    startNextRound,
    resetMatch
  };
});
