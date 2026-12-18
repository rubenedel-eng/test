(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MuehleEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const POINTS = 24;
  const STONES_PER_PLAYER = 9;
  const MAX_MOVES_WITHOUT_CAPTURE = 50;

  const MATCH_TARGETS = {
    free: null,
    bo3: 2,
    bo5: 3
  };

  const DEFAULT_TURN_TIME_SEC = 120;

  // Grid coordinates on a 7x7 lattice (0..6) for clean board rendering and animations
  const COORDS = [
    [0, 0], [3, 0], [6, 0], // 0, 1, 2 (outer top)
    [1, 1], [3, 1], [5, 1], // 3, 4, 5 (middle top)
    [2, 2], [3, 2], [4, 2], // 6, 7, 8 (inner top)
    [0, 3], [1, 3], [2, 3], // 9, 10, 11 (left middle)
    [4, 3], [5, 3], [6, 3], // 12, 13, 14 (right middle)
    [2, 4], [3, 4], [4, 4], // 15, 16, 17 (inner bottom)
    [1, 5], [3, 5], [5, 5], // 18, 19, 20 (middle bottom)
    [0, 6], [3, 6], [6, 6]  // 21, 22, 23 (outer bottom)
  ];

  // 16 valid mills (8 horizontal, 8 vertical)
  const MILLS = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [9, 10, 11],
    [12, 13, 14],
    [15, 16, 17],
    [18, 19, 20],
    [21, 22, 23],
    [0, 9, 21],
    [3, 10, 18],
    [6, 11, 15],
    [1, 4, 7],
    [16, 19, 22],
    [8, 12, 17],
    [5, 13, 20],
    [2, 14, 23]
  ];

  // Adjacency graph for moving along board lines (32 undirected edges)
  const ADJACENCY = [
    [1, 9],           // 0
    [0, 2, 4],        // 1
    [1, 14],          // 2
    [4, 10],          // 3
    [1, 3, 5, 7],     // 4
    [4, 13],          // 5
    [7, 11],          // 6
    [4, 6, 8],        // 7
    [7, 12],          // 8
    [0, 10, 21],      // 9
    [3, 9, 11, 18],   // 10
    [6, 10, 15],      // 11
    [8, 13, 17],      // 12
    [5, 12, 14, 20],  // 13
    [2, 13, 23],      // 14
    [11, 16],         // 15
    [15, 17, 19],     // 16
    [12, 16],         // 17
    [10, 19],         // 18
    [16, 18, 20, 22], // 19
    [13, 19],         // 20
    [9, 22],          // 21
    [19, 21, 23],     // 22
    [14, 22]          // 23
  ];

  // Precompute which mills include each index
  const MILLS_BY_POINT = Array.from({ length: POINTS }, (_, idx) =>
    MILLS.filter((line) => line.includes(idx))
  );

  // Undirected board edges for SVG rendering
  const EDGES = [];
  for (let i = 0; i < POINTS; i++) {
    for (const j of ADJACENCY[i]) {
      if (i < j) EDGES.push([i, j]);
    }
  }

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

  function otherPlayer(player) {
    return player === 'X' ? 'O' : 'X';
  }

  function countStonesOnBoard(board, player) {
    let count = 0;
    for (let i = 0; i < POINTS; i++) {
      if (board[i] === player) count++;
    }
    return count;
  }

  function getPlayerPhase(state, player) {
    if (state.inHand[player] > 0) return 'placing';
    const onBoard = countStonesOnBoard(state.board, player);
    if (onBoard <= 3) return 'flying';
    return 'moving';
  }

  function getMillsForPoint(board, index, player) {
    if (board[index] !== player) return [];
    const formed = [];
    for (const line of MILLS_BY_POINT[index]) {
      if (board[line[0]] === player && board[line[1]] === player && board[line[2]] === player) {
        formed.push(line.slice());
      }
    }
    return formed;
  }

  function isInMill(board, index, player) {
    return getMillsForPoint(board, index, player).length > 0;
  }

  function getAllActiveMills(board, player) {
    const res = [];
    for (const line of MILLS) {
      if (board[line[0]] === player && board[line[1]] === player && board[line[2]] === player) {
        res.push(line.slice());
      }
    }
    return res;
  }

  function getRemovableIndices(board, opponent) {
    const nonMill = [];
    const allOpp = [];
    for (let i = 0; i < POINTS; i++) {
      if (board[i] === opponent) {
        allOpp.push(i);
        if (!isInMill(board, i, opponent)) {
          nonMill.push(i);
        }
      }
    }
    // Standard rule: can only capture from a mill if ALL opponent stones are in mills
    return nonMill.length > 0 ? nonMill : allOpp;
  }

  function getDestinationsForStone(state, fromIndex) {
    const player = state.currentPlayer;
    if (
      state.winner ||
      state.isDraw ||
      state.matchWinner ||
      state.pendingCapture ||
      state.inHand[player] > 0 ||
      state.board[fromIndex] !== player
    ) {
      return [];
    }

    const phase = getPlayerPhase(state, player);
    if (phase === 'flying') {
      const dests = [];
      for (let i = 0; i < POINTS; i++) {
        if (state.board[i] === null) dests.push(i);
      }
      return dests;
    }

    return ADJACENCY[fromIndex].filter((n) => state.board[n] === null);
  }

  function getLegalMoves(state) {
    if (state.winner || state.isDraw || state.matchWinner) return [];
    const player = state.currentPlayer;
    const opp = otherPlayer(player);

    if (state.pendingCapture) {
      return getRemovableIndices(state.board, opp).map((index) => ({
        type: 'remove',
        index
      }));
    }

    if (state.inHand[player] > 0) {
      const moves = [];
      for (let i = 0; i < POINTS; i++) {
        if (state.board[i] === null) {
          moves.push({ type: 'place', to: i });
        }
      }
      return moves;
    }

    const phase = getPlayerPhase(state, player);
    const moves = [];

    if (phase === 'flying') {
      const empties = [];
      for (let i = 0; i < POINTS; i++) {
        if (state.board[i] === null) empties.push(i);
      }
      for (let from = 0; from < POINTS; from++) {
        if (state.board[from] !== player) continue;
        for (const to of empties) {
          moves.push({ type: 'move', from, to, isFly: true });
        }
      }
      return moves;
    }

    for (let from = 0; from < POINTS; from++) {
      if (state.board[from] !== player) continue;
      for (const to of ADJACENCY[from]) {
        if (state.board[to] === null) {
          moves.push({ type: 'move', from, to, isFly: false });
        }
      }
    }
    return moves;
  }

  function hasAnyLegalMove(board, inHand, player) {
    if (inHand[player] > 0) {
      for (let i = 0; i < POINTS; i++) {
        if (board[i] === null) return true;
      }
      return false;
    }
    const count = countStonesOnBoard(board, player);
    if (count < 3) return false;
    if (count === 3) {
      for (let i = 0; i < POINTS; i++) {
        if (board[i] === null) return true;
      }
      return false;
    }
    for (let i = 0; i < POINTS; i++) {
      if (board[i] !== player) continue;
      for (const n of ADJACENCY[i]) {
        if (board[n] === null) return true;
      }
    }
    return false;
  }

  function buildPositionKey(board, currentPlayer, inHand, pendingCapture) {
    const b = board.map((v) => v || '.').join('');
    return `${b}|${currentPlayer}|${inHand.X},${inHand.O}|${pendingCapture ? 1 : 0}`;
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
      variant: 'muehle',
      points: POINTS,
      board: Array(POINTS).fill(null),
      inHand: { X: STONES_PER_PLAYER, O: STONES_PER_PLAYER },
      captured: { X: 0, O: 0 },
      pendingCapture: false,
      activeMillLines: [],
      movesWithoutCapture: 0,
      positionCounts: {},
      history: [],
      lastMove: null,
      starterMode,
      startingPlayer,
      currentPlayer: startingPlayer,
      winner: null,
      winningLine: null,
      winReason: null,
      drawReason: null,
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

  function finalizeTurnState(baseState, nextBoard, nextInHand, nextCaptured, moveRecord, formedMills, didCapture) {
    const actor = baseState.currentPlayer;
    const opp = otherPlayer(actor);

    // If a mill was just formed (from place or move) and opponent has stones to remove
    if (formedMills.length > 0 && countStonesOnBoard(nextBoard, opp) > 0) {
      const historyEntry = {
        ...moveRecord,
        prevPendingCapture: baseState.pendingCapture,
        prevActiveMillLines: baseState.activeMillLines,
        prevMovesWithoutCapture: baseState.movesWithoutCapture,
        prevPositionKey: null
      };
      return {
        ok: true,
        state: {
          ...baseState,
          board: nextBoard,
          inHand: nextInHand,
          captured: nextCaptured,
          pendingCapture: true,
          activeMillLines: formedMills,
          history: [...baseState.history, historyEntry],
          lastMove: moveRecord
        }
      };
    }

    // Turn finishes: check win/draw for the upcoming opponent
    const nextPlayer = opp;
    let winner = null;
    let winReason = null;
    let isDraw = false;
    let drawReason = null;

    const oppCount = countStonesOnBoard(nextBoard, opp);
    if (nextInHand[opp] === 0 && oppCount < 3) {
      winner = actor;
      winReason = 'stones';
    } else if (!hasAnyLegalMove(nextBoard, nextInHand, nextPlayer)) {
      winner = actor;
      winReason = 'blocked';
    }

    // Track 50-move no-capture rule & 3-fold repetition once placing phase is complete
    const bothPlaced = nextInHand.X === 0 && nextInHand.O === 0;
    const nextMovesWithoutCapture =
      !bothPlaced || didCapture ? 0 : baseState.movesWithoutCapture + 1;

    const nextPositionCounts = { ...baseState.positionCounts };
    let posKey = null;
    if (!winner && bothPlaced) {
      posKey = buildPositionKey(nextBoard, nextPlayer, nextInHand, false);
      nextPositionCounts[posKey] = (nextPositionCounts[posKey] || 0) + 1;
      if (nextPositionCounts[posKey] >= 3) {
        isDraw = true;
        drawReason = 'repetition';
      } else if (nextMovesWithoutCapture >= MAX_MOVES_WITHOUT_CAPTURE) {
        isDraw = true;
        drawReason = 'no_capture';
      }
    }

    const nextScores = { ...baseState.scores };
    let matchWinner = baseState.matchWinner;
    if (winner) {
      nextScores[winner] += 1;
      const target = MATCH_TARGETS[baseState.mode];
      if (target && nextScores[winner] >= target) {
        matchWinner = winner;
      }
    } else if (isDraw) {
      nextScores.draws += 1;
    }

    const historyEntry = {
      ...moveRecord,
      prevPendingCapture: baseState.pendingCapture,
      prevActiveMillLines: baseState.activeMillLines,
      prevMovesWithoutCapture: baseState.movesWithoutCapture,
      prevPositionKey: posKey
    };

    return {
      ok: true,
      state: {
        ...baseState,
        board: nextBoard,
        inHand: nextInHand,
        captured: nextCaptured,
        pendingCapture: false,
        activeMillLines: didCapture ? [] : formedMills,
        movesWithoutCapture: nextMovesWithoutCapture,
        positionCounts: nextPositionCounts,
        history: [...baseState.history, historyEntry],
        lastMove: moveRecord,
        currentPlayer: winner || isDraw ? actor : nextPlayer,
        winner,
        winningLine: null,
        winReason,
        drawReason,
        timeoutLoser: null,
        isDraw,
        scores: nextScores,
        matchWinner
      }
    };
  }

  function makeMove(state, move) {
    if (!move || typeof move !== 'object') {
      return { ok: false, reason: 'invalid_move', state };
    }
    if (state.winner || state.isDraw || state.matchWinner) {
      return { ok: false, reason: 'round_over', state };
    }

    const player = state.currentPlayer;
    const opp = otherPlayer(player);

    // 1. Capture move (must happen when pendingCapture is true)
    if (state.pendingCapture) {
      if (move.type !== 'remove') {
        return { ok: false, reason: 'capture_required', state };
      }
      const idx = move.index;
      if (!Number.isInteger(idx) || idx < 0 || idx >= POINTS) {
        return { ok: false, reason: 'invalid_index', state };
      }
      const removable = getRemovableIndices(state.board, opp);
      if (!removable.includes(idx)) {
        return { ok: false, reason: 'protected_or_invalid', state };
      }

      const nextBoard = state.board.slice();
      nextBoard[idx] = null;
      const nextInHand = { ...state.inHand };
      const nextCaptured = { ...state.captured, [player]: state.captured[player] + 1 };
      const moveRecord = {
        type: 'remove',
        index: idx,
        player,
        removedPlayer: opp,
        formedMills: []
      };

      return finalizeTurnState(state, nextBoard, nextInHand, nextCaptured, moveRecord, [], true);
    }

    // 2. Placing phase
    if (state.inHand[player] > 0) {
      if (move.type !== 'place') {
        return { ok: false, reason: 'must_place', state };
      }
      const to = move.to;
      if (!Number.isInteger(to) || to < 0 || to >= POINTS) {
        return { ok: false, reason: 'invalid_index', state };
      }
      if (state.board[to] !== null) {
        return { ok: false, reason: 'occupied', state };
      }

      const nextBoard = state.board.slice();
      nextBoard[to] = player;
      const nextInHand = { ...state.inHand, [player]: state.inHand[player] - 1 };
      const nextCaptured = { ...state.captured };
      const formedMills = getMillsForPoint(nextBoard, to, player);
      const moveRecord = {
        type: 'place',
        to,
        player,
        formedMills
      };

      return finalizeTurnState(state, nextBoard, nextInHand, nextCaptured, moveRecord, formedMills, false);
    }

    // 3. Moving / Flying phase
    if (move.type !== 'move') {
      return { ok: false, reason: 'must_move', state };
    }
    const { from, to } = move;
    if (
      !Number.isInteger(from) ||
      !Number.isInteger(to) ||
      from < 0 ||
      from >= POINTS ||
      to < 0 ||
      to >= POINTS ||
      from === to
    ) {
      return { ok: false, reason: 'invalid_index', state };
    }
    if (state.board[from] !== player) {
      return { ok: false, reason: 'not_your_stone', state };
    }
    if (state.board[to] !== null) {
      return { ok: false, reason: 'occupied', state };
    }

    const phase = getPlayerPhase(state, player);
    const isAdjacent = ADJACENCY[from].includes(to);
    if (phase !== 'flying' && !isAdjacent) {
      return { ok: false, reason: 'not_adjacent', state };
    }

    const nextBoard = state.board.slice();
    nextBoard[from] = null;
    nextBoard[to] = player;
    const nextInHand = { ...state.inHand };
    const nextCaptured = { ...state.captured };
    const formedMills = getMillsForPoint(nextBoard, to, player);
    const moveRecord = {
      type: 'move',
      from,
      to,
      isFly: phase === 'flying' && !isAdjacent,
      player,
      formedMills
    };

    return finalizeTurnState(state, nextBoard, nextInHand, nextCaptured, moveRecord, formedMills, false);
  }

  function forfeitByTimeout(state) {
    if (state.winner || state.isDraw || state.matchWinner) {
      return { ok: false, reason: 'round_over', state };
    }

    const loser = state.currentPlayer;
    const winner = otherPlayer(loser);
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
        pendingCapture: false,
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

    const last = state.history[state.history.length - 1];
    const nextHistory = state.history.slice(0, -1);
    const nextBoard = state.board.slice();
    const nextInHand = { ...state.inHand };
    const nextCaptured = { ...state.captured };
    const nextPositionCounts = { ...state.positionCounts };

    if (last.prevPositionKey && nextPositionCounts[last.prevPositionKey]) {
      nextPositionCounts[last.prevPositionKey] -= 1;
      if (nextPositionCounts[last.prevPositionKey] <= 0) {
        delete nextPositionCounts[last.prevPositionKey];
      }
    }

    if (last.type === 'place') {
      nextBoard[last.to] = null;
      nextInHand[last.player] += 1;
    } else if (last.type === 'move') {
      nextBoard[last.to] = null;
      nextBoard[last.from] = last.player;
    } else if (last.type === 'remove') {
      nextBoard[last.index] = last.removedPlayer;
      nextCaptured[last.player] = Math.max(0, nextCaptured[last.player] - 1);
    }

    const prevLastMove = nextHistory.length > 0 ? nextHistory[nextHistory.length - 1] : null;

    return {
      ok: true,
      state: {
        ...state,
        board: nextBoard,
        inHand: nextInHand,
        captured: nextCaptured,
        pendingCapture: Boolean(last.prevPendingCapture),
        activeMillLines: Array.isArray(last.prevActiveMillLines) ? last.prevActiveMillLines : [],
        movesWithoutCapture: last.prevMovesWithoutCapture || 0,
        positionCounts: nextPositionCounts,
        history: nextHistory,
        lastMove: prevLastMove,
        currentPlayer: last.player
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
      board: Array(POINTS).fill(null),
      inHand: { X: STONES_PER_PLAYER, O: STONES_PER_PLAYER },
      captured: { X: 0, O: 0 },
      pendingCapture: false,
      activeMillLines: [],
      movesWithoutCapture: 0,
      positionCounts: {},
      history: [],
      lastMove: null,
      startingPlayer: nextStarter,
      currentPlayer: nextStarter,
      winner: null,
      winningLine: null,
      winReason: null,
      drawReason: null,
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
    POINTS,
    STONES_PER_PLAYER,
    MAX_MOVES_WITHOUT_CAPTURE,
    MATCH_TARGETS,
    DEFAULT_TURN_TIME_SEC,
    COORDS,
    MILLS,
    ADJACENCY,
    MILLS_BY_POINT,
    EDGES,
    otherPlayer,
    countStonesOnBoard,
    getPlayerPhase,
    getMillsForPoint,
    isInMill,
    getAllActiveMills,
    getRemovableIndices,
    getDestinationsForStone,
    getLegalMoves,
    hasAnyLegalMove,
    createGameState,
    makeMove,
    forfeitByTimeout,
    undoMove,
    startNextRound,
    resetMatch
  };
});
