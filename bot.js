(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(
      require('./game.js'),
      require('./ultimate.js'),
      require('./connect4.js'),
      require('./muehle.js')
    );
  } else {
    root.TicTacToeBot = factory(
      root.TicTacToeEngine,
      root.UltimateTicTacToeEngine,
      root.Connect4Engine,
      root.MuehleEngine
    );
  }
})(typeof self !== 'undefined' ? self : this, function (ClassicEngine, UltimateEngine, Connect4Engine, MuehleEngine) {
  const DIFFICULTIES = ['easy', 'medium', 'hard'];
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
  const POS_WEIGHTS = [3, 1, 3, 1, 5, 1, 3, 1, 3];

  function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function normalizeDifficulty(diff) {
    return DIFFICULTIES.includes(diff) ? diff : 'medium';
  }

  // ==================== CLASSIC 3x3 BOT ====================

  function getClassicLegalMoves(board) {
    const moves = [];
    for (let i = 0; i < 9; i++) {
      if (board[i] === null) moves.push(i);
    }
    return moves;
  }

  function findClassicImmediateWin(board, symbol) {
    for (const [a, b, c] of WINNING_LINES) {
      const cells = [board[a], board[b], board[c]];
      const symCount = cells.filter((v) => v === symbol).length;
      const nullIdx = cells.indexOf(null);
      if (symCount === 2 && nullIdx !== -1) {
        return [a, b, c][nullIdx];
      }
    }
    return null;
  }

  function classicMinimax(board, current, botSymbol, depth, maxDepth, alpha, beta) {
    const ev = ClassicEngine.evaluateBoard(board);
    if (ev.winner === botSymbol) return 100 - depth;
    if (ev.winner && ev.winner !== botSymbol) return depth - 100;
    if (ev.isDraw || depth >= maxDepth) return 0;

    const maximizing = current === botSymbol;
    const next = current === 'X' ? 'O' : 'X';
    let best = maximizing ? -Infinity : Infinity;

    for (let i = 0; i < 9; i++) {
      if (board[i] !== null) continue;
      board[i] = current;
      const score = classicMinimax(board, next, botSymbol, depth + 1, maxDepth, alpha, beta);
      board[i] = null;

      if (maximizing) {
        if (score > best) best = score;
        if (best > alpha) alpha = best;
      } else {
        if (score < best) best = score;
        if (best < beta) beta = best;
      }
      if (beta <= alpha) break;
    }

    return best;
  }

  function chooseClassicMove(state, difficulty = 'medium') {
    const diff = normalizeDifficulty(difficulty);
    const legal = getClassicLegalMoves(state.board);
    if (legal.length === 0 || state.winner || state.isDraw || state.matchWinner) {
      return null;
    }

    const botSymbol = state.currentPlayer;
    const oppSymbol = botSymbol === 'X' ? 'O' : 'X';

    if (diff === 'easy') {
      // Occasionally spot an immediate win or block, otherwise play casually
      const winMove = findClassicImmediateWin(state.board, botSymbol);
      if (winMove !== null && Math.random() < 0.35) return winMove;
      const blockMove = findClassicImmediateWin(state.board, oppSymbol);
      if (blockMove !== null && Math.random() < 0.25) return blockMove;
      return pickRandom(legal);
    }

    if (diff === 'medium') {
      const winMove = findClassicImmediateWin(state.board, botSymbol);
      if (winMove !== null) return winMove;
      const blockMove = findClassicImmediateWin(state.board, oppSymbol);
      if (blockMove !== null) return blockMove;

      // 30% chance to pick a solid positional/random move so medium stays beatable
      if (Math.random() < 0.3) {
        return pickRandom(legal);
      }

      const boardCopy = state.board.slice();
      const scored = legal.map((idx) => {
        boardCopy[idx] = botSymbol;
        const score = classicMinimax(boardCopy, oppSymbol, botSymbol, 1, 3, -Infinity, Infinity);
        boardCopy[idx] = null;
        return { idx, score: score + POS_WEIGHTS[idx] * 0.5 };
      });
      scored.sort((a, b) => b.score - a.score);
      const topScore = scored[0].score;
      const best = scored.filter((m) => m.score >= topScore - 1.5);
      return pickRandom(best).idx;
    }

    // Hard: full-depth unbeatable minimax with alpha-beta pruning
    // Fast opening book on empty board (center or corners are optimal)
    if (legal.length === 9) {
      return pickRandom([0, 2, 4, 6, 8]);
    }

    const boardCopy = state.board.slice();
    let bestScore = -Infinity;
    let bestMoves = [];

    for (const idx of legal) {
      boardCopy[idx] = botSymbol;
      const score = classicMinimax(boardCopy, oppSymbol, botSymbol, 1, 9, -Infinity, Infinity);
      boardCopy[idx] = null;

      if (score > bestScore) {
        bestScore = score;
        bestMoves = [idx];
      } else if (score === bestScore) {
        bestMoves.push(idx);
      }
    }

    return pickRandom(bestMoves);
  }

  // ==================== ULTIMATE 9x9 BOT ====================

  function getUltimateLegalMoves(state) {
    if (state.winner || state.isDraw || state.matchWinner) return [];
    const moves = [];
    const targetBoards =
      state.activeBoard !== null && state.microWinners[state.activeBoard] === null
        ? [state.activeBoard]
        : [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((b) => state.microWinners[b] === null);

    for (const b of targetBoards) {
      const cells = state.boards[b];
      for (let c = 0; c < 9; c++) {
        if (cells[c] === null) {
          moves.push({ boardIndex: b, cellIndex: c });
        }
      }
    }
    return moves;
  }

  function hasImmediateMicroWin(cells, symbol) {
    for (const [a, b, c] of WINNING_LINES) {
      const sCount =
        (cells[a] === symbol ? 1 : 0) +
        (cells[b] === symbol ? 1 : 0) +
        (cells[c] === symbol ? 1 : 0);
      const emptyCount =
        (cells[a] === null ? 1 : 0) +
        (cells[b] === null ? 1 : 0) +
        (cells[c] === null ? 1 : 0);
      if (sCount === 2 && emptyCount === 1) return true;
    }
    return false;
  }

  function evaluateMicroThreat(cells, botSymbol, oppSymbol) {
    let score = 0;
    for (const [a, b, c] of WINNING_LINES) {
      let botC = 0;
      let oppC = 0;
      if (cells[a] === botSymbol) botC++;
      else if (cells[a] === oppSymbol) oppC++;
      if (cells[b] === botSymbol) botC++;
      else if (cells[b] === oppSymbol) oppC++;
      if (cells[c] === botSymbol) botC++;
      else if (cells[c] === oppSymbol) oppC++;

      if (botC === 2 && oppC === 0) score += 12;
      else if (oppC === 2 && botC === 0) score -= 12;
      else if (botC === 1 && oppC === 0) score += 1.5;
      else if (oppC === 1 && botC === 0) score -= 1.5;
    }
    if (cells[4] === botSymbol) score += 3;
    else if (cells[4] === oppSymbol) score -= 3;
    return score;
  }

  function evaluateUltimateState(state, botSymbol) {
    const oppSymbol = botSymbol === 'X' ? 'O' : 'X';
    if (state.winner === botSymbol) return 100000;
    if (state.winner === oppSymbol) return -100000;
    if (state.isDraw) return 0;

    let score = 0;
    const mw = state.microWinners;

    // 1. Macro-board lines (high value for 2-in-a-row on open macro lines)
    for (const [a, b, c] of WINNING_LINES) {
      const vals = [mw[a], mw[b], mw[c]];
      if (vals.includes('D')) continue;
      let botC = 0;
      let oppC = 0;
      for (const v of vals) {
        if (v === botSymbol) botC++;
        else if (v === oppSymbol) oppC++;
      }
      if (botC > 0 && oppC > 0) continue;
      if (botC === 2) score += 260;
      else if (oppC === 2) score -= 280;
      else if (botC === 1) score += 28;
      else if (oppC === 1) score -= 28;
    }

    // 2. Individual micro-board ownership + threats inside open micro-boards
    for (let b = 0; b < 9; b++) {
      const w = mw[b];
      const weight = POS_WEIGHTS[b];
      if (w === botSymbol) {
        score += 95 + weight * 14;
      } else if (w === oppSymbol) {
        score -= 95 + weight * 14;
      } else if (w === null) {
        score += evaluateMicroThreat(state.boards[b], botSymbol, oppSymbol) * (1 + weight * 0.14);
      }
    }

    // 3. Free-choice & tactical target penalties/bonuses
    const active = state.activeBoard;
    if (active === null) {
      // Whoever has free choice right now gains a big tactical advantage
      score += state.currentPlayer === botSymbol ? 55 : -65;
    } else if (mw[active] === null) {
      // Sending the opponent directly into a micro-board where they have an immediate win is costly
      if (state.currentPlayer === oppSymbol && hasImmediateMicroWin(state.boards[active], oppSymbol)) {
        score -= 60;
      } else if (state.currentPlayer === botSymbol && hasImmediateMicroWin(state.boards[active], botSymbol)) {
        score += 50;
      }
    }

    return score;
  }

  function scoreUltimateMoveQuick(state, move, botSymbol) {
    const oppSymbol = botSymbol === 'X' ? 'O' : 'X';
    const bCells = state.boards[move.boardIndex];
    let prio = POS_WEIGHTS[move.cellIndex] * 2 + POS_WEIGHTS[move.boardIndex];

    // Check if move wins this micro-board or blocks opponent win in this micro-board
    const prev = bCells[move.cellIndex];
    bCells[move.cellIndex] = state.currentPlayer;
    const winsMicro = UltimateEngine.evaluateMicroBoard(bCells).status === state.currentPlayer;
    bCells[move.cellIndex] = state.currentPlayer === 'X' ? 'O' : 'X';
    const blocksMicro = UltimateEngine.evaluateMicroBoard(bCells).status !== null;
    bCells[move.cellIndex] = prev;

    if (winsMicro) prio += 80;
    if (blocksMicro) prio += 45;

    // Penalize sending opponent to a locked board (grants free choice)
    if (state.microWinners[move.cellIndex] !== null || (winsMicro && move.cellIndex === move.boardIndex)) {
      prio -= 35;
    } else {
      // Penalize sending opponent into a board where they can immediately win
      const targetBoard = state.boards[move.cellIndex];
      const nextPlayer = state.currentPlayer === 'X' ? 'O' : 'X';
      if (hasImmediateMicroWin(targetBoard, nextPlayer)) {
        prio -= 30;
      }
    }

    return prio;
  }

  function ultimateAlphaBeta(state, botSymbol, depth, alpha, beta, ctx) {
    if (
      depth === 0 ||
      state.winner ||
      state.isDraw ||
      state.matchWinner ||
      Date.now() >= ctx.deadline
    ) {
      const base = evaluateUltimateState(state, botSymbol);
      if (state.winner === botSymbol) return base + depth * 100;
      if (state.winner && state.winner !== botSymbol) return base - depth * 100;
      return base;
    }

    let legal = getUltimateLegalMoves(state);
    if (legal.length === 0) return evaluateUltimateState(state, botSymbol);

    // Order moves for sharper alpha-beta cutoffs and cap wide free-choice branches
    legal.sort(
      (a, b) => scoreUltimateMoveQuick(state, b, botSymbol) - scoreUltimateMoveQuick(state, a, botSymbol)
    );
    if (legal.length > ctx.maxBranch) {
      legal = legal.slice(0, ctx.maxBranch);
    }

    const maximizing = state.currentPlayer === botSymbol;
    let best = maximizing ? -Infinity : Infinity;

    for (const move of legal) {
      if (Date.now() >= ctx.deadline) break;
      const res = UltimateEngine.makeMove(state, move.boardIndex, move.cellIndex);
      if (!res.ok) continue;
      const val = ultimateAlphaBeta(res.state, botSymbol, depth - 1, alpha, beta, ctx);

      if (maximizing) {
        if (val > best) best = val;
        if (best > alpha) alpha = best;
      } else {
        if (val < best) best = val;
        if (best < beta) beta = best;
      }
      if (beta <= alpha) break;
    }

    return best === Infinity || best === -Infinity ? evaluateUltimateState(state, botSymbol) : best;
  }

  function chooseUltimateMove(state, difficulty = 'medium') {
    const diff = normalizeDifficulty(difficulty);
    const legal = getUltimateLegalMoves(state);
    if (legal.length === 0) return null;

    const botSymbol = state.currentPlayer;

    if (diff === 'easy') {
      // Mostly random; 30% chance to pick a locally strong move
      if (Math.random() < 0.3) {
        const sorted = legal
          .slice()
          .sort(
            (a, b) =>
              scoreUltimateMoveQuick(state, b, botSymbol) -
              scoreUltimateMoveQuick(state, a, botSymbol)
          );
        return sorted[0];
      }
      return pickRandom(legal);
    }

    // Immediate opening move optimization on completely empty 9x9 board
    if (legal.length === 81 && diff === 'hard') {
      return { boardIndex: 4, cellIndex: 4 };
    }

    const searchDepth = diff === 'hard' ? (legal.length > 18 ? 3 : 4) : 2;
    const maxBranch = diff === 'hard' ? 14 : 10;
    const budgetMs = diff === 'hard' ? 160 : 60;
    const ctx = { deadline: Date.now() + budgetMs, maxBranch };

    const ordered = legal
      .slice()
      .sort(
        (a, b) =>
          scoreUltimateMoveQuick(state, b, botSymbol) -
          scoreUltimateMoveQuick(state, a, botSymbol)
      );
    const candidates = ordered.length > 18 ? ordered.slice(0, 18) : ordered;

    const scored = [];
    for (const move of candidates) {
      const res = UltimateEngine.makeMove(state, move.boardIndex, move.cellIndex);
      if (!res.ok) continue;
      // Instant macro win shortcut
      if (res.state.winner === botSymbol) {
        return move;
      }
      const val = ultimateAlphaBeta(res.state, botSymbol, searchDepth - 1, -Infinity, Infinity, ctx);
      scored.push({ move, val });
      if (Date.now() >= ctx.deadline) break;
    }

    if (scored.length === 0) return candidates[0];
    scored.sort((a, b) => b.val - a.val);

    if (diff === 'medium' && scored.length >= 2) {
      // Pick among top 2 moves if close, adding natural variety
      const top = scored[0].val;
      const near = scored.filter((s) => s.val >= top - 25).slice(0, 3);
      return pickRandom(near).move;
    }

    const bestVal = scored[0].val;
    const tied = scored.filter((s) => s.val >= bestVal - 2);
    return pickRandom(tied).move;
  }

  // ==================== CONNECT 4 (7x6) BOT ====================

  const C4_COL_ORDER = [3, 2, 4, 1, 5, 0, 6];

  function getConnect4LegalCols(board) {
    const cols = [];
    for (const col of C4_COL_ORDER) {
      if (Connect4Engine && Connect4Engine.getDropRow(board, col) !== -1) {
        cols.push(col);
      }
    }
    return cols;
  }

  function findConnect4ImmediateWin(board, symbol) {
    if (!Connect4Engine) return null;
    for (const col of C4_COL_ORDER) {
      const row = Connect4Engine.getDropRow(board, col);
      if (row === -1) continue;
      const idx = Connect4Engine.toIndex(row, col);
      board[idx] = symbol;
      const ev = Connect4Engine.evaluateBoard(board);
      board[idx] = null;
      if (ev.winner === symbol) return col;
    }
    return null;
  }

  function scoreC4Window(a, b, c, d, botSymbol, oppSymbol) {
    let botC = 0;
    let oppC = 0;
    if (a === botSymbol) botC++;
    else if (a === oppSymbol) oppC++;
    if (b === botSymbol) botC++;
    else if (b === oppSymbol) oppC++;
    if (c === botSymbol) botC++;
    else if (c === oppSymbol) oppC++;
    if (d === botSymbol) botC++;
    else if (d === oppSymbol) oppC++;

    if (botC > 0 && oppC > 0) return 0;
    if (botC === 4) return 100000;
    if (oppC === 4) return -100000;
    if (botC === 3) return 12;
    if (oppC === 3) return -14;
    if (botC === 2) return 3;
    if (oppC === 2) return -3;
    return 0;
  }

  function evaluateConnect4Board(board, botSymbol) {
    const oppSymbol = botSymbol === 'X' ? 'O' : 'X';
    const ROWS = Connect4Engine.ROWS;
    const COLS = Connect4Engine.COLS;
    let score = 0;

    // Favor center and inner columns for stronger multi-directional threats
    for (let r = 0; r < ROWS; r++) {
      const center = board[r * COLS + 3];
      if (center === botSymbol) score += 6;
      else if (center === oppSymbol) score -= 6;
      for (const c of [2, 4]) {
        const v = board[r * COLS + c];
        if (v === botSymbol) score += 2.5;
        else if (v === oppSymbol) score -= 2.5;
      }
    }

    // Horizontal windows
    for (let r = 0; r < ROWS; r++) {
      const base = r * COLS;
      for (let c = 0; c <= COLS - 4; c++) {
        score += scoreC4Window(
          board[base + c],
          board[base + c + 1],
          board[base + c + 2],
          board[base + c + 3],
          botSymbol,
          oppSymbol
        );
      }
    }

    // Vertical windows
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r <= ROWS - 4; r++) {
        score += scoreC4Window(
          board[r * COLS + c],
          board[(r + 1) * COLS + c],
          board[(r + 2) * COLS + c],
          board[(r + 3) * COLS + c],
          botSymbol,
          oppSymbol
        );
      }
    }

    // Diagonal down-right (\)
    for (let r = 0; r <= ROWS - 4; r++) {
      for (let c = 0; c <= COLS - 4; c++) {
        score += scoreC4Window(
          board[r * COLS + c],
          board[(r + 1) * COLS + (c + 1)],
          board[(r + 2) * COLS + (c + 2)],
          board[(r + 3) * COLS + (c + 3)],
          botSymbol,
          oppSymbol
        );
      }
    }

    // Diagonal up-right (/)
    for (let r = 3; r < ROWS; r++) {
      for (let c = 0; c <= COLS - 4; c++) {
        score += scoreC4Window(
          board[r * COLS + c],
          board[(r - 1) * COLS + (c + 1)],
          board[(r - 2) * COLS + (c + 2)],
          board[(r - 3) * COLS + (c + 3)],
          botSymbol,
          oppSymbol
        );
      }
    }

    return score;
  }

  function connect4AlphaBeta(board, current, botSymbol, depth, alpha, beta, ctx) {
    const ev = Connect4Engine.evaluateBoard(board);
    if (ev.winner === botSymbol) return 100000 + depth * 100;
    if (ev.winner && ev.winner !== botSymbol) return -100000 - depth * 100;
    if (ev.isDraw) return 0;
    if (depth === 0 || Date.now() >= ctx.deadline) {
      return evaluateConnect4Board(board, botSymbol);
    }

    const legal = getConnect4LegalCols(board);
    if (legal.length === 0) return 0;

    const maximizing = current === botSymbol;
    const next = current === 'X' ? 'O' : 'X';
    let best = maximizing ? -Infinity : Infinity;

    for (const col of legal) {
      if (Date.now() >= ctx.deadline) break;
      const row = Connect4Engine.getDropRow(board, col);
      const idx = Connect4Engine.toIndex(row, col);
      board[idx] = current;
      const val = connect4AlphaBeta(board, next, botSymbol, depth - 1, alpha, beta, ctx);
      board[idx] = null;

      if (maximizing) {
        if (val > best) best = val;
        if (best > alpha) alpha = best;
      } else {
        if (val < best) best = val;
        if (best < beta) beta = best;
      }
      if (beta <= alpha) break;
    }

    return best === Infinity || best === -Infinity
      ? evaluateConnect4Board(board, botSymbol)
      : best;
  }

  function chooseConnect4Move(state, difficulty = 'medium') {
    if (!Connect4Engine || !state || state.winner || state.isDraw || state.matchWinner) {
      return null;
    }
    const diff = normalizeDifficulty(difficulty);
    const boardCopy = state.board.slice();
    const legal = getConnect4LegalCols(boardCopy);
    if (legal.length === 0) return null;

    const botSymbol = state.currentPlayer;
    const oppSymbol = botSymbol === 'X' ? 'O' : 'X';

    if (diff === 'easy') {
      const winCol = findConnect4ImmediateWin(boardCopy, botSymbol);
      if (winCol !== null && Math.random() < 0.35) return winCol;
      const blockCol = findConnect4ImmediateWin(boardCopy, oppSymbol);
      if (blockCol !== null && Math.random() < 0.25) return blockCol;
      return pickRandom(legal);
    }

    const winCol = findConnect4ImmediateWin(boardCopy, botSymbol);
    if (winCol !== null) return winCol;
    const blockCol = findConnect4ImmediateWin(boardCopy, oppSymbol);
    if (blockCol !== null) return blockCol;

    if (diff === 'medium' && Math.random() < 0.2) {
      return pickRandom(legal);
    }

    if (state.history.length === 0 && diff === 'hard') {
      return 3;
    }

    const searchDepth = diff === 'hard' ? 5 : 3;
    const budgetMs = diff === 'hard' ? 220 : 80;
    const ctx = { deadline: Date.now() + budgetMs };
    const scored = [];

    for (const col of legal) {
      const row = Connect4Engine.getDropRow(boardCopy, col);
      const idx = Connect4Engine.toIndex(row, col);
      boardCopy[idx] = botSymbol;
      const val = connect4AlphaBeta(
        boardCopy,
        oppSymbol,
        botSymbol,
        searchDepth - 1,
        -Infinity,
        Infinity,
        ctx
      );
      boardCopy[idx] = null;
      scored.push({ col, val });
      if (Date.now() >= ctx.deadline) break;
    }

    if (scored.length === 0) return legal[0];
    scored.sort((a, b) => b.val - a.val);

    if (diff === 'medium' && scored.length >= 2) {
      const top = scored[0].val;
      const near = scored.filter((s) => s.val >= top - 12).slice(0, 3);
      return pickRandom(near).col;
    }

    const bestVal = scored[0].val;
    const tied = scored.filter((s) => s.val >= bestVal - 0.5);
    return pickRandom(tied).col;
  }

  // ==================== MÜHLE (NINE MEN'S MORRIS) BOT ====================

  function evaluateMuehleState(state, botSymbol) {
    if (!MuehleEngine) return 0;
    const oppSymbol = botSymbol === 'X' ? 'O' : 'X';
    if (state.winner === botSymbol) return 100000;
    if (state.winner === oppSymbol) return -100000;
    if (state.isDraw) return 0;

    const board = state.board;
    let score = 0;

    // 1. Stone count advantage (on board + in hand)
    const botBoard = MuehleEngine.countStonesOnBoard(board, botSymbol);
    const oppBoard = MuehleEngine.countStonesOnBoard(board, oppSymbol);
    const botTotal = botBoard + state.inHand[botSymbol];
    const oppTotal = oppBoard + state.inHand[oppSymbol];
    score += (botTotal - oppTotal) * 52;

    // 2. Mills and open 2-in-a-row threats
    for (const [a, b, c] of MuehleEngine.MILLS) {
      let botC = 0;
      let oppC = 0;
      if (board[a] === botSymbol) botC++;
      else if (board[a] === oppSymbol) oppC++;
      if (board[b] === botSymbol) botC++;
      else if (board[b] === oppSymbol) oppC++;
      if (board[c] === botSymbol) botC++;
      else if (board[c] === oppSymbol) oppC++;

      if (botC === 3) score += 32;
      else if (oppC === 3) score -= 32;
      else if (botC === 2 && oppC === 0) score += 14;
      else if (oppC === 2 && botC === 0) score -= 15;
    }

    // 3. Intersection control & mobility (empty adjacent points)
    for (let i = 0; i < MuehleEngine.POINTS; i++) {
      const owner = board[i];
      if (!owner) continue;
      const deg = MuehleEngine.ADJACENCY[i].length;
      let freeNeighbors = 0;
      for (const n of MuehleEngine.ADJACENCY[i]) {
        if (board[n] === null) freeNeighbors++;
      }
      const posVal = (deg === 4 ? 7 : deg === 3 ? 3 : 1) + freeNeighbors * 2.5;
      if (owner === botSymbol) score += posVal;
      else score -= posVal;
    }

    // 4. Pending capture bonus
    if (state.pendingCapture) {
      score += state.currentPlayer === botSymbol ? 42 : -42;
    }

    return score;
  }

  function scoreMuehleMoveQuick(state, move) {
    const actor = state.currentPlayer;
    const opp = MuehleEngine.otherPlayer(actor);
    let prio = 0;

    if (move.type === 'remove') {
      const idx = move.index;
      prio += MuehleEngine.ADJACENCY[idx].length * 5;
      // Prefer capturing opponent stone that threatens a mill (part of a 2-in-a-row)
      for (const line of MuehleEngine.MILLS_BY_POINT[idx]) {
        let oppC = 0;
        let emptyC = 0;
        for (const p of line) {
          if (state.board[p] === opp) oppC++;
          else if (state.board[p] === null) emptyC++;
        }
        if (oppC === 2 && emptyC === 1) prio += 65;
      }
      return prio;
    }

    const to = move.to;
    prio += MuehleEngine.ADJACENCY[to].length * 4;

    // Check if move completes a mill or blocks an opponent's 2-in-a-row
    for (const line of MuehleEngine.MILLS_BY_POINT[to]) {
      let ownC = 0;
      let oppC = 0;
      for (const p of line) {
        if (p === to) continue;
        if (move.type === 'move' && p === move.from) continue;
        if (state.board[p] === actor) ownC++;
        else if (state.board[p] === opp) oppC++;
      }
      if (ownC === 2) prio += 130;
      else if (oppC === 2) prio += 75;
      else if (ownC === 1 && oppC === 0) prio += 14;
    }

    return prio;
  }

  function muehleAlphaBeta(state, botSymbol, depth, alpha, beta, ctx) {
    if (
      depth === 0 ||
      state.winner ||
      state.isDraw ||
      state.matchWinner ||
      Date.now() >= ctx.deadline
    ) {
      const base = evaluateMuehleState(state, botSymbol);
      if (state.winner === botSymbol) return base + depth * 100;
      if (state.winner && state.winner !== botSymbol) return base - depth * 100;
      return base;
    }

    let legal = MuehleEngine.getLegalMoves(state);
    if (legal.length === 0) return evaluateMuehleState(state, botSymbol);

    legal.sort((a, b) => scoreMuehleMoveQuick(state, b) - scoreMuehleMoveQuick(state, a));
    if (legal.length > ctx.maxBranch) {
      legal = legal.slice(0, ctx.maxBranch);
    }

    const maximizing = state.currentPlayer === botSymbol;
    let best = maximizing ? -Infinity : Infinity;

    for (const move of legal) {
      if (Date.now() >= ctx.deadline) break;
      const res = MuehleEngine.makeMove(state, move);
      if (!res.ok) continue;
      // Do not burn depth when continuing with immediate capture after forming a mill
      const nextDepth = res.state.pendingCapture ? depth : depth - 1;
      const val = muehleAlphaBeta(res.state, botSymbol, nextDepth, alpha, beta, ctx);

      if (maximizing) {
        if (val > best) best = val;
        if (best > alpha) alpha = best;
      } else {
        if (val < best) best = val;
        if (best < beta) beta = best;
      }
      if (beta <= alpha) break;
    }

    return best === Infinity || best === -Infinity
      ? evaluateMuehleState(state, botSymbol)
      : best;
  }

  function chooseMuehleMove(state, difficulty = 'medium') {
    if (!MuehleEngine || !state || state.winner || state.isDraw || state.matchWinner) {
      return null;
    }
    const diff = normalizeDifficulty(difficulty);
    const legal = MuehleEngine.getLegalMoves(state);
    if (legal.length === 0) return null;
    if (legal.length === 1) return legal[0];

    const botSymbol = state.currentPlayer;

    if (diff === 'easy') {
      if (Math.random() < 0.3) {
        const sorted = legal
          .slice()
          .sort((a, b) => scoreMuehleMoveQuick(state, b) - scoreMuehleMoveQuick(state, a));
        return sorted[0];
      }
      return pickRandom(legal);
    }

    const ordered = legal
      .slice()
      .sort((a, b) => scoreMuehleMoveQuick(state, b) - scoreMuehleMoveQuick(state, a));

    const searchDepth = diff === 'hard' ? (legal.length <= 12 ? 3 : 2) : 2;
    const maxBranch = diff === 'hard' ? 14 : 9;
    const budgetMs = diff === 'hard' ? 180 : 65;
    const ctx = { deadline: Date.now() + budgetMs, maxBranch };
    const candidates = ordered.length > 18 ? ordered.slice(0, 18) : ordered;

    const scored = [];
    for (const move of candidates) {
      const res = MuehleEngine.makeMove(state, move);
      if (!res.ok) continue;
      if (res.state.winner === botSymbol) return move;
      const nextDepth = res.state.pendingCapture ? searchDepth : searchDepth - 1;
      const val = muehleAlphaBeta(res.state, botSymbol, nextDepth, -Infinity, Infinity, ctx);
      scored.push({ move, val });
      if (Date.now() >= ctx.deadline) break;
    }

    if (scored.length === 0) return candidates[0];
    scored.sort((a, b) => b.val - a.val);

    if (diff === 'medium' && scored.length >= 2) {
      const top = scored[0].val;
      const near = scored.filter((s) => s.val >= top - 16).slice(0, 3);
      return pickRandom(near).move;
    }

    const bestVal = scored[0].val;
    const tied = scored.filter((s) => s.val >= bestVal - 1.5);
    return pickRandom(tied).move;
  }

  function chooseMove(state, difficulty = 'medium') {
    if (!state || state.winner || state.isDraw || state.matchWinner) return null;
    if (state.variant === 'ultimate') {
      return chooseUltimateMove(state, difficulty);
    }
    if (state.variant === 'connect4') {
      return chooseConnect4Move(state, difficulty);
    }
    if (state.variant === 'muehle') {
      return chooseMuehleMove(state, difficulty);
    }
    return chooseClassicMove(state, difficulty);
  }

  return {
    DIFFICULTIES,
    chooseClassicMove,
    chooseUltimateMove,
    chooseConnect4Move,
    chooseMuehleMove,
    chooseMove,
    evaluateUltimateState,
    evaluateConnect4Board,
    evaluateMuehleState
  };
});
