(function () {
  const Engine = window.TicTacToeEngine;
  const Online = window.TicTacToeOnline;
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
    backToMenuBtn: document.getElementById('backToMenuBtn'),
    headerSubtitle: document.getElementById('headerSubtitle'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    themeIconSun: document.getElementById('themeIconSun'),
    themeIconMoon: document.getElementById('themeIconMoon'),
    soundToggleBtn: document.getElementById('soundToggleBtn'),
    soundIconOn: document.getElementById('soundIconOn'),
    soundIconOff: document.getElementById('soundIconOff'),
    settingsToggleBtn: document.getElementById('settingsToggleBtn'),

    startMenuView: document.getElementById('startMenuView'),
    chooseLocalBtn: document.getElementById('chooseLocalBtn'),
    chooseOnlineBtn: document.getElementById('chooseOnlineBtn'),

    onlineLobbyView: document.getElementById('onlineLobbyView'),
    onlineNameInput: document.getElementById('onlineNameInput'),
    lobbySetupPanels: document.getElementById('lobbySetupPanels'),
    onlineMatchModeSelect: document.getElementById('onlineMatchModeSelect'),
    onlineAlternateStarterToggle: document.getElementById('onlineAlternateStarterToggle'),
    createRoomBtn: document.getElementById('createRoomBtn'),
    joinRoomForm: document.getElementById('joinRoomForm'),
    joinRoomCodeInput: document.getElementById('joinRoomCodeInput'),
    joinRoomBtn: document.getElementById('joinRoomBtn'),
    lobbyErrorText: document.getElementById('lobbyErrorText'),
    onlineWaitingBox: document.getElementById('onlineWaitingBox'),
    onlineLobbyStatus: document.getElementById('onlineLobbyStatus'),
    roomCodeSection: document.getElementById('roomCodeSection'),
    roomCodeDisplay: document.getElementById('roomCodeDisplay'),
    copyCodeBtn: document.getElementById('copyCodeBtn'),
    copyInviteBtn: document.getElementById('copyInviteBtn'),
    cancelOnlineBtn: document.getElementById('cancelOnlineBtn'),

    gameView: document.getElementById('gameView'),
    onlineGameBanner: document.getElementById('onlineGameBanner'),
    onlineConnDot: document.getElementById('onlineConnDot'),
    onlineConnLabel: document.getElementById('onlineConnLabel'),
    copyGameInviteBtn: document.getElementById('copyGameInviteBtn'),

    settingsPanel: document.getElementById('settingsPanel'),
    playerXNameInput: document.getElementById('playerXNameInput'),
    playerONameInput: document.getElementById('playerONameInput'),
    matchModeSelect: document.getElementById('matchModeSelect'),
    alternateStarterToggle: document.getElementById('alternateStarterToggle'),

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
    controlsBar: document.getElementById('controlsBar'),
    undoBtn: document.getElementById('undoBtn'),
    nextRoundBtn: document.getElementById('nextRoundBtn'),
    resetMatchBtn: document.getElementById('resetMatchBtn')
  };

  let prefs = loadPrefs();
  let currentScreen = 'menu'; // 'menu' | 'lobby' | 'local' | 'online'
  let localState = Engine.createGameState({
    mode: prefs.mode,
    alternateStarter: prefs.alternateStarter
  });
  let onlineSession = null;
  let onlineSnapshot = null;
  let prevOnlineMoveKey = '';
  let audioCtx = null;

  function loadPrefs() {
    const defaults = {
      nameX: 'Spieler 1',
      nameO: 'Spieler 2',
      onlineName: 'Spieler',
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

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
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

  function getInviteUrl(roomCode) {
    const base = window.location.origin + window.location.pathname;
    return `${base}?room=${encodeURIComponent(roomCode)}`;
  }

  async function copyTextWithFeedback(buttonEl, text, originalLabel) {
    try {
      await navigator.clipboard.writeText(text);
      buttonEl.textContent = 'Kopiert!';
    } catch {
      window.prompt('Zum Kopieren Strg+C / Cmd+C drücken:', text);
      return;
    }
    setTimeout(() => {
      buttonEl.textContent = originalLabel;
    }, 1600);
  }

  function getActiveState() {
    if (currentScreen === 'online' && onlineSnapshot) {
      return onlineSnapshot.state;
    }
    return localState;
  }

  function getPlayerName(symbol) {
    if (currentScreen === 'online' && onlineSnapshot) {
      return symbol === 'X' ? onlineSnapshot.hostName : onlineSnapshot.guestName;
    }
    const raw = symbol === 'X' ? prefs.nameX : prefs.nameO;
    const trimmed = (raw || '').trim();
    return trimmed || (symbol === 'X' ? 'Spieler 1' : 'Spieler 2');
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

  function setScreen(nextScreen) {
    if (currentScreen === 'online' || currentScreen === 'lobby') {
      if (nextScreen === 'menu' || nextScreen === 'local') {
        cleanupOnlineSession();
      }
    }
    currentScreen = nextScreen;
    if (nextScreen !== 'local') {
      els.settingsPanel.classList.add('hidden');
      els.settingsToggleBtn.setAttribute('aria-expanded', 'false');
    }
    render();
  }

  function cleanupOnlineSession() {
    if (onlineSession) {
      onlineSession.leave();
      onlineSession = null;
    }
    onlineSnapshot = null;
    prevOnlineMoveKey = '';
  }

  function renderHeaderAndViews() {
    els.startMenuView.classList.toggle('hidden', currentScreen !== 'menu');
    els.onlineLobbyView.classList.toggle('hidden', currentScreen !== 'lobby');
    els.gameView.classList.toggle('hidden', currentScreen !== 'local' && currentScreen !== 'online');

    els.backToMenuBtn.classList.toggle('hidden', currentScreen === 'menu');
    els.settingsToggleBtn.classList.toggle('hidden', currentScreen !== 'local');

    if (currentScreen === 'menu') {
      els.headerSubtitle.textContent = 'Wähle einen Spielmodus';
    } else if (currentScreen === 'lobby') {
      els.headerSubtitle.textContent = 'Online-Multiplayer';
    } else if (currentScreen === 'local') {
      els.headerSubtitle.textContent = 'Lokal zu zweit auf einem Gerät';
    } else if (currentScreen === 'online' && onlineSnapshot) {
      els.headerSubtitle.textContent = `Online-Duell · Raum ${onlineSnapshot.roomCode}`;
    }
  }

  function renderLobby() {
    if (currentScreen !== 'lobby') return;

    if (!onlineSession || !onlineSnapshot || onlineSnapshot.phase === 'error') {
      els.lobbySetupPanels.classList.remove('hidden');
      els.onlineWaitingBox.classList.add('hidden');
      if (onlineSnapshot && onlineSnapshot.phase === 'error' && onlineSnapshot.errorMessage) {
        els.lobbyErrorText.textContent = onlineSnapshot.errorMessage;
        els.lobbyErrorText.classList.remove('hidden');
      } else {
        els.lobbyErrorText.classList.add('hidden');
      }
      return;
    }

    els.lobbySetupPanels.classList.add('hidden');
    els.onlineWaitingBox.classList.remove('hidden');
    els.onlineLobbyStatus.textContent = onlineSnapshot.statusMessage;

    if (onlineSnapshot.role === 'host') {
      els.roomCodeSection.classList.remove('hidden');
      els.roomCodeDisplay.textContent = onlineSnapshot.roomCode;
    } else {
      els.roomCodeSection.classList.add('hidden');
    }
  }

  function renderOnlineBanner() {
    const isOnline = currentScreen === 'online' && onlineSnapshot;
    els.onlineGameBanner.classList.toggle('hidden', !isOnline);
    els.undoBtn.classList.toggle('hidden', Boolean(isOnline));
    els.controlsBar.classList.toggle('online-controls', Boolean(isOnline));

    if (!isOnline) return;

    const snap = onlineSnapshot;
    els.onlineConnDot.className = 'conn-dot';
    if (snap.phase === 'connected') {
      els.onlineConnDot.classList.add('connected');
      const oppName = snap.role === 'host' ? snap.guestName : snap.hostName;
      els.onlineConnLabel.textContent = `Du bist ${snap.mySymbol} · Verbunden mit ${oppName}`;
    } else if (snap.phase === 'opponent_left' || snap.phase === 'error') {
      els.onlineConnDot.classList.add('disconnected');
      els.onlineConnLabel.textContent = snap.statusMessage;
    } else {
      els.onlineConnDot.classList.add('waiting');
      els.onlineConnLabel.textContent = snap.statusMessage;
    }
  }

  function renderBoard() {
    const state = getActiveState();
    const isOnline = currentScreen === 'online' && onlineSnapshot;
    const roundOver = Boolean(state.winner || state.isDraw || state.matchWinner);
    const canActOnline =
      !isOnline ||
      (onlineSnapshot.phase === 'connected' && state.currentPlayer === onlineSnapshot.mySymbol);

    els.board.setAttribute('data-turn', !roundOver && canActOnline ? state.currentPlayer : '');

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

      cell.disabled = Boolean(value) || roundOver || !canActOnline;
      cell.dataset.preview = value || roundOver || !canActOnline ? '' : state.currentPlayer;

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
    const state = getActiveState();
    const isOnline = currentScreen === 'online' && onlineSnapshot;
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
    } else if (isOnline) {
      const activeName = getPlayerName(state.currentPlayer);
      const dotClass = state.currentPlayer === 'X' ? 'x' : 'o';
      if (onlineSnapshot.phase !== 'connected') {
        els.statusText.innerHTML = `<span class="turn-dot draw"></span><span>${escapeHtml(onlineSnapshot.statusMessage)}</span>`;
      } else if (state.currentPlayer === onlineSnapshot.mySymbol) {
        els.statusText.innerHTML = `<span class="turn-dot ${dotClass}"></span><span><strong>Du bist am Zug (${onlineSnapshot.mySymbol})</strong></span>`;
      } else {
        els.statusText.innerHTML = `<span class="turn-dot ${dotClass}"></span><span>Warte auf <strong>${escapeHtml(activeName)} (${state.currentPlayer})</strong>...</span>`;
      }
      els.nextRoundBtn.textContent = 'Nächste Runde';
    } else {
      const activeName = getPlayerName(state.currentPlayer);
      const dotClass = state.currentPlayer === 'X' ? 'x' : 'o';
      els.statusText.innerHTML = `<span class="turn-dot ${dotClass}"></span><span><strong>${escapeHtml(activeName)} (${state.currentPlayer})</strong> ist am Zug</span>`;
      els.nextRoundBtn.textContent = 'Runde neu starten';
    }

    if (isOnline) {
      els.undoBtn.disabled = true;
      els.nextRoundBtn.disabled = !roundOver || onlineSnapshot.phase !== 'connected';
      els.resetMatchBtn.disabled = onlineSnapshot.phase !== 'connected';
    } else {
      els.undoBtn.disabled = state.history.length === 0 || roundOver;
      els.nextRoundBtn.disabled = false;
      els.resetMatchBtn.disabled = false;
    }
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
    renderSoundToggle();
    renderHeaderAndViews();
    renderLobby();
    if (currentScreen === 'local' || currentScreen === 'online') {
      renderOnlineBanner();
      renderBoard();
      renderStatusAndScores();
    }
  }

  function handleOnlineUpdate(snap) {
    const prevKey = prevOnlineMoveKey;
    const nextState = snap.state;
    const nextKey = `${nextState.round}:${nextState.history.join(',')}`;

    onlineSnapshot = snap;

    if (snap.phase === 'connected' && currentScreen === 'lobby') {
      prevOnlineMoveKey = nextKey;
      currentScreen = 'online';
    } else if (snap.phase === 'error' && currentScreen === 'lobby') {
      cleanupOnlineSession();
      onlineSnapshot = snap;
    } else if (nextKey !== prevKey && nextState.history.length > 0) {
      const lastIdx = nextState.history[nextState.history.length - 1];
      const mover = nextState.board[lastIdx];
      if (nextState.winner) playTone('win');
      else if (nextState.isDraw) playTone('draw');
      else if (mover && mover !== snap.mySymbol) playTone(mover);
      prevOnlineMoveKey = nextKey;
    } else {
      prevOnlineMoveKey = nextKey;
    }

    render();
  }

  function startOnlineHost() {
    cleanupOnlineSession();
    const myName = (els.onlineNameInput.value || '').trim() || 'Spieler 1';
    prefs.onlineName = myName;
    savePrefs();

    onlineSession = Online.createOnlineSession({
      role: 'host',
      playerName: myName,
      mode: els.onlineMatchModeSelect.value,
      alternateStarter: els.onlineAlternateStarterToggle.checked,
      onUpdate: handleOnlineUpdate
    });
    onlineSnapshot = onlineSession.getSnapshot();
    onlineSession.start();
    render();
  }

  function startOnlineGuest(rawCode) {
    const code = Online.normalizeRoomCode(rawCode);
    if (!code || code.length < 4) {
      els.lobbyErrorText.textContent = 'Bitte gib einen gültigen Raumcode ein.';
      els.lobbyErrorText.classList.remove('hidden');
      return;
    }

    cleanupOnlineSession();
    const myName = (els.onlineNameInput.value || '').trim() || 'Spieler 2';
    prefs.onlineName = myName;
    savePrefs();

    onlineSession = Online.createOnlineSession({
      role: 'guest',
      roomCode: code,
      playerName: myName,
      onUpdate: handleOnlineUpdate
    });
    onlineSnapshot = onlineSession.getSnapshot();
    onlineSession.start();
    render();
  }

  function handleCellClick(index) {
    if (currentScreen === 'online' && onlineSession) {
      const movingSymbol = onlineSnapshot.mySymbol;
      const res = onlineSession.sendMove(index);
      if (!res.ok) return;
      const st = res.state;
      if (st.winner) playTone('win');
      else if (st.isDraw) playTone('draw');
      else playTone(movingSymbol);
      return;
    }

    if (currentScreen !== 'local') return;

    const movingPlayer = localState.currentPlayer;
    const result = Engine.makeMove(localState, index);
    if (!result.ok) return;

    localState = result.state;
    if (localState.winner) {
      playTone('win');
    } else if (localState.isDraw) {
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
    els.onlineNameInput.value = prefs.onlineName;
    els.onlineMatchModeSelect.value = prefs.mode;
    els.onlineAlternateStarterToggle.checked = prefs.alternateStarter;

    els.chooseLocalBtn.addEventListener('click', () => {
      setScreen('local');
    });

    els.chooseOnlineBtn.addEventListener('click', () => {
      setScreen('lobby');
    });

    els.backToMenuBtn.addEventListener('click', () => {
      setScreen('menu');
    });

    els.createRoomBtn.addEventListener('click', startOnlineHost);

    els.joinRoomCodeInput.addEventListener('input', (e) => {
      e.target.value = Online.normalizeRoomCode(e.target.value);
      els.lobbyErrorText.classList.add('hidden');
    });

    els.joinRoomForm.addEventListener('submit', (e) => {
      e.preventDefault();
      startOnlineGuest(els.joinRoomCodeInput.value);
    });

    els.cancelOnlineBtn.addEventListener('click', () => {
      cleanupOnlineSession();
      render();
    });

    els.copyCodeBtn.addEventListener('click', () => {
      if (onlineSnapshot) {
        copyTextWithFeedback(els.copyCodeBtn, onlineSnapshot.roomCode, 'Code kopieren');
      }
    });

    els.copyInviteBtn.addEventListener('click', () => {
      if (onlineSnapshot) {
        copyTextWithFeedback(
          els.copyInviteBtn,
          getInviteUrl(onlineSnapshot.roomCode),
          'Einladungslink kopieren'
        );
      }
    });

    els.copyGameInviteBtn.addEventListener('click', () => {
      if (onlineSnapshot) {
        copyTextWithFeedback(
          els.copyGameInviteBtn,
          getInviteUrl(onlineSnapshot.roomCode),
          'Link kopieren'
        );
      }
    });

    els.onlineNameInput.addEventListener('input', (e) => {
      prefs.onlineName = e.target.value;
      savePrefs();
    });

    els.cells.forEach((cell) => {
      cell.addEventListener('click', () => {
        const idx = Number(cell.dataset.index);
        handleCellClick(idx);
      });
    });

    els.undoBtn.addEventListener('click', () => {
      if (currentScreen !== 'local') return;
      const res = Engine.undoMove(localState);
      if (res.ok) {
        localState = res.state;
        render();
      }
    });

    els.nextRoundBtn.addEventListener('click', () => {
      if (currentScreen === 'online' && onlineSession) {
        onlineSession.sendNextRound();
        return;
      }
      localState = Engine.startNextRound(localState);
      render();
    });

    els.resetMatchBtn.addEventListener('click', () => {
      if (currentScreen === 'online' && onlineSession) {
        onlineSession.sendResetMatch();
        return;
      }
      localState = Engine.resetMatch(localState);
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
      localState = Engine.createGameState({
        mode: prefs.mode,
        alternateStarter: prefs.alternateStarter
      });
      render();
    });

    els.alternateStarterToggle.addEventListener('change', (e) => {
      prefs.alternateStarter = e.target.checked;
      savePrefs();
      localState = { ...localState, alternateStarter: prefs.alternateStarter };
      render();
    });

    document.addEventListener('keydown', (e) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        return;
      }
      if (currentScreen !== 'local' && currentScreen !== 'online') return;

      const state = getActiveState();
      if (e.key >= '1' && e.key <= '9') {
        handleCellClick(Number(e.key) - 1);
      } else if (e.code === 'Space' && (state.winner || state.isDraw || state.matchWinner)) {
        e.preventDefault();
        if (currentScreen === 'online' && onlineSession) {
          onlineSession.sendNextRound();
        } else {
          localState = Engine.startNextRound(localState);
          render();
        }
      } else if (
        currentScreen === 'local' &&
        (e.key === 'z' || e.key === 'Z') &&
        (e.ctrlKey || e.metaKey)
      ) {
        e.preventDefault();
        const res = Engine.undoMove(localState);
        if (res.ok) {
          localState = res.state;
          render();
        }
      }
    });

    window.addEventListener('beforeunload', () => {
      cleanupOnlineSession();
    });
  }

  function checkInviteParam() {
    try {
      const params = new URLSearchParams(window.location.search);
      const roomParam = Online.normalizeRoomCode(params.get('room'));
      if (roomParam && roomParam.length >= 4) {
        currentScreen = 'lobby';
        els.joinRoomCodeInput.value = roomParam;
      }
    } catch {
      // Ignore URL parsing issues
    }
  }

  bindEvents();
  checkInviteParam();
  render();
})();
