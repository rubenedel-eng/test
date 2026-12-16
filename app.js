(function () {
  const Engine = window.TicTacToeEngine;
  const STORAGE_KEY = 'ttt_local_duel_prefs_v1';

  const LINE_COORDS = {
    '0,1,2': [22, 48, 278, 48],
    '3,4,5': [22, 150, 278, 150],
    '6,7,8': [22, 252, 278, 252],
    '0,3,6': [48, 22, 48, 278],
    '1,4,7': [150, 22, 150, 278],
    '2,5,8': [252, 22, 252, 278],
    '0,4,8': [28, 28, 272, 272],
    '2,4,6': [272, 28, 28, 272]
  };

  const els = {
    board: document.getElementById('board'),
    cells: Array.from(document.querySelectorAll('.cell')),
    winLineSvg: document.getElementById('winLineSvg'),
    winLine: document.getElementById('winLine'),
    statusText: document.getElementById('statusText'),
    roundMeta: document.getElementById('roundMeta'),
    cardX: document.getElementById('cardX'),
    cardO: document.getElementById('cardO'),
    labelX: document.getElementById('labelX'),
    labelO: document.getElementById('labelO'),
    scoreX: document.getElementById('scoreX'),
    scoreO: document.getElementById('scoreO'),
    scoreDraw: document.getElementById('scoreDraw'),
    undoBtn: document.getElementById('undoBtn'),
    nextRoundBtn: document.getElementById('nextRoundBtn'),
    resetMatchBtn: document.getElementById('resetMatchBtn'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    themeIconSun: document.getElementById('themeIconSun'),
    themeIconMoon: document.getElementById('themeIconMoon'),
    soundToggleBtn: document.getElementById('soundToggleBtn'),
    soundIconOn: document.getElementById('soundIconOn'),
    soundIconOff: document.getElementById('soundIconOff'),
    settingsToggleBtn: document.getElementById('settingsToggleBtn'),
    settingsPanel: document.getElementById('settingsPanel'),
    playerXNameInput: document.getElementById('playerXNameInput'),
    playerONameInput: document.getElementById('playerONameInput'),
    matchModeSelect: document.getElementById('matchModeSelect'),
    alternateStarterToggle: document.getElementById('alternateStarterToggle')
  };

  let prefs = loadPrefs();
  let state = Engine.createGameState({
    mode: prefs.mode,
    alternateStarter: prefs.alternateStarter
  });
  let audioCtx = null;

  function loadPrefs() {
    const defaults = {
      nameX: 'Spieler 1',
      nameO: 'Spieler 2',
      mode: 'free',
      alternateStarter: true,
      soundEnabled: true,
      theme: 'dark'
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      return { ...defaults, ...JSON.parse(raw) };
    } catch {
      return defaults;
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
  }

  function getPlayerName(symbol) {
    const raw = symbol === 'X' ? prefs.nameX : prefs.nameO;
    const trimmed = (raw || '').trim();
    return trimmed || (symbol === 'X' ? 'Spieler 1' : 'Spieler 2');
  }

  function playTone(type) {
    if (!prefs.soundEnabled) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const now = audioCtx.currentTime;
      const playNote = (freq, start, duration, gainVal = 0.08, wave = 'sine') => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(gainVal, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + duration);
      };

      if (type === 'X') {
        playNote(440, now, 0.09, 0.07, 'triangle');
      } else if (type === 'O') {
        playNote(554.37, now, 0.09, 0.07, 'triangle');
      } else if (type === 'win') {
        playNote(523.25, now, 0.12, 0.08);
        playNote(659.25, now + 0.09, 0.12, 0.08);
        playNote(783.99, now + 0.18, 0.24, 0.09);
      } else if (type === 'draw') {
        playNote(330, now, 0.12, 0.06);
        playNote(293.66, now + 0.11, 0.18, 0.06);
      }
    } catch {
      // Ignore audio failures
    }
  }

  function createMarkSvg(symbol) {
    if (symbol === 'X') {
      return `
        <svg class="mark mark-x" viewBox="0 0 100 100" aria-hidden="true">
          <line x1="22" y1="22" x2="78" y2="78"></line>
          <line x1="78" y1="22" x2="22" y2="78"></line>
        </svg>
      `;
    }
    return `
      <svg class="mark mark-o" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="31"></circle>
      </svg>
    `;
  }

  function renderBoard() {
    const roundOver = Boolean(state.winner || state.isDraw || state.matchWinner);
    els.board.setAttribute('data-turn', roundOver ? '' : state.currentPlayer);

    els.cells.forEach((cell, idx) => {
      const value = state.board[idx];
      const existingValue = cell.dataset.value || '';

      if (value && existingValue !== value) {
        cell.innerHTML = createMarkSvg(value);
        cell.dataset.value = value;
      } else if (!value && existingValue !== '') {
        cell.innerHTML = '';
        cell.dataset.value = '';
      }

      cell.disabled = Boolean(value) || roundOver;
      cell.dataset.preview = value || roundOver ? '' : state.currentPlayer;

      const isWinCell = state.winningLine ? state.winningLine.includes(idx) : false;
      cell.classList.toggle('win-cell', isWinCell);
    });

    if (state.winningLine) {
      const key = state.winningLine.join(',');
      const coords = LINE_COORDS[key];
      if (coords) {
        els.winLine.setAttribute('x1', coords[0]);
        els.winLine.setAttribute('y1', coords[1]);
        els.winLine.setAttribute('x2', coords[2]);
        els.winLine.setAttribute('y2', coords[3]);
        els.winLineSvg.classList.add('visible');
      }
    } else {
      els.winLineSvg.classList.remove('visible');
    }
  }

  function renderStatusAndScores() {
    const nameX = getPlayerName('X');
    const nameO = getPlayerName('O');

    els.labelX.textContent = nameX;
    els.labelO.textContent = nameO;
    els.scoreX.textContent = state.scores.X;
    els.scoreO.textContent = state.scores.O;
    els.scoreDraw.textContent = state.scores.draws;

    const roundOver = Boolean(state.winner || state.isDraw || state.matchWinner);
    els.cardX.classList.toggle('active', !roundOver && state.currentPlayer === 'X');
    els.cardO.classList.toggle('active', !roundOver && state.currentPlayer === 'O');

    const target = Engine.MATCH_TARGETS[state.mode];
    const modeLabel = target ? ` · Ziel: ${target} Siege` : '';
    els.roundMeta.textContent = `Runde ${state.round}${modeLabel}`;

    if (state.matchWinner) {
      const champ = getPlayerName(state.matchWinner);
      els.statusText.innerHTML = `<span class="turn-dot win"></span><span><strong>${escapeHtml(champ)} (${state.matchWinner})</strong> gewinnt das Match!</span>`;
      els.nextRoundBtn.textContent = 'Neues Match starten';
    } else if (state.winner) {
      const winnerName = getPlayerName(state.winner);
      els.statusText.innerHTML = `<span class="turn-dot win"></span><span><strong>${escapeHtml(winnerName)} (${state.winner})</strong> gewinnt die Runde!</span>`;
      els.nextRoundBtn.textContent = 'Nächste Runde';
    } else if (state.isDraw) {
      els.statusText.innerHTML = `<span class="turn-dot draw"></span><span><strong>Unentschieden!</strong> Keiner gewinnt.</span>`;
      els.nextRoundBtn.textContent = 'Nächste Runde';
    } else {
      const activeName = getPlayerName(state.currentPlayer);
      const dotClass = state.currentPlayer === 'X' ? 'x' : 'o';
      els.statusText.innerHTML = `<span class="turn-dot ${dotClass}"></span><span><strong>${escapeHtml(activeName)} (${state.currentPlayer})</strong> ist am Zug</span>`;
      els.nextRoundBtn.textContent = 'Runde neu starten';
    }

    els.undoBtn.disabled = state.history.length === 0 || roundOver;
  }

  function renderTheme() {
    const isDark = prefs.theme !== 'light';
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    els.themeToggleBtn.setAttribute('aria-pressed', String(isDark));
    els.themeIconSun.classList.toggle('hidden', !isDark);
    els.themeIconMoon.classList.toggle('hidden', isDark);
  }

  function renderSoundToggle() {
    els.soundToggleBtn.setAttribute('aria-pressed', String(prefs.soundEnabled));
    els.soundIconOn.classList.toggle('hidden', !prefs.soundEnabled);
    els.soundIconOff.classList.toggle('hidden', prefs.soundEnabled);
  }

  function render() {
    renderTheme();
    renderBoard();
    renderStatusAndScores();
    renderSoundToggle();
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function handleCellClick(index) {
    const movingPlayer = state.currentPlayer;
    const result = Engine.makeMove(state, index);
    if (!result.ok) return;

    state = result.state;
    if (state.winner) {
      playTone('win');
    } else if (state.isDraw) {
      playTone('draw');
    } else {
      playTone(movingPlayer);
    }
    render();
  }

  function bindEvents() {
    els.playerXNameInput.value = prefs.nameX;
    els.playerONameInput.value = prefs.nameO;
    els.matchModeSelect.value = prefs.mode;
    els.alternateStarterToggle.checked = prefs.alternateStarter;

    els.cells.forEach((cell) => {
      cell.addEventListener('click', () => {
        const idx = Number(cell.dataset.index);
        handleCellClick(idx);
      });
    });

    els.undoBtn.addEventListener('click', () => {
      const res = Engine.undoMove(state);
      if (res.ok) {
        state = res.state;
        render();
      }
    });

    els.nextRoundBtn.addEventListener('click', () => {
      state = Engine.startNextRound(state);
      render();
    });

    els.resetMatchBtn.addEventListener('click', () => {
      state = Engine.resetMatch(state);
      render();
    });

    els.themeToggleBtn.addEventListener('click', () => {
      prefs.theme = prefs.theme === 'light' ? 'dark' : 'light';
      savePrefs();
      renderTheme();
    });

    els.soundToggleBtn.addEventListener('click', () => {
      prefs.soundEnabled = !prefs.soundEnabled;
      savePrefs();
      renderSoundToggle();
    });

    els.settingsToggleBtn.addEventListener('click', () => {
      const isHidden = els.settingsPanel.classList.toggle('hidden');
      els.settingsToggleBtn.setAttribute('aria-expanded', String(!isHidden));
    });

    els.playerXNameInput.addEventListener('input', (e) => {
      prefs.nameX = e.target.value;
      savePrefs();
      renderStatusAndScores();
    });

    els.playerONameInput.addEventListener('input', (e) => {
      prefs.nameO = e.target.value;
      savePrefs();
      renderStatusAndScores();
    });

    els.matchModeSelect.addEventListener('change', (e) => {
      prefs.mode = e.target.value;
      savePrefs();
      state = Engine.createGameState({
        mode: prefs.mode,
        alternateStarter: prefs.alternateStarter
      });
      render();
    });

    els.alternateStarterToggle.addEventListener('change', (e) => {
      prefs.alternateStarter = e.target.checked;
      savePrefs();
      state = { ...state, alternateStarter: prefs.alternateStarter };
      render();
    });

    document.addEventListener('keydown', (e) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        return;
      }
      if (e.key >= '1' && e.key <= '9') {
        handleCellClick(Number(e.key) - 1);
      } else if (e.code === 'Space' && (state.winner || state.isDraw || state.matchWinner)) {
        e.preventDefault();
        state = Engine.startNextRound(state);
        render();
      } else if ((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        const res = Engine.undoMove(state);
        if (res.ok) {
          state = res.state;
          render();
        }
      }
    });
  }

  bindEvents();
  render();
})();
