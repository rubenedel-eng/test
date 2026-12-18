(function () {
  const ClassicEngine = window.TicTacToeEngine;
  const UltimateEngine = window.UltimateTicTacToeEngine;
  const Connect4Engine = window.Connect4Engine;
  const Bot = window.TicTacToeBot;
  const Online = window.TicTacToeOnline;
  const QR = window.TicTacToeQR;
  const STORAGE_KEY = 'ttt_local_duel_prefs_v1';

  const BOT_DIFF_META = {
    easy: {
      label: 'Leicht',
      hint: 'Leicht: Spielt entspannt und macht Fehler — ideal zum Ausprobieren.',
      c4Hint: 'Leicht: Lässt Steine locker fallen und übersieht manchmal Vierer.'
    },
    medium: {
      label: 'Mittel',
      hint: 'Mittel: Blockt Gefahren und spielt solide Taktik, bleibt aber schlagbar.',
      c4Hint: 'Mittel: Blockt direkte Vierer und baut solide Reihen auf.'
    },
    hard: {
      label: 'Schwer',
      hint: 'Schwer: Unschlagbar im 3×3 und starke Alpha-Beta-KI im Ultimate-Modus.',
      c4Hint: 'Schwer: Starke Alpha-Beta-KI mit Vorausplanung über mehrere Züge.'
    }
  };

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

  const BOARD_POSITION_NAMES = [
    'Oben Links',
    'Oben Mitte',
    'Oben Rechts',
    'Mitte Links',
    'Zentrum',
    'Mitte Rechts',
    'Unten Links',
    'Unten Mitte',
    'Unten Rechts'
  ];

  const els = {
    appShell: document.getElementById('appShell'),
    backToMenuBtn: document.getElementById('backToMenuBtn'),
    headerTitle: document.getElementById('headerTitle'),
    headerSubtitle: document.getElementById('headerSubtitle'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    themeIconSun: document.getElementById('themeIconSun'),
    themeIconMoon: document.getElementById('themeIconMoon'),
    soundToggleBtn: document.getElementById('soundToggleBtn'),
    soundIconOn: document.getElementById('soundIconOn'),
    soundIconOff: document.getElementById('soundIconOff'),
    settingsToggleBtn: document.getElementById('settingsToggleBtn'),

    gameSelectView: document.getElementById('gameSelectView'),
    chooseGameTttBtn: document.getElementById('chooseGameTttBtn'),
    chooseGameC4Btn: document.getElementById('chooseGameC4Btn'),

    startMenuView: document.getElementById('startMenuView'),
    menuMarksTtt: document.getElementById('menuMarksTtt'),
    menuMarksC4: document.getElementById('menuMarksC4'),
    menuHeroTitle: document.getElementById('menuHeroTitle'),
    menuHeroDesc: document.getElementById('menuHeroDesc'),
    variantCard: document.getElementById('variantCard'),
    variantClassicBtn: document.getElementById('variantClassicBtn'),
    variantUltimateBtn: document.getElementById('variantUltimateBtn'),
    variantHint: document.getElementById('variantHint'),
    chooseBotBtn: document.getElementById('chooseBotBtn'),
    chooseBotDesc: document.getElementById('chooseBotDesc'),
    chooseLocalBtn: document.getElementById('chooseLocalBtn'),
    chooseOnlineBtn: document.getElementById('chooseOnlineBtn'),

    botSetupView: document.getElementById('botSetupView'),
    botVariantField: document.getElementById('botVariantField'),
    botVariantClassicBtn: document.getElementById('botVariantClassicBtn'),
    botVariantUltimateBtn: document.getElementById('botVariantUltimateBtn'),
    botPlayerNameInput: document.getElementById('botPlayerNameInput'),
    botDiffEasyBtn: document.getElementById('botDiffEasyBtn'),
    botDiffMediumBtn: document.getElementById('botDiffMediumBtn'),
    botDiffHardBtn: document.getElementById('botDiffHardBtn'),
    botDiffHint: document.getElementById('botDiffHint'),
    botSymbolXBtn: document.getElementById('botSymbolXBtn'),
    botSymbolOBtn: document.getElementById('botSymbolOBtn'),
    botSymbolRandomBtn: document.getElementById('botSymbolRandomBtn'),
    botBadgeX: document.getElementById('botBadgeX'),
    botBadgeO: document.getElementById('botBadgeO'),
    botSymbolHint: document.getElementById('botSymbolHint'),
    botMatchModeSelect: document.getElementById('botMatchModeSelect'),
    botTurnTimerSelect: document.getElementById('botTurnTimerSelect'),
    startBotGameBtn: document.getElementById('startBotGameBtn'),

    onlineLobbyView: document.getElementById('onlineLobbyView'),
    onlineNameInput: document.getElementById('onlineNameInput'),
    lobbySetupPanels: document.getElementById('lobbySetupPanels'),
    onlineVariantField: document.getElementById('onlineVariantField'),
    onlineVariantSelect: document.getElementById('onlineVariantSelect'),
    onlineHostRolePill: document.getElementById('onlineHostRolePill'),
    onlineGuestRolePill: document.getElementById('onlineGuestRolePill'),
    onlineMatchModeSelect: document.getElementById('onlineMatchModeSelect'),
    onlineTurnTimerSelect: document.getElementById('onlineTurnTimerSelect'),
    onlineStarterModeSelect: document.getElementById('onlineStarterModeSelect'),
    onlineAlternateStarterToggle: document.getElementById('onlineAlternateStarterToggle'),
    createRoomBtn: document.getElementById('createRoomBtn'),
    joinRoomForm: document.getElementById('joinRoomForm'),
    joinRoomCodeInput: document.getElementById('joinRoomCodeInput'),
    joinRoomBtn: document.getElementById('joinRoomBtn'),
    scanQrBtn: document.getElementById('scanQrBtn'),
    lobbyErrorText: document.getElementById('lobbyErrorText'),
    onlineWaitingBox: document.getElementById('onlineWaitingBox'),
    onlineLobbyStatus: document.getElementById('onlineLobbyStatus'),
    roomCodeSection: document.getElementById('roomCodeSection'),
    roomQrContainer: document.getElementById('roomQrContainer'),
    roomCodeDisplay: document.getElementById('roomCodeDisplay'),
    copyCodeBtn: document.getElementById('copyCodeBtn'),
    copyInviteBtn: document.getElementById('copyInviteBtn'),
    cancelOnlineBtn: document.getElementById('cancelOnlineBtn'),

    gameView: document.getElementById('gameView'),
    onlineGameBanner: document.getElementById('onlineGameBanner'),
    onlineConnDot: document.getElementById('onlineConnDot'),
    onlineConnLabel: document.getElementById('onlineConnLabel'),
    showGameQrBtn: document.getElementById('showGameQrBtn'),
    copyGameInviteBtn: document.getElementById('copyGameInviteBtn'),

    qrShareModal: document.getElementById('qrShareModal'),
    closeQrShareBtn: document.getElementById('closeQrShareBtn'),
    modalQrContainer: document.getElementById('modalQrContainer'),
    modalRoomCode: document.getElementById('modalRoomCode'),
    modalCopyInviteBtn: document.getElementById('modalCopyInviteBtn'),

    qrScannerModal: document.getElementById('qrScannerModal'),
    closeQrScannerBtn: document.getElementById('closeQrScannerBtn'),
    qrVideo: document.getElementById('qrVideo'),
    qrScannerStatus: document.getElementById('qrScannerStatus'),
    qrFileInput: document.getElementById('qrFileInput'),

    settingsPanel: document.getElementById('settingsPanel'),
    playerXNameField: document.getElementById('playerXNameField'),
    playerONameField: document.getElementById('playerONameField'),
    playerXNameInput: document.getElementById('playerXNameInput'),
    playerONameInput: document.getElementById('playerONameInput'),
    botDifficultyField: document.getElementById('botDifficultyField'),
    botDifficultySelect: document.getElementById('botDifficultySelect'),
    localVariantField: document.getElementById('localVariantField'),
    localVariantSelect: document.getElementById('localVariantSelect'),
    matchModeSelect: document.getElementById('matchModeSelect'),
    turnTimerSelect: document.getElementById('turnTimerSelect'),
    starterModeField: document.getElementById('starterModeField'),
    starterModeSelect: document.getElementById('starterModeSelect'),
    alternateStarterToggle: document.getElementById('alternateStarterToggle'),

    classicBoardWrapper: document.getElementById('classicBoardWrapper'),
    board: document.getElementById('board'),
    cells: Array.from(document.querySelectorAll('.cell')),
    winLineSvg: document.getElementById('winLineSvg'),
    winLine: document.getElementById('winLine'),

    ultimateBoardWrapper: document.getElementById('ultimateBoardWrapper'),
    ultimateBoard: document.getElementById('ultimateBoard'),
    ultimateWinLineSvg: document.getElementById('ultimateWinLineSvg'),
    ultimateWinLine: document.getElementById('ultimateWinLine'),
    ultimateTargetPill: document.getElementById('ultimateTargetPill'),

    connect4BoardWrapper: document.getElementById('connect4BoardWrapper'),
    connect4ColBar: document.getElementById('connect4ColBar'),
    connect4Board: document.getElementById('connect4Board'),
    connect4WinLineSvg: document.getElementById('connect4WinLineSvg'),
    connect4WinLine: document.getElementById('connect4WinLine'),

    turnTimerPill: document.getElementById('turnTimerPill'),
    turnTimerText: document.getElementById('turnTimerText'),
    turnTimerTrack: document.getElementById('turnTimerTrack'),
    turnTimerBar: document.getElementById('turnTimerBar'),

    statusBar: document.getElementById('statusBar'),
    statusText: document.getElementById('statusText'),
    roundMeta: document.getElementById('roundMeta'),
    cardX: document.getElementById('cardX'),
    cardO: document.getElementById('cardO'),
    badgeX: document.getElementById('badgeX'),
    badgeO: document.getElementById('badgeO'),
    turnChipX: document.getElementById('turnChipX'),
    turnChipO: document.getElementById('turnChipO'),
    labelX: document.getElementById('labelX'),
    labelO: document.getElementById('labelO'),
    scoreX: document.getElementById('scoreX'),
    scoreO: document.getElementById('scoreO'),
    scoreDraw: document.getElementById('scoreDraw'),
    controlsBar: document.getElementById('controlsBar'),
    undoBtn: document.getElementById('undoBtn'),
    nextRoundBtn: document.getElementById('nextRoundBtn'),
    resetMatchBtn: document.getElementById('resetMatchBtn'),
    keyboardHint: document.getElementById('keyboardHint')
  };

  let microBoardRefs = [];
  let c4CellRefs = [];
  let c4ColIndicators = [];
  let c4HoverCol = -1;
  let c4SoundTimers = [];
  let prefs = loadPrefs();
  let activeBotHumanSymbol = prefs.botHumanSymbol === 'O' ? 'O' : 'X';
  let currentScreen = 'game_select'; // 'game_select' | 'menu' | 'bot_setup' | 'lobby' | 'local' | 'bot' | 'online'
  let localState = createLocalState(prefs.variant);
  let onlineSession = null;
  let onlineSnapshot = null;
  let prevOnlineMoveKey = '';
  let lastRenderedQrRoom = '';
  let qrStream = null;
  let qrScanTimer = null;
  let turnTimerInterval = null;
  let turnTimerDeadline = null;
  let turnTimerKey = '';
  let botMoveTimeout = null;
  let audioCtx = null;

  function loadPrefs() {
    const defaults = {
      nameX: 'Spieler 1',
      nameO: 'Spieler 2',
      onlineName: 'Spieler',
      botPlayerName: 'Du',
      botDifficulty: 'medium',
      botHumanSymbol: 'X',
      starterMode: 'X',
      game: 'tictactoe',
      variant: 'classic',
      mode: 'free',
      turnTimeLimitSec: 120,
      alternateStarter: true,
      soundEnabled: true,
      theme: 'dark'
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      const timerVal = Number(parsed.turnTimeLimitSec);
      const botSym =
        parsed.botHumanSymbol === 'O' || parsed.botHumanSymbol === 'random'
          ? parsed.botHumanSymbol
          : 'X';
      const starterMode =
        parsed.starterMode === 'O' || parsed.starterMode === 'random'
          ? parsed.starterMode
          : 'X';
      return {
        ...defaults,
        ...parsed,
        game: parsed.game === 'connect4' ? 'connect4' : 'tictactoe',
        variant: parsed.variant === 'ultimate' ? 'ultimate' : 'classic',
        botDifficulty: BOT_DIFF_META[parsed.botDifficulty] ? parsed.botDifficulty : 'medium',
        botHumanSymbol: botSym,
        starterMode,
        turnTimeLimitSec: Number.isFinite(timerVal) && timerVal >= 0 ? Math.round(timerVal) : 120
      };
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

  function getEngineForVariant(variant) {
    if (variant === 'ultimate') return UltimateEngine;
    if (variant === 'connect4') return Connect4Engine;
    return ClassicEngine;
  }

  function getEffectiveVariant() {
    return prefs.game === 'connect4' ? 'connect4' : prefs.variant;
  }

  function resolveBotHumanSymbol() {
    if (prefs.botHumanSymbol === 'random') {
      return Math.random() < 0.5 ? 'X' : 'O';
    }
    return prefs.botHumanSymbol === 'O' ? 'O' : 'X';
  }

  function createLocalState(variant, targetScreen = currentScreen) {
    const engine = getEngineForVariant(variant);
    const starterMode = targetScreen === 'bot' ? 'X' : prefs.starterMode;
    return engine.createGameState({
      mode: prefs.mode,
      starterMode,
      alternateStarter: prefs.alternateStarter,
      turnTimeLimitSec: prefs.turnTimeLimitSec
    });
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
      } else if (type === 'c4_clack_x') {
        playNote(215, now, 0.07, 0.14, 'triangle');
        playNote(520, now, 0.028, 0.045, 'square');
      } else if (type === 'c4_clack_o') {
        playNote(255, now, 0.07, 0.14, 'triangle');
        playNote(600, now, 0.028, 0.045, 'square');
      } else if (type === 'c4_tap') {
        playNote(320, now, 0.035, 0.05, 'sine');
      } else if (type === 'win') {
        playNote(523.25, now, 0.12, 0.08);
        playNote(659.25, now + 0.09, 0.12, 0.08);
        playNote(783.99, now + 0.18, 0.24, 0.09);
      } else if (type === 'timeout') {
        playNote(392, now, 0.14, 0.08, 'sawtooth');
        playNote(311.13, now + 0.14, 0.16, 0.08, 'sawtooth');
        playNote(233.08, now + 0.3, 0.28, 0.08, 'sawtooth');
      } else if (type === 'draw') {
        playNote(330, now, 0.12, 0.06);
        playNote(293.66, now + 0.11, 0.18, 0.06);
      }
    } catch {
      // Ignore audio failures
    }
  }

  function getC4DropDurationMs(row) {
    const safeRow = Math.max(0, Math.min(5, Number(row) || 0));
    return Math.round(180 + Math.sqrt(safeRow + 1) * 95);
  }

  function cancelPendingC4Audio() {
    while (c4SoundTimers.length > 0) {
      clearTimeout(c4SoundTimers.pop());
    }
  }

  function playConnect4MoveSound(state, player) {
    cancelPendingC4Audio();
    const row = state.lastMove ? state.lastMove.row : 3;
    const dropDur = getC4DropDurationMs(row);
    const impactMs = Math.round(dropDur * 0.58);
    const bounceMs = Math.round(dropDur * 0.85);
    const clackType = player === 'O' ? 'c4_clack_o' : 'c4_clack_x';

    c4SoundTimers.push(setTimeout(() => playTone(clackType), impactMs));
    c4SoundTimers.push(setTimeout(() => playTone('c4_tap'), bounceMs));
    if (state.winner) {
      c4SoundTimers.push(setTimeout(() => playTone('win'), impactMs + 110));
    } else if (state.isDraw) {
      c4SoundTimers.push(setTimeout(() => playTone('draw'), impactMs + 90));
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

  function getBotSymbol() {
    return activeBotHumanSymbol === 'O' ? 'X' : 'O';
  }

  function getBotLabel() {
    const meta = BOT_DIFF_META[prefs.botDifficulty] || BOT_DIFF_META.medium;
    return `Bot (${meta.label})`;
  }

  function cancelPendingBotMove() {
    if (botMoveTimeout) {
      clearTimeout(botMoveTimeout);
      botMoveTimeout = null;
    }
  }

  function isGameScreen() {
    return currentScreen === 'local' || currentScreen === 'bot' || currentScreen === 'online';
  }

  function isConnect4Context() {
    if (isGameScreen()) {
      return getActiveState().variant === 'connect4';
    }
    return prefs.game === 'connect4';
  }

  function isUltimateActive() {
    const state = getActiveState();
    return isGameScreen() && state.variant === 'ultimate';
  }

  function isConnect4Active() {
    const state = getActiveState();
    return isGameScreen() && state.variant === 'connect4';
  }

  function getSymbolLabel(symbol) {
    if (isConnect4Active()) {
      return symbol === 'X' ? 'Rot' : 'Blau';
    }
    return symbol;
  }

  function getPlayerName(symbol) {
    if (currentScreen === 'online' && onlineSnapshot) {
      return symbol === 'X' ? onlineSnapshot.hostName : onlineSnapshot.guestName;
    }
    if (currentScreen === 'bot') {
      if (symbol === getBotSymbol()) return getBotLabel();
      return (prefs.botPlayerName || '').trim() || 'Du';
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

  function buildUltimateBoardDom() {
    els.ultimateBoard.innerHTML = '';
    microBoardRefs = [];

    for (let b = 0; b < 9; b++) {
      const microEl = document.createElement('div');
      microEl.className = 'micro-board';
      microEl.dataset.board = String(b);

      const cellsGrid = document.createElement('div');
      cellsGrid.className = 'micro-cells';

      const cellEls = [];
      for (let c = 0; c < 9; c++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'u-cell';
        btn.dataset.board = String(b);
        btn.dataset.cell = String(c);
        btn.setAttribute(
          'aria-label',
          `Teilfeld ${BOARD_POSITION_NAMES[b]}, Feld ${BOARD_POSITION_NAMES[c]}`
        );
        cellsGrid.appendChild(btn);
        cellEls.push(btn);
      }

      const overlayEl = document.createElement('div');
      overlayEl.className = 'micro-overlay hidden';
      overlayEl.setAttribute('aria-hidden', 'true');

      microEl.appendChild(cellsGrid);
      microEl.appendChild(overlayEl);
      els.ultimateBoard.appendChild(microEl);

      microBoardRefs.push({
        microEl,
        overlayEl,
        cells: cellEls,
        overlayValue: ''
      });
    }
  }

  function buildConnect4BoardDom() {
    if (!els.connect4Board || !els.connect4ColBar) return;
    els.connect4ColBar.innerHTML = '';
    els.connect4Board.innerHTML = '';
    c4ColIndicators = [];
    c4CellRefs = [];

    for (let c = 0; c < 7; c++) {
      const ind = document.createElement('button');
      ind.type = 'button';
      ind.className = 'c4-col-indicator';
      ind.dataset.col = String(c);
      ind.tabIndex = -1;
      ind.setAttribute('aria-label', `Spalte ${c + 1} einwerfen`);
      els.connect4ColBar.appendChild(ind);
      c4ColIndicators.push(ind);
    }

    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 7; c++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'c4-cell';
        btn.dataset.row = String(r);
        btn.dataset.col = String(c);
        btn.dataset.value = '';
        btn.setAttribute('aria-label', `Spalte ${c + 1}, Reihe ${6 - r}`);
        els.connect4Board.appendChild(btn);
        c4CellRefs.push(btn);
      }
    }
  }

  function setScreen(nextScreen) {
    cancelPendingBotMove();
    cancelPendingC4Audio();
    resetTurnTimerKey();
    c4HoverCol = -1;
    if (currentScreen === 'online' || currentScreen === 'lobby') {
      if (nextScreen !== 'online' && nextScreen !== 'lobby') {
        cleanupOnlineSession();
      }
    }
    if (nextScreen === 'bot') {
      activeBotHumanSymbol = resolveBotHumanSymbol();
      localState = createLocalState(getEffectiveVariant(), 'bot');
    } else if (nextScreen === 'local') {
      localState = createLocalState(getEffectiveVariant(), 'local');
    }
    currentScreen = nextScreen;
    if (nextScreen !== 'local' && nextScreen !== 'bot') {
      els.settingsPanel.classList.add('hidden');
      els.settingsToggleBtn.setAttribute('aria-expanded', 'false');
    }
    render();
  }

  function cleanupOnlineSession() {
    resetTurnTimerKey();
    if (onlineSession) {
      onlineSession.leave();
      onlineSession = null;
    }
    onlineSnapshot = null;
    prevOnlineMoveKey = '';
    lastRenderedQrRoom = '';
    closeQrShareModal();
    closeQrScanner();
  }

  function renderVariantSelector() {
    const isC4 = isConnect4Context();
    const isUltimate = !isC4 && prefs.variant === 'ultimate';

    els.menuMarksTtt.classList.toggle('hidden', isC4);
    els.menuMarksC4.classList.toggle('hidden', !isC4);
    els.variantCard.classList.toggle('hidden', isC4);
    els.botVariantField.classList.toggle('hidden', isC4);
    els.onlineVariantField.classList.toggle('hidden', isC4);
    els.localVariantField.classList.toggle('hidden', isC4);

    if (isC4) {
      els.menuHeroTitle.textContent = 'Bereit für Vier Gewinnt?';
      els.menuHeroDesc.textContent = 'Wähle einen Spielmodus — gegen Bot, lokal oder online.';
      els.chooseBotDesc.textContent = 'Vier Gewinnt (7×6) — Leicht, Mittel oder Schwer';
      els.onlineHostRolePill.textContent = 'Du spielst Rot';
      els.onlineGuestRolePill.textContent = 'Du spielst Blau';
      els.onlineStarterModeSelect.options[0].textContent = 'Du (Rot) startest';
      els.onlineStarterModeSelect.options[1].textContent = 'Gast (Blau) startet';
      els.starterModeSelect.options[0].textContent = 'Spieler 1 (Rot) startet';
      els.starterModeSelect.options[1].textContent = 'Spieler 2 (Blau) startet';
    } else {
      els.menuHeroTitle.textContent = 'Bereit für ein Duell?';
      els.menuHeroDesc.textContent = 'Wähle zuerst die Spielvariante und starte dann lokal oder online.';
      els.chooseBotDesc.textContent = 'Standard (3×3) oder Ultimate — Leicht, Mittel, Schwer';
      els.onlineHostRolePill.textContent = 'Du spielst X';
      els.onlineGuestRolePill.textContent = 'Du spielst O';
      els.onlineStarterModeSelect.options[0].textContent = 'Du (X) startest';
      els.onlineStarterModeSelect.options[1].textContent = 'Gast (O) startet';
      els.starterModeSelect.options[0].textContent = 'Spieler X startet';
      els.starterModeSelect.options[1].textContent = 'Spieler O startet';
    }

    els.variantClassicBtn.classList.toggle('active', !isUltimate);
    els.variantClassicBtn.setAttribute('aria-selected', String(!isUltimate));
    els.variantUltimateBtn.classList.toggle('active', isUltimate);
    els.variantUltimateBtn.setAttribute('aria-selected', String(isUltimate));
    els.variantHint.textContent = isUltimate
      ? '9×9 Taktik — jeder Zug bestimmt das nächste aktive Teilfeld.'
      : 'Klassisches 3×3-Duell — schnell und direkt.';

    els.botVariantClassicBtn.classList.toggle('active', !isUltimate);
    els.botVariantClassicBtn.setAttribute('aria-selected', String(!isUltimate));
    els.botVariantUltimateBtn.classList.toggle('active', isUltimate);
    els.botVariantUltimateBtn.setAttribute('aria-selected', String(isUltimate));

    els.onlineVariantSelect.value = prefs.variant;
    els.localVariantSelect.value = prefs.variant;
  }

  function renderBotSetup() {
    const isC4 = prefs.game === 'connect4';
    const diff = prefs.botDifficulty;
    const diffButtons = [
      [els.botDiffEasyBtn, 'easy'],
      [els.botDiffMediumBtn, 'medium'],
      [els.botDiffHardBtn, 'hard']
    ];
    for (const [btn, key] of diffButtons) {
      const active = diff === key;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    }
    const meta = BOT_DIFF_META[diff] || BOT_DIFF_META.medium;
    els.botDiffHint.textContent = isC4 ? meta.c4Hint : meta.hint;

    els.botBadgeX.textContent = isC4 ? '' : 'X';
    els.botBadgeO.textContent = isC4 ? '' : 'O';
    els.botBadgeX.classList.toggle('badge-disc', isC4);
    els.botBadgeO.classList.toggle('badge-disc', isC4);

    const sym = prefs.botHumanSymbol;
    const symButtons = [
      [els.botSymbolXBtn, 'X'],
      [els.botSymbolOBtn, 'O'],
      [els.botSymbolRandomBtn, 'random']
    ];
    for (const [btn, key] of symButtons) {
      const active = sym === key;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    }
    els.botSymbolHint.classList.toggle('hidden', sym !== 'random');

    els.botMatchModeSelect.value = prefs.mode;
    els.botTurnTimerSelect.value = String(prefs.turnTimeLimitSec);
    els.botDifficultySelect.value = prefs.botDifficulty;
  }

  function renderHeaderAndViews() {
    els.gameSelectView.classList.toggle('hidden', currentScreen !== 'game_select');
    els.startMenuView.classList.toggle('hidden', currentScreen !== 'menu');
    els.botSetupView.classList.toggle('hidden', currentScreen !== 'bot_setup');
    els.onlineLobbyView.classList.toggle('hidden', currentScreen !== 'lobby');
    els.gameView.classList.toggle('hidden', !isGameScreen());

    els.backToMenuBtn.classList.toggle('hidden', currentScreen === 'game_select');
    els.settingsToggleBtn.classList.toggle(
      'hidden',
      currentScreen !== 'local' && currentScreen !== 'bot'
    );

    const isBot = currentScreen === 'bot';
    els.playerXNameField.classList.toggle('hidden', isBot);
    els.playerONameField.classList.toggle('hidden', isBot);
    els.starterModeField.classList.toggle('hidden', isBot);
    els.botDifficultyField.classList.toggle('hidden', !isBot);

    const isC4 = isConnect4Context();
    const ultimateMode = isUltimateActive();
    const c4Mode = isConnect4Active();

    els.appShell.classList.toggle('hub-mode', currentScreen === 'game_select');
    els.appShell.classList.toggle('ultimate-mode', ultimateMode);
    els.appShell.classList.toggle('connect4-mode', c4Mode);
    els.classicBoardWrapper.classList.toggle('hidden', ultimateMode || c4Mode);
    els.ultimateBoardWrapper.classList.toggle('hidden', !ultimateMode);
    els.connect4BoardWrapper.classList.toggle('hidden', !c4Mode);

    if (currentScreen === 'game_select') {
      els.headerTitle.textContent = 'Spiele';
      els.headerSubtitle.textContent = 'Wähle ein Spiel';
    } else if (isC4) {
      els.headerTitle.textContent = 'Vier Gewinnt';
      if (currentScreen === 'menu') {
        els.headerSubtitle.textContent = 'Wähle einen Spielmodus';
      } else if (currentScreen === 'bot_setup') {
        els.headerSubtitle.textContent = '7×6 · Gegen Bot';
      } else if (currentScreen === 'lobby') {
        els.headerSubtitle.textContent = 'Online-Multiplayer';
      } else if (currentScreen === 'bot') {
        els.headerSubtitle.textContent = `7×6 · Gegen ${getBotLabel()}`;
      } else if (currentScreen === 'local') {
        els.headerSubtitle.textContent = '7×6 · Lokal auf einem Gerät';
      } else if (currentScreen === 'online' && onlineSnapshot) {
        els.headerSubtitle.textContent = `Online · Raum ${onlineSnapshot.roomCode}`;
      }
    } else {
      els.headerTitle.textContent = 'Tic-Tac-Toe';
      if (currentScreen === 'menu') {
        els.headerSubtitle.textContent = 'Wähle einen Spielmodus';
      } else if (currentScreen === 'bot_setup') {
        els.headerSubtitle.textContent =
          prefs.variant === 'ultimate' ? 'Ultimate (9×9) · Gegen Bot' : 'Standard (3×3) · Gegen Bot';
      } else if (currentScreen === 'lobby') {
        els.headerSubtitle.textContent = 'Online-Multiplayer';
      } else if (currentScreen === 'bot') {
        const varLabel = ultimateMode ? 'Ultimate' : 'Standard';
        els.headerSubtitle.textContent = `${varLabel} · Gegen ${getBotLabel()}`;
      } else if (currentScreen === 'local') {
        els.headerSubtitle.textContent = ultimateMode
          ? 'Ultimate Tic-Tac-Toe · Lokal'
          : 'Standard (3×3) · Lokal auf einem Gerät';
      } else if (currentScreen === 'online' && onlineSnapshot) {
        const varLabel = ultimateMode ? 'Ultimate' : 'Standard';
        els.headerSubtitle.textContent = `${varLabel} Online · Raum ${onlineSnapshot.roomCode}`;
      }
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
      if (QR && lastRenderedQrRoom !== onlineSnapshot.roomCode) {
        els.roomQrContainer.innerHTML = QR.generate(getInviteUrl(onlineSnapshot.roomCode)).toSvg();
        lastRenderedQrRoom = onlineSnapshot.roomCode;
      }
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
      const myLabel = isConnect4Active() ? getSymbolLabel(snap.mySymbol) : snap.mySymbol;
      els.onlineConnLabel.textContent = `Du bist ${myLabel} · Verbunden mit ${oppName}`;
    } else if (snap.phase === 'opponent_left' || snap.phase === 'error') {
      els.onlineConnDot.classList.add('disconnected');
      els.onlineConnLabel.textContent = snap.statusMessage;
    } else {
      els.onlineConnDot.classList.add('waiting');
      els.onlineConnLabel.textContent = snap.statusMessage;
    }
  }

  function renderClassicBoard(state, canActOnline) {
    const roundOver = Boolean(state.winner || state.isDraw || state.matchWinner);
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

  function renderUltimateBoard(state, canActOnline) {
    const roundOver = Boolean(state.winner || state.isDraw || state.matchWinner);
    const turn = !roundOver && canActOnline ? state.currentPlayer : '';
    els.ultimateBoard.setAttribute('data-turn', turn);

    for (let b = 0; b < 9; b++) {
      const ref = microBoardRefs[b];
      const microStatus = state.microWinners[b];
      const isDecided = microStatus !== null;
      const isTarget = !roundOver && (state.activeBoard === null || state.activeBoard === b) && !isDecided;
      const isPlayable = isTarget && canActOnline;
      const isDimmed = !roundOver && !isDecided && state.activeBoard !== null && state.activeBoard !== b;
      const isMacroWin = state.winningLine ? state.winningLine.includes(b) : false;

      ref.microEl.setAttribute('data-turn', state.currentPlayer);
      ref.microEl.classList.toggle('targeted', !roundOver && state.activeBoard === b && !isDecided);
      ref.microEl.classList.toggle('free-target', !roundOver && state.activeBoard === null && !isDecided);
      ref.microEl.classList.toggle('playable', isPlayable);
      ref.microEl.classList.toggle('dimmed', isDimmed);
      ref.microEl.classList.toggle('decided-x', microStatus === 'X');
      ref.microEl.classList.toggle('decided-o', microStatus === 'O');
      ref.microEl.classList.toggle('decided-d', microStatus === 'D');
      ref.microEl.classList.toggle('macro-win', isMacroWin);

      if (isDecided) {
        if (ref.overlayValue !== microStatus) {
          if (microStatus === 'X' || microStatus === 'O') {
            ref.overlayEl.innerHTML = createMarkSvg(microStatus);
          } else {
            ref.overlayEl.innerHTML = '<span class="micro-overlay-draw">–</span>';
          }
          ref.overlayValue = microStatus;
        }
        ref.overlayEl.classList.remove('hidden');
      } else {
        if (ref.overlayValue !== '') {
          ref.overlayEl.innerHTML = '';
          ref.overlayValue = '';
        }
        ref.overlayEl.classList.add('hidden');
      }

      for (let c = 0; c < 9; c++) {
        const cellEl = ref.cells[c];
        const value = state.boards[b][c];
        const existingValue = cellEl.dataset.value || '';

        if (value && existingValue !== value) {
          cellEl.innerHTML = createMarkSvg(value);
          cellEl.dataset.value = value;
        } else if (!value && existingValue !== '') {
          cellEl.innerHTML = '';
          cellEl.dataset.value = '';
        }

        const isLast =
          state.lastMove && state.lastMove.boardIndex === b && state.lastMove.cellIndex === c;
        cellEl.classList.toggle('last-move', Boolean(isLast));
        cellEl.disabled = Boolean(value) || !isPlayable;
        cellEl.dataset.preview = value || !isPlayable ? '' : state.currentPlayer;
      }
    }

    if (state.winningLine) {
      const key = state.winningLine.join(',');
      const coords = LINE_COORDS[key];
      if (coords) {
        els.ultimateWinLine.setAttribute('x1', coords[0]);
        els.ultimateWinLine.setAttribute('y1', coords[1]);
        els.ultimateWinLine.setAttribute('x2', coords[2]);
        els.ultimateWinLine.setAttribute('y2', coords[3]);
        els.ultimateWinLineSvg.classList.add('visible');
      }
    } else {
      els.ultimateWinLineSvg.classList.remove('visible');
    }
  }

  function updateConnect4Hover(state, canAct) {
    const roundOver = Boolean(state.winner || state.isDraw || state.matchWinner);
    const activeTurn = !roundOver && canAct ? state.currentPlayer : '';
    const dropRow =
      activeTurn && c4HoverCol >= 0 && c4HoverCol < 7
        ? Connect4Engine.getDropRow(state.board, c4HoverCol)
        : -1;

    for (let c = 0; c < 7; c++) {
      const ind = c4ColIndicators[c];
      if (!ind) continue;
      ind.classList.toggle('hover-x', activeTurn === 'X' && c === c4HoverCol && dropRow !== -1);
      ind.classList.toggle('hover-o', activeTurn === 'O' && c === c4HoverCol && dropRow !== -1);
    }

    for (let idx = 0; idx < c4CellRefs.length; idx++) {
      const cell = c4CellRefs[idx];
      const r = Math.floor(idx / 7);
      const c = idx % 7;
      const isHoveredCol = activeTurn && dropRow !== -1 && c === c4HoverCol && !state.board[idx];
      cell.classList.toggle('col-hover', Boolean(isHoveredCol));
      cell.classList.toggle(
        'drop-preview-x',
        activeTurn === 'X' && c === c4HoverCol && r === dropRow
      );
      cell.classList.toggle(
        'drop-preview-o',
        activeTurn === 'O' && c === c4HoverCol && r === dropRow
      );
    }
  }

  function updateConnect4WinLine(state) {
    if (!els.connect4WinLineSvg || !els.connect4WinLine || !els.connect4Board) return;
    if (!state || state.variant !== 'connect4' || !state.winningLine || state.winningLine.length < 4) {
      els.connect4WinLineSvg.classList.remove('visible');
      return;
    }

    const boardRect = els.connect4Board.getBoundingClientRect();
    if (!boardRect.width || !boardRect.height) return;

    const firstCell = c4CellRefs[state.winningLine[0]];
    const lastCell = c4CellRefs[state.winningLine[state.winningLine.length - 1]];
    if (!firstCell || !lastCell) return;

    const r1 = firstCell.getBoundingClientRect();
    const r2 = lastCell.getBoundingClientRect();

    const x1 = r1.left - boardRect.left + r1.width / 2;
    const y1 = r1.top - boardRect.top + r1.height / 2;
    const x2 = r2.left - boardRect.left + r2.width / 2;
    const y2 = r2.top - boardRect.top + r2.height / 2;

    els.connect4WinLineSvg.setAttribute('viewBox', `0 0 ${boardRect.width} ${boardRect.height}`);
    els.connect4WinLine.setAttribute('x1', x1.toFixed(1));
    els.connect4WinLine.setAttribute('y1', y1.toFixed(1));
    els.connect4WinLine.setAttribute('x2', x2.toFixed(1));
    els.connect4WinLine.setAttribute('y2', y2.toFixed(1));
    els.connect4WinLine.style.strokeWidth = String(Math.max(4, Math.min(8, r1.width * 0.14)));
    els.connect4WinLineSvg.classList.add('visible');
  }

  function renderConnect4Board(state, canAct) {
    const roundOver = Boolean(state.winner || state.isDraw || state.matchWinner);
    const lastIdx = state.lastMove ? state.lastMove.index : -1;
    const winLine = state.winningLine || null;

    for (let idx = 0; idx < c4CellRefs.length; idx++) {
      const cell = c4CellRefs[idx];
      const value = state.board[idx];
      const existingValue = cell.dataset.value || '';
      const row = Math.floor(idx / 7);
      const col = idx % 7;

      if (value && existingValue !== value) {
        const shouldAnimateDrop = idx === lastIdx && state.history.length > 0;
        const disc = document.createElement('span');
        disc.className = `c4-disc ${value === 'X' ? 'x' : 'o'}${shouldAnimateDrop ? ' dropping' : ''}`;
        if (shouldAnimateDrop) {
          const dropDur = getC4DropDurationMs(row);
          const impactDelay = Math.round(dropDur * 0.58);
          disc.style.setProperty(
            '--drop-from',
            `calc(-${(row + 1.35) * 100}% - ${row + 1} * var(--c4-gap))`
          );
          disc.style.setProperty('--drop-dur', `${dropDur}ms`);
          cell.style.setProperty(
            '--ripple-color',
            value === 'X' ? 'var(--x-color)' : 'var(--o-color)'
          );
          cell.style.setProperty('--impact-delay', `${impactDelay}ms`);
          cell.classList.remove('impact-ripple');
          // Force reflow so rapid consecutive drops in the same slot trigger cleanly
          void cell.offsetWidth;
          cell.classList.add('impact-ripple');
        } else {
          cell.classList.remove('impact-ripple');
        }
        cell.innerHTML = '';
        cell.appendChild(disc);
        cell.dataset.value = value;
      } else if (!value && existingValue !== '') {
        cell.innerHTML = '';
        cell.dataset.value = '';
        cell.classList.remove('impact-ripple');
      }

      const colFull = Connect4Engine.getDropRow(state.board, col) === -1;
      cell.disabled = roundOver || !canAct || colFull;
      cell.classList.toggle('last-move', idx === lastIdx);

      const winOrder = winLine ? winLine.indexOf(idx) : -1;
      cell.classList.toggle('win-cell', winOrder !== -1);
      if (winOrder !== -1) {
        cell.style.setProperty('--win-delay', `${winOrder * 85}ms`);
      } else {
        cell.style.removeProperty('--win-delay');
      }
    }

    updateConnect4Hover(state, canAct);
    requestAnimationFrame(() => updateConnect4WinLine(state));
  }

  function renderBoard() {
    const state = getActiveState();
    const isOnline = currentScreen === 'online' && onlineSnapshot;
    const isBotTurn = currentScreen === 'bot' && state.currentPlayer === getBotSymbol();
    const canAct =
      !isBotTurn &&
      (!isOnline ||
        (onlineSnapshot.phase === 'connected' && state.currentPlayer === onlineSnapshot.mySymbol));

    if (state.variant === 'ultimate') {
      renderUltimateBoard(state, canAct);
    } else if (state.variant === 'connect4') {
      renderConnect4Board(state, canAct);
    } else {
      renderClassicBoard(state, canAct);
    }
  }

  function renderTurnBadge(cls, symbol, pulse = false) {
    const pulseCls = pulse ? ' pulse' : '';
    if (isConnect4Active() && (symbol === 'X' || symbol === 'O')) {
      return `<span class="turn-badge ${cls} disc-badge${pulseCls}" aria-hidden="true"></span>`;
    }
    return `<span class="turn-badge ${cls}${pulseCls}" aria-hidden="true">${symbol}</span>`;
  }

  function renderStatusAndScores() {
    const state = getActiveState();
    const isOnline = currentScreen === 'online' && onlineSnapshot;
    const isBot = currentScreen === 'bot';
    const isUltimate = state.variant === 'ultimate';
    const isC4 = state.variant === 'connect4';
    const engine = getEngineForVariant(state.variant);

    const nameX = getPlayerName('X');
    const nameO = getPlayerName('O');

    els.badgeX.textContent = isC4 ? '' : 'X';
    els.badgeO.textContent = isC4 ? '' : 'O';
    els.badgeX.classList.toggle('badge-disc', isC4);
    els.badgeO.classList.toggle('badge-disc', isC4);

    els.labelX.textContent = nameX;
    els.labelO.textContent = nameO;
    els.scoreX.textContent = state.scores.X;
    els.scoreO.textContent = state.scores.O;
    els.scoreDraw.textContent = state.scores.draws;

    const roundOver = Boolean(state.winner || state.isDraw || state.matchWinner);
    const onlineDisconnected = Boolean(isOnline && onlineSnapshot.phase !== 'connected');
    const activeTurn = !roundOver && !onlineDisconnected ? state.currentPlayer : '';
    const winnerSymbol = state.matchWinner || state.winner || '';

    els.cardX.classList.toggle('active', activeTurn === 'X');
    els.cardO.classList.toggle('active', activeTurn === 'O');
    els.cardX.classList.toggle('waiting', activeTurn === 'O');
    els.cardO.classList.toggle('waiting', activeTurn === 'X');
    els.cardX.classList.toggle('winner-card', winnerSymbol === 'X');
    els.cardO.classList.toggle('winner-card', winnerSymbol === 'O');

    function updateTurnChip(chipEl, symbol) {
      chipEl.classList.remove('turn-chip-x', 'turn-chip-o', 'turn-chip-win');
      if (winnerSymbol === symbol) {
        chipEl.textContent = state.matchWinner === symbol ? 'CHAMPION' : 'SIEGER';
        chipEl.classList.add('turn-chip-win');
        chipEl.classList.remove('hidden');
        return;
      }
      if (activeTurn === symbol) {
        if (isBot) {
          chipEl.textContent = symbol === getBotSymbol() ? 'ZIEHT...' : 'DU DRAN';
        } else if (isOnline) {
          chipEl.textContent = symbol === onlineSnapshot.mySymbol ? 'DU DRAN' : 'AM ZUG';
        } else {
          chipEl.textContent = 'AM ZUG';
        }
        chipEl.classList.add(symbol === 'X' ? 'turn-chip-x' : 'turn-chip-o');
        chipEl.classList.remove('hidden');
        return;
      }
      chipEl.classList.add('hidden');
    }

    updateTurnChip(els.turnChipX, 'X');
    updateTurnChip(els.turnChipO, 'O');

    const boardFrameState = winnerSymbol ? 'WIN' : activeTurn;
    els.classicBoardWrapper.setAttribute('data-active-turn', boardFrameState);
    els.ultimateBoardWrapper.setAttribute('data-active-turn', boardFrameState);
    els.connect4BoardWrapper.setAttribute('data-active-turn', boardFrameState);

    const target = engine.MATCH_TARGETS[state.mode];
    const modeLabel = target ? ` · Ziel: ${target} Siege` : '';
    els.roundMeta.textContent = `Runde ${state.round}${modeLabel}`;

    if (isUltimate && !roundOver && !onlineDisconnected) {
      els.ultimateTargetPill.classList.remove('hidden', 'free', 'forced-x', 'forced-o');
      if (state.activeBoard === null) {
        els.ultimateTargetPill.textContent = 'Freie Wahl';
        els.ultimateTargetPill.classList.add('free');
      } else {
        els.ultimateTargetPill.textContent = BOARD_POSITION_NAMES[state.activeBoard];
        els.ultimateTargetPill.classList.add(state.currentPlayer === 'X' ? 'forced-x' : 'forced-o');
      }
    } else {
      els.ultimateTargetPill.classList.add('hidden');
    }

    if (state.matchWinner) {
      const champ = getPlayerName(state.matchWinner);
      const prefix = state.winReason === 'timeout' ? 'Zeit abgelaufen! ' : '';
      els.statusBar.setAttribute('data-turn-state', 'win');
      els.statusText.innerHTML = `<span class="turn-badge win" aria-hidden="true">✓</span><span>${prefix}<strong>${escapeHtml(champ)} (${getSymbolLabel(state.matchWinner)})</strong> gewinnt das Match!</span>`;
      els.nextRoundBtn.textContent = 'Neues Match starten';
    } else if (state.winner) {
      const winnerName = getPlayerName(state.winner);
      const prefix = state.winReason === 'timeout' ? 'Zeit abgelaufen! ' : '';
      els.statusBar.setAttribute('data-turn-state', 'win');
      els.statusText.innerHTML = `<span class="turn-badge win" aria-hidden="true">✓</span><span>${prefix}<strong>${escapeHtml(winnerName)} (${getSymbolLabel(state.winner)})</strong> gewinnt die Runde!</span>`;
      els.nextRoundBtn.textContent = 'Nächste Runde';
    } else if (state.isDraw) {
      els.statusBar.setAttribute('data-turn-state', 'draw');
      els.statusText.innerHTML = `<span class="turn-badge draw" aria-hidden="true">=</span><span><strong>Unentschieden!</strong> Keiner gewinnt.</span>`;
      els.nextRoundBtn.textContent = 'Nächste Runde';
    } else if (isOnline) {
      const activeName = getPlayerName(state.currentPlayer);
      const cls = state.currentPlayer === 'X' ? 'x' : 'o';
      if (onlineDisconnected) {
        els.statusBar.setAttribute('data-turn-state', 'draw');
        els.statusText.innerHTML = `<span class="turn-badge draw" aria-hidden="true">…</span><span>${escapeHtml(onlineSnapshot.statusMessage)}</span>`;
      } else if (state.currentPlayer === onlineSnapshot.mySymbol) {
        els.statusBar.setAttribute('data-turn-state', cls);
        els.statusText.innerHTML = `${renderTurnBadge(cls, onlineSnapshot.mySymbol, true)}<span><strong>Du bist dran!</strong></span>`;
      } else {
        els.statusBar.setAttribute('data-turn-state', cls);
        els.statusText.innerHTML = `${renderTurnBadge(cls, state.currentPlayer, true)}<span><strong>${escapeHtml(activeName)}</strong> ist dran...</span>`;
      }
      els.nextRoundBtn.textContent = 'Nächste Runde';
    } else if (isBot) {
      const cls = state.currentPlayer === 'X' ? 'x' : 'o';
      els.statusBar.setAttribute('data-turn-state', cls);
      if (state.currentPlayer === getBotSymbol()) {
        els.statusText.innerHTML = `${renderTurnBadge(cls, state.currentPlayer, true)}<span><strong>${escapeHtml(getBotLabel())}</strong> zieht...</span>`;
      } else {
        els.statusText.innerHTML = `${renderTurnBadge(cls, state.currentPlayer, true)}<span><strong>Du bist dran!</strong></span>`;
      }
      els.nextRoundBtn.textContent = 'Runde neu starten';
    } else {
      const activeName = getPlayerName(state.currentPlayer);
      const cls = state.currentPlayer === 'X' ? 'x' : 'o';
      els.statusBar.setAttribute('data-turn-state', cls);
      els.statusText.innerHTML = `${renderTurnBadge(cls, state.currentPlayer, true)}<span><strong>${escapeHtml(activeName)}</strong> ist dran</span>`;
      els.nextRoundBtn.textContent = 'Runde neu starten';
    }

    if (isOnline) {
      els.undoBtn.disabled = true;
      els.nextRoundBtn.disabled = !roundOver || onlineSnapshot.phase !== 'connected';
      els.resetMatchBtn.disabled = onlineSnapshot.phase !== 'connected';
    } else if (isBot) {
      const canUndoBot =
        !roundOver &&
        (state.currentPlayer === getBotSymbol()
          ? state.history.length >= 1
          : state.history.length >= 2);
      els.undoBtn.disabled = !canUndoBot;
      els.nextRoundBtn.disabled = false;
      els.resetMatchBtn.disabled = false;
    } else {
      els.undoBtn.disabled = state.history.length === 0 || roundOver;
      els.nextRoundBtn.disabled = false;
      els.resetMatchBtn.disabled = false;
    }

    if (isUltimate) {
      els.keyboardHint.innerHTML = isOnline
        ? 'Dein Zug bestimmt das nächste aktive Teilfeld. <kbd>Leertaste</kbd> startet nach Rundenende die nächste Runde.'
        : 'Dein Zug bestimmt das nächste aktive Teilfeld. <kbd>Strg+Z</kbd> macht den letzten Zug rückgängig, <kbd>Leertaste</kbd> startet die nächste Runde.';
    } else if (isC4) {
      els.keyboardHint.innerHTML = isOnline
        ? 'Spalte antippen oder <kbd>←</kbd><kbd>→</kbd> + <kbd>Enter</kbd> / <kbd>1</kbd>–<kbd>7</kbd>.'
        : 'Spalte antippen oder <kbd>←</kbd><kbd>→</kbd> + <kbd>Enter</kbd> / <kbd>1</kbd>–<kbd>7</kbd>. <kbd>Strg+Z</kbd> rückgängig.';
    } else {
      els.keyboardHint.innerHTML =
        'Tipp: Du kannst auch die Tasten <kbd>1</kbd>–<kbd>9</kbd> für die Felder und <kbd>Leertaste</kbd> für die nächste Runde nutzen.';
    }
  }

  function scheduleBotTurnIfNeeded() {
    if (currentScreen !== 'bot' || !Bot) {
      cancelPendingBotMove();
      return;
    }
    const roundOver = Boolean(localState.winner || localState.isDraw || localState.matchWinner);
    if (roundOver || localState.currentPlayer !== getBotSymbol()) {
      cancelPendingBotMove();
      return;
    }
    if (botMoveTimeout) return;

    const scheduledRound = localState.round;
    const scheduledPly = localState.history.length;
    const delayMs = localState.variant === 'classic' || !localState.variant ? 380 : 320;

    botMoveTimeout = setTimeout(() => {
      botMoveTimeout = null;
      if (currentScreen !== 'bot') return;
      if (localState.round !== scheduledRound || localState.history.length !== scheduledPly) return;
      if (localState.winner || localState.isDraw || localState.matchWinner) return;
      if (localState.currentPlayer !== getBotSymbol()) return;

      const movingSymbol = localState.currentPlayer;
      const move = Bot.chooseMove(localState, prefs.botDifficulty);
      if (move === null || move === undefined) return;

      const result =
        localState.variant === 'ultimate'
          ? UltimateEngine.makeMove(localState, move.boardIndex, move.cellIndex)
          : localState.variant === 'connect4'
          ? Connect4Engine.makeMove(localState, move)
          : ClassicEngine.makeMove(localState, move);

      if (!result.ok) return;
      localState = result.state;
      if (localState.variant === 'connect4') {
        playConnect4MoveSound(localState, movingSymbol);
      } else if (localState.winner) {
        playTone('win');
      } else if (localState.isDraw) {
        playTone('draw');
      } else {
        playTone(movingSymbol);
      }
      render();
    }, delayMs);
  }

  function formatTimerMs(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function stopTurnTimer() {
    if (turnTimerInterval) {
      clearInterval(turnTimerInterval);
      turnTimerInterval = null;
    }
    turnTimerDeadline = null;
  }

  function resetTurnTimerKey() {
    stopTurnTimer();
    turnTimerKey = '';
  }

  function updateTurnTimerUi(remainingMs, limitMs, currentPlayer, expired) {
    els.turnTimerText.textContent = formatTimerMs(remainingMs);
    const pct = limitMs > 0 ? Math.max(0, Math.min(100, (remainingMs / limitMs) * 100)) : 0;
    els.turnTimerBar.style.width = `${pct}%`;

    const isCritical = !expired && remainingMs <= 10000;
    const isWarning = !expired && !isCritical && remainingMs <= 30000;

    els.turnTimerPill.classList.toggle('warning', isWarning);
    els.turnTimerPill.classList.toggle('critical', isCritical);
    els.turnTimerPill.classList.toggle('expired', expired);

    els.turnTimerBar.classList.toggle('turn-x', !isWarning && !isCritical && !expired && currentPlayer === 'X');
    els.turnTimerBar.classList.toggle('turn-o', !isWarning && !isCritical && !expired && currentPlayer === 'O');
    els.turnTimerBar.classList.toggle('warning', isWarning);
    els.turnTimerBar.classList.toggle('critical', isCritical);
    els.turnTimerBar.classList.toggle('expired', expired);
  }

  function handleTurnTimeoutExpired() {
    stopTurnTimer();
    cancelPendingBotMove();
    if (currentScreen === 'online' && onlineSession && onlineSnapshot) {
      const res = onlineSession.sendTimeout();
      if (res && res.ok) {
        playTone('timeout');
      }
      return;
    }
    if (currentScreen === 'local' || currentScreen === 'bot') {
      const res = getEngineForVariant(localState.variant).forfeitByTimeout(localState);
      if (res.ok) {
        localState = res.state;
        playTone('timeout');
        render();
      }
    }
  }

  function syncTurnTimer() {
    if (!isGameScreen()) {
      resetTurnTimerKey();
      return;
    }

    const state = getActiveState();
    const limitSec =
      state && typeof state.turnTimeLimitSec === 'number' ? state.turnTimeLimitSec : 120;
    const isOnline = currentScreen === 'online' && onlineSnapshot;
    const roundOver = Boolean(state.winner || state.isDraw || state.matchWinner);

    if (limitSec <= 0) {
      resetTurnTimerKey();
      els.turnTimerPill.classList.add('hidden');
      els.turnTimerTrack.classList.add('hidden');
      return;
    }

    els.turnTimerPill.classList.remove('hidden');
    els.turnTimerTrack.classList.remove('hidden');

    const limitMs = limitSec * 1000;
    const canRun = !roundOver && (!isOnline || onlineSnapshot.phase === 'connected');

    if (!canRun) {
      stopTurnTimer();
      turnTimerKey = '';
      if (state.winReason === 'timeout') {
        updateTurnTimerUi(0, limitMs, state.currentPlayer, true);
      } else {
        updateTurnTimerUi(limitMs, limitMs, state.currentPlayer, false);
      }
      return;
    }

    const phaseTag = isOnline ? onlineSnapshot.phase : currentScreen;
    const nextKey = `${currentScreen}:${state.variant || 'classic'}:${state.round}:${state.history.length}:${state.currentPlayer}:${limitSec}:${phaseTag}`;

    if (turnTimerKey !== nextKey || !turnTimerDeadline) {
      stopTurnTimer();
      turnTimerKey = nextKey;
      turnTimerDeadline = Date.now() + limitMs;
      updateTurnTimerUi(limitMs, limitMs, state.currentPlayer, false);

      turnTimerInterval = setInterval(() => {
        if (!turnTimerDeadline) return;
        const remaining = turnTimerDeadline - Date.now();
        if (remaining <= 0) {
          updateTurnTimerUi(0, limitMs, state.currentPlayer, true);
          handleTurnTimeoutExpired();
        } else {
          updateTurnTimerUi(remaining, limitMs, state.currentPlayer, false);
        }
      }, 200);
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
    renderVariantSelector();
    renderBotSetup();
    renderHeaderAndViews();
    renderLobby();
    if (isGameScreen()) {
      renderOnlineBanner();
      renderBoard();
      renderStatusAndScores();
    }
    syncTurnTimer();
    scheduleBotTurnIfNeeded();
  }

  function getOnlineMoveKey(state) {
    if (state.variant === 'ultimate') {
      const lm = state.lastMove;
      return `${state.round}:${state.history.length}:${lm ? `${lm.boardIndex}-${lm.cellIndex}` : ''}:${state.winReason || ''}`;
    }
    if (state.variant === 'connect4') {
      const lm = state.lastMove;
      return `${state.round}:${state.history.length}:${lm ? lm.index : ''}:${state.winReason || ''}`;
    }
    return `${state.round}:${state.history.join(',')}:${state.winReason || ''}`;
  }

  function handleOnlineUpdate(snap) {
    const prevKey = prevOnlineMoveKey;
    const nextState = snap.state;
    const nextKey = getOnlineMoveKey(nextState);

    onlineSnapshot = snap;

    if (snap.phase === 'connected' && currentScreen === 'lobby') {
      prevOnlineMoveKey = nextKey;
      prefs.game = nextState.variant === 'connect4' ? 'connect4' : 'tictactoe';
      currentScreen = 'online';
    } else if (snap.phase === 'error' && currentScreen === 'lobby') {
      cleanupOnlineSession();
      onlineSnapshot = snap;
    } else if (nextKey !== prevKey) {
      if (nextState.winReason === 'timeout') {
        playTone('timeout');
      } else if (nextState.history.length > 0) {
        let mover = null;
        if (nextState.variant === 'ultimate' || nextState.variant === 'connect4') {
          mover = nextState.lastMove ? nextState.lastMove.player : null;
        } else {
          const lastIdx = nextState.history[nextState.history.length - 1];
          mover = nextState.board[lastIdx];
        }
        if (nextState.variant === 'connect4' && mover) {
          if (mover !== snap.mySymbol) {
            playConnect4MoveSound(nextState, mover);
          }
        } else if (nextState.winner) {
          playTone('win');
        } else if (nextState.isDraw) {
          playTone('draw');
        } else if (mover && mover !== snap.mySymbol) {
          playTone(mover);
        }
      }
      prevOnlineMoveKey = nextKey;
    } else {
      prevOnlineMoveKey = nextKey;
    }

    render();
  }

  function extractRoomCodeFromQrText(raw) {
    const text = String(raw || '').trim();
    if (!text) return '';
    try {
      const parsed = new URL(text);
      const param = parsed.searchParams.get('room');
      if (param) return Online.normalizeRoomCode(param);
    } catch {
      // Not a full URL; fall through to raw room code parsing
    }
    const match = text.match(/room=([A-Za-z0-9]+)/i);
    if (match) return Online.normalizeRoomCode(match[1]);
    return Online.normalizeRoomCode(text);
  }

  function openQrShareModal() {
    if (!onlineSnapshot || !QR) return;
    const code = onlineSnapshot.roomCode;
    els.modalQrContainer.innerHTML = QR.generate(getInviteUrl(code)).toSvg();
    els.modalRoomCode.textContent = code;
    els.qrShareModal.classList.remove('hidden');
  }

  function closeQrShareModal() {
    els.qrShareModal.classList.add('hidden');
  }

  function stopQrScannerStream() {
    if (qrScanTimer) {
      clearInterval(qrScanTimer);
      qrScanTimer = null;
    }
    if (qrStream) {
      qrStream.getTracks().forEach((t) => t.stop());
      qrStream = null;
    }
    els.qrVideo.srcObject = null;
  }

  function closeQrScanner() {
    stopQrScannerStream();
    els.qrScannerModal.classList.add('hidden');
  }

  function handleScannedQrText(rawText) {
    const code = extractRoomCodeFromQrText(rawText);
    if (!code || code.length < 4) {
      els.qrScannerStatus.textContent = 'Kein gültiger Tic-Tac-Toe-Raumcode erkannt.';
      return false;
    }
    closeQrScanner();
    els.joinRoomCodeInput.value = code;
    startOnlineGuest(code);
    return true;
  }

  let scanCanvas = null;
  let scanCtx = null;
  let barcodeDetectorInstance = null;
  let qrScanInFlight = false;
  let qrScanTick = 0;

  function getBarcodeDetector() {
    if (barcodeDetectorInstance !== null) return barcodeDetectorInstance || null;
    try {
      if (typeof window.BarcodeDetector === 'function') {
        barcodeDetectorInstance = new window.BarcodeDetector({ formats: ['qr_code'] });
        return barcodeDetectorInstance;
      }
    } catch {
      // Ignore unsupported BarcodeDetector
    }
    barcodeDetectorInstance = false;
    return null;
  }

  function decodeRegionWithJsQr(source, sx, sy, sw, sh, maxOutDim) {
    if (typeof window.jsQR !== 'function' || sw < 16 || sh < 16) return null;
    const scale = Math.min(1, maxOutDim / Math.max(sw, sh));
    const w = Math.max(16, Math.round(sw * scale));
    const h = Math.max(16, Math.round(sh * scale));

    if (!scanCanvas) {
      scanCanvas = document.createElement('canvas');
      scanCtx = scanCanvas.getContext('2d', { willReadFrequently: true });
    }
    if (scanCanvas.width !== w || scanCanvas.height !== h) {
      scanCanvas.width = w;
      scanCanvas.height = h;
    }

    scanCtx.drawImage(source, sx, sy, sw, sh, 0, 0, w, h);
    const imgData = scanCtx.getImageData(0, 0, w, h);
    const result = window.jsQR(imgData.data, w, h, { inversionAttempts: 'attemptBoth' });
    return result && result.data ? result.data : null;
  }

  async function detectQrOnElement(source, width, height, passIndex = 0) {
    if (!width || !height) return null;

    // 1. Native hardware BarcodeDetector when supported
    const detector = getBarcodeDetector();
    if (detector) {
      try {
        const codes = await detector.detect(source);
        if (codes && codes.length > 0 && codes[0].rawValue) {
          return codes[0].rawValue;
        }
      } catch {
        // Fall back cleanly to jsQR
      }
    }

    // 2. Center square crop matching the visible square scanner viewport
    const minSide = Math.min(width, height);
    const sqX = Math.floor((width - minSide) / 2);
    const sqY = Math.floor((height - minSide) / 2);
    const centerResult = decodeRegionWithJsQr(source, sqX, sqY, minSide, minSide, 720);
    if (centerResult) return centerResult;

    // 3. Alternate between tighter reticle zoom crop (distant/small QR) and full frame (close/wide QR)
    if (passIndex % 2 === 0) {
      const zoomSide = Math.floor(minSide * 0.68);
      const zx = Math.floor((width - zoomSide) / 2);
      const zy = Math.floor((height - zoomSide) / 2);
      const zoomResult = decodeRegionWithJsQr(source, zx, zy, zoomSide, zoomSide, 640);
      if (zoomResult) return zoomResult;
    } else {
      const fullResult = decodeRegionWithJsQr(source, 0, 0, width, height, 840);
      if (fullResult) return fullResult;
    }

    return null;
  }

  function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = (err) => {
        URL.revokeObjectURL(url);
        reject(err);
      };
      img.src = url;
    });
  }

  async function openQrScanner() {
    stopQrScannerStream();
    els.qrScannerModal.classList.remove('hidden');
    els.qrScannerStatus.textContent = 'Kamera wird gestartet...';

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      els.qrScannerStatus.textContent =
        'Kein Kamerazugriff verfügbar. Wähle unten ein QR-Code-Bild aus.';
      return;
    }

    try {
      try {
        qrStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });
      } catch {
        qrStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false
        });
      }

      // Enable continuous autofocus where supported
      try {
        const track = qrStream.getVideoTracks()[0];
        if (track && typeof track.applyConstraints === 'function') {
          await track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] });
        }
      } catch {
        // Optional autofocus constraint not supported on all cameras
      }

      els.qrVideo.srcObject = qrStream;
      await els.qrVideo.play();
      els.qrScannerStatus.textContent = 'Kamera aktiv — halte den QR-Code in das Feld...';

      qrScanInFlight = false;
      qrScanTick = 0;

      qrScanTimer = setInterval(async () => {
        if (!qrStream || qrScanInFlight) return;
        if (els.qrVideo.readyState < 2 || !els.qrVideo.videoWidth || !els.qrVideo.videoHeight) {
          return;
        }
        qrScanInFlight = true;
        try {
          const decoded = await detectQrOnElement(
            els.qrVideo,
            els.qrVideo.videoWidth,
            els.qrVideo.videoHeight,
            qrScanTick++
          );
          if (decoded) {
            handleScannedQrText(decoded);
          }
        } catch {
          // Ignore single-frame detection errors
        } finally {
          qrScanInFlight = false;
        }
      }, 160);
    } catch {
      els.qrScannerStatus.textContent =
        'Kamerazugriff verweigert oder keine Kamera gefunden. Wähle ein QR-Code-Bild aus.';
    }
  }

  async function handleQrImageFile(file) {
    if (!file) return;
    els.qrScannerStatus.textContent = 'Bild wird analysiert...';
    try {
      const img = await loadImageFromFile(file);
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;

      let decoded = await detectQrOnElement(img, w, h, 1);
      if (!decoded) {
        decoded = decodeRegionWithJsQr(img, 0, 0, w, h, 1400);
      }
      if (!decoded) {
        decoded = decodeRegionWithJsQr(img, 0, 0, w, h, 640);
      }

      if (decoded) {
        handleScannedQrText(decoded);
      } else {
        els.qrScannerStatus.textContent =
          'Im Bild wurde kein QR-Code erkannt. Bitte ein schärferes Bild wählen.';
      }
    } catch {
      els.qrScannerStatus.textContent = 'Bild konnte nicht ausgewertet werden.';
    }
  }

  function startOnlineHost() {
    cleanupOnlineSession();
    const myName = (els.onlineNameInput.value || '').trim() || 'Spieler 1';
    prefs.onlineName = myName;
    if (prefs.game !== 'connect4') {
      prefs.variant = els.onlineVariantSelect.value === 'ultimate' ? 'ultimate' : 'classic';
    }
    prefs.turnTimeLimitSec = Number(els.onlineTurnTimerSelect.value);
    prefs.starterMode = els.onlineStarterModeSelect.value;
    savePrefs();

    onlineSession = Online.createOnlineSession({
      role: 'host',
      variant: prefs.game === 'connect4' ? 'connect4' : prefs.variant,
      playerName: myName,
      mode: els.onlineMatchModeSelect.value,
      starterMode: prefs.starterMode,
      turnTimeLimitSec: prefs.turnTimeLimitSec,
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

  function handleClassicCellClick(index) {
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

    if (currentScreen !== 'local' && currentScreen !== 'bot') return;
    if (localState.variant === 'ultimate' || localState.variant === 'connect4') return;
    if (currentScreen === 'bot' && localState.currentPlayer === getBotSymbol()) return;

    const movingPlayer = localState.currentPlayer;
    const result = ClassicEngine.makeMove(localState, index);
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

  function handleConnect4ColClick(col) {
    if (currentScreen === 'online' && onlineSession) {
      if (onlineSnapshot.state.variant !== 'connect4') return;
      const movingSymbol = onlineSnapshot.mySymbol;
      const res = onlineSession.sendMove(col);
      if (!res.ok) return;
      playConnect4MoveSound(res.state, movingSymbol);
      return;
    }

    if (currentScreen !== 'local' && currentScreen !== 'bot') return;
    if (localState.variant !== 'connect4') return;
    if (currentScreen === 'bot' && localState.currentPlayer === getBotSymbol()) return;

    const movingPlayer = localState.currentPlayer;
    const result = Connect4Engine.makeMove(localState, col);
    if (!result.ok) return;

    localState = result.state;
    playConnect4MoveSound(localState, movingPlayer);
    render();
  }

  function handleUltimateCellClick(boardIndex, cellIndex) {
    if (currentScreen === 'online' && onlineSession) {
      const movingSymbol = onlineSnapshot.mySymbol;
      const res = onlineSession.sendMove(boardIndex, cellIndex);
      if (!res.ok) return;
      const st = res.state;
      if (st.winner) playTone('win');
      else if (st.isDraw) playTone('draw');
      else playTone(movingSymbol);
      return;
    }

    if (currentScreen !== 'local' && currentScreen !== 'bot') return;
    if (localState.variant !== 'ultimate') return;
    if (currentScreen === 'bot' && localState.currentPlayer === getBotSymbol()) return;

    const movingPlayer = localState.currentPlayer;
    const result = UltimateEngine.makeMove(localState, boardIndex, cellIndex);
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

  function performUndo() {
    if (currentScreen !== 'local' && currentScreen !== 'bot') return;
    const engine = getEngineForVariant(localState.variant);

    if (currentScreen === 'bot') {
      cancelPendingBotMove();
      const isBotsTurnNow = localState.currentPlayer === getBotSymbol();
      if (isBotsTurnNow) {
        const r1 = engine.undoMove(localState);
        if (r1.ok) {
          localState = r1.state;
          render();
        }
      } else if (localState.history.length >= 2) {
        const r1 = engine.undoMove(localState);
        if (r1.ok) {
          const r2 = engine.undoMove(r1.state);
          if (r2.ok) {
            localState = r2.state;
            render();
          }
        }
      }
      return;
    }

    const res = engine.undoMove(localState);
    if (res.ok) {
      localState = res.state;
      render();
    }
  }

  function setVariant(variant) {
    const cleanVariant = variant === 'ultimate' ? 'ultimate' : 'classic';
    if (prefs.variant === cleanVariant && localState.variant === cleanVariant) return;
    prefs.variant = cleanVariant;
    savePrefs();
    cancelPendingBotMove();
    resetTurnTimerKey();
    localState = createLocalState(cleanVariant);
    render();
  }

  function setBotDifficulty(diff) {
    if (!BOT_DIFF_META[diff]) return;
    prefs.botDifficulty = diff;
    savePrefs();
    renderBotSetup();
    if (currentScreen === 'bot') {
      renderHeaderAndViews();
      renderStatusAndScores();
    }
  }

  function bindEvents() {
    els.playerXNameInput.value = prefs.nameX;
    els.playerONameInput.value = prefs.nameO;
    els.botPlayerNameInput.value = prefs.botPlayerName;
    els.botDifficultySelect.value = prefs.botDifficulty;
    els.botMatchModeSelect.value = prefs.mode;
    els.botTurnTimerSelect.value = String(prefs.turnTimeLimitSec);
    els.matchModeSelect.value = prefs.mode;
    els.turnTimerSelect.value = String(prefs.turnTimeLimitSec);
    els.starterModeSelect.value = prefs.starterMode;
    els.alternateStarterToggle.checked = prefs.alternateStarter;
    els.onlineNameInput.value = prefs.onlineName;
    els.onlineMatchModeSelect.value = prefs.mode;
    els.onlineTurnTimerSelect.value = String(prefs.turnTimeLimitSec);
    els.onlineStarterModeSelect.value = prefs.starterMode;
    els.onlineAlternateStarterToggle.checked = prefs.alternateStarter;
    els.onlineVariantSelect.value = prefs.variant;
    els.localVariantSelect.value = prefs.variant;

    els.chooseGameTttBtn.addEventListener('click', () => {
      prefs.game = 'tictactoe';
      savePrefs();
      setScreen('menu');
    });

    els.chooseGameC4Btn.addEventListener('click', () => {
      prefs.game = 'connect4';
      savePrefs();
      setScreen('menu');
    });

    els.variantClassicBtn.addEventListener('click', () => setVariant('classic'));
    els.variantUltimateBtn.addEventListener('click', () => setVariant('ultimate'));
    els.botVariantClassicBtn.addEventListener('click', () => setVariant('classic'));
    els.botVariantUltimateBtn.addEventListener('click', () => setVariant('ultimate'));

    els.chooseBotBtn.addEventListener('click', () => {
      setScreen('bot_setup');
    });

    els.botPlayerNameInput.addEventListener('input', (e) => {
      prefs.botPlayerName = e.target.value;
      savePrefs();
    });

    els.botDiffEasyBtn.addEventListener('click', () => setBotDifficulty('easy'));
    els.botDiffMediumBtn.addEventListener('click', () => setBotDifficulty('medium'));
    els.botDiffHardBtn.addEventListener('click', () => setBotDifficulty('hard'));

    els.botSymbolXBtn.addEventListener('click', () => {
      prefs.botHumanSymbol = 'X';
      savePrefs();
      renderBotSetup();
    });

    els.botSymbolOBtn.addEventListener('click', () => {
      prefs.botHumanSymbol = 'O';
      savePrefs();
      renderBotSetup();
    });

    els.botSymbolRandomBtn.addEventListener('click', () => {
      prefs.botHumanSymbol = 'random';
      savePrefs();
      renderBotSetup();
    });

    els.botMatchModeSelect.addEventListener('change', (e) => {
      prefs.mode = e.target.value;
      els.matchModeSelect.value = prefs.mode;
      els.onlineMatchModeSelect.value = prefs.mode;
      savePrefs();
    });

    els.botTurnTimerSelect.addEventListener('change', (e) => {
      prefs.turnTimeLimitSec = Number(e.target.value);
      els.turnTimerSelect.value = String(prefs.turnTimeLimitSec);
      els.onlineTurnTimerSelect.value = String(prefs.turnTimeLimitSec);
      savePrefs();
    });

    els.startBotGameBtn.addEventListener('click', () => {
      prefs.botPlayerName = (els.botPlayerNameInput.value || '').trim() || 'Du';
      prefs.mode = els.botMatchModeSelect.value;
      prefs.turnTimeLimitSec = Number(els.botTurnTimerSelect.value);
      savePrefs();
      setScreen('bot');
    });

    els.botDifficultySelect.addEventListener('change', (e) => {
      setBotDifficulty(e.target.value);
    });

    els.onlineVariantSelect.addEventListener('change', (e) => {
      prefs.variant = e.target.value === 'ultimate' ? 'ultimate' : 'classic';
      savePrefs();
      renderVariantSelector();
    });

    els.onlineTurnTimerSelect.addEventListener('change', (e) => {
      prefs.turnTimeLimitSec = Number(e.target.value);
      els.turnTimerSelect.value = String(prefs.turnTimeLimitSec);
      els.botTurnTimerSelect.value = String(prefs.turnTimeLimitSec);
      savePrefs();
    });

    els.localVariantSelect.addEventListener('change', (e) => {
      setVariant(e.target.value);
    });

    els.chooseLocalBtn.addEventListener('click', () => {
      setScreen('local');
    });

    els.chooseOnlineBtn.addEventListener('click', () => {
      setScreen('lobby');
    });

    els.backToMenuBtn.addEventListener('click', () => {
      if (currentScreen === 'menu') {
        setScreen('game_select');
      } else {
        setScreen('menu');
      }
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

    els.showGameQrBtn.addEventListener('click', openQrShareModal);
    els.closeQrShareBtn.addEventListener('click', closeQrShareModal);
    els.qrShareModal.addEventListener('click', (e) => {
      if (e.target === els.qrShareModal) closeQrShareModal();
    });
    els.modalCopyInviteBtn.addEventListener('click', () => {
      if (onlineSnapshot) {
        copyTextWithFeedback(
          els.modalCopyInviteBtn,
          getInviteUrl(onlineSnapshot.roomCode),
          'Einladungslink kopieren'
        );
      }
    });

    els.scanQrBtn.addEventListener('click', openQrScanner);
    els.closeQrScannerBtn.addEventListener('click', closeQrScanner);
    els.qrScannerModal.addEventListener('click', (e) => {
      if (e.target === els.qrScannerModal) closeQrScanner();
    });
    els.qrFileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      handleQrImageFile(file);
      e.target.value = '';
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
        handleClassicCellClick(idx);
      });
    });

    els.ultimateBoard.addEventListener('click', (e) => {
      const btn = e.target.closest('.u-cell');
      if (!btn || btn.disabled) return;
      const b = Number(btn.dataset.board);
      const c = Number(btn.dataset.cell);
      handleUltimateCellClick(b, c);
    });

    els.connect4ColBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.c4-col-indicator');
      if (!btn) return;
      handleConnect4ColClick(Number(btn.dataset.col));
    });

    els.connect4ColBar.addEventListener('pointerover', (e) => {
      const btn = e.target.closest('.c4-col-indicator');
      if (!btn) return;
      const col = Number(btn.dataset.col);
      if (col === c4HoverCol) return;
      c4HoverCol = col;
      const state = getActiveState();
      if (state.variant !== 'connect4') return;
      const isOnline = currentScreen === 'online' && onlineSnapshot;
      const isBotTurn = currentScreen === 'bot' && state.currentPlayer === getBotSymbol();
      const canAct =
        !isBotTurn &&
        (!isOnline ||
          (onlineSnapshot.phase === 'connected' && state.currentPlayer === onlineSnapshot.mySymbol));
      updateConnect4Hover(state, canAct);
    });

    els.connect4ColBar.addEventListener('pointerleave', () => {
      if (c4HoverCol === -1) return;
      c4HoverCol = -1;
      const state = getActiveState();
      if (state.variant !== 'connect4') return;
      updateConnect4Hover(state, false);
    });

    els.connect4Board.addEventListener('click', (e) => {
      const btn = e.target.closest('.c4-cell');
      if (!btn || btn.disabled) return;
      const col = Number(btn.dataset.col);
      handleConnect4ColClick(col);
    });

    els.connect4Board.addEventListener('pointerover', (e) => {
      const btn = e.target.closest('.c4-cell');
      if (!btn) return;
      const col = Number(btn.dataset.col);
      if (col === c4HoverCol) return;
      c4HoverCol = col;
      const state = getActiveState();
      if (state.variant !== 'connect4') return;
      const isOnline = currentScreen === 'online' && onlineSnapshot;
      const isBotTurn = currentScreen === 'bot' && state.currentPlayer === getBotSymbol();
      const canAct =
        !isBotTurn &&
        (!isOnline ||
          (onlineSnapshot.phase === 'connected' && state.currentPlayer === onlineSnapshot.mySymbol));
      updateConnect4Hover(state, canAct);
    });

    els.connect4Board.addEventListener('pointerleave', () => {
      if (c4HoverCol === -1) return;
      c4HoverCol = -1;
      const state = getActiveState();
      if (state.variant !== 'connect4') return;
      updateConnect4Hover(state, false);
    });

    els.undoBtn.addEventListener('click', () => {
      cancelPendingC4Audio();
      performUndo();
    });

    els.nextRoundBtn.addEventListener('click', () => {
      cancelPendingC4Audio();
      if (currentScreen === 'online' && onlineSession) {
        onlineSession.sendNextRound();
        return;
      }
      cancelPendingBotMove();
      resetTurnTimerKey();
      if (currentScreen === 'bot' && localState.matchWinner) {
        activeBotHumanSymbol = resolveBotHumanSymbol();
      }
      localState = getEngineForVariant(localState.variant).startNextRound(localState);
      render();
    });

    els.resetMatchBtn.addEventListener('click', () => {
      cancelPendingC4Audio();
      if (currentScreen === 'online' && onlineSession) {
        resetTurnTimerKey();
        onlineSession.sendResetMatch();
        return;
      }
      cancelPendingBotMove();
      resetTurnTimerKey();
      if (currentScreen === 'bot') {
        activeBotHumanSymbol = resolveBotHumanSymbol();
      }
      localState = getEngineForVariant(localState.variant).resetMatch(localState);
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
      els.botMatchModeSelect.value = prefs.mode;
      els.onlineMatchModeSelect.value = prefs.mode;
      savePrefs();
      cancelPendingBotMove();
      resetTurnTimerKey();
      localState = createLocalState(localState.variant);
      render();
    });

    els.turnTimerSelect.addEventListener('change', (e) => {
      prefs.turnTimeLimitSec = Number(e.target.value);
      els.onlineTurnTimerSelect.value = String(prefs.turnTimeLimitSec);
      els.botTurnTimerSelect.value = String(prefs.turnTimeLimitSec);
      savePrefs();
      resetTurnTimerKey();
      localState = { ...localState, turnTimeLimitSec: prefs.turnTimeLimitSec };
      render();
    });

    els.starterModeSelect.addEventListener('change', (e) => {
      prefs.starterMode =
        e.target.value === 'O' || e.target.value === 'random' ? e.target.value : 'X';
      els.onlineStarterModeSelect.value = prefs.starterMode;
      savePrefs();
      cancelPendingBotMove();
      resetTurnTimerKey();
      localState = createLocalState(localState.variant, currentScreen);
      render();
    });

    els.onlineStarterModeSelect.addEventListener('change', (e) => {
      prefs.starterMode =
        e.target.value === 'O' || e.target.value === 'random' ? e.target.value : 'X';
      els.starterModeSelect.value = prefs.starterMode;
      savePrefs();
    });

    els.alternateStarterToggle.addEventListener('change', (e) => {
      prefs.alternateStarter = e.target.checked;
      savePrefs();
      localState = { ...localState, alternateStarter: prefs.alternateStarter };
      render();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeQrShareModal();
        closeQrScanner();
        return;
      }
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        return;
      }
      if (!isGameScreen()) return;

      const state = getActiveState();
      const roundOver = Boolean(state.winner || state.isDraw || state.matchWinner);
      if (state.variant === 'connect4' && !roundOver) {
        if (e.key >= '1' && e.key <= '7') {
          handleConnect4ColClick(Number(e.key) - 1);
          return;
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          const dir = e.key === 'ArrowRight' ? 1 : -1;
          let next = c4HoverCol < 0 ? (dir > 0 ? 0 : 6) : (c4HoverCol + dir + 7) % 7;
          for (let tries = 0; tries < 7; tries++) {
            if (Connect4Engine.getDropRow(state.board, next) !== -1) break;
            next = (next + dir + 7) % 7;
          }
          c4HoverCol = next;
          const isOnline = currentScreen === 'online' && onlineSnapshot;
          const isBotTurn = currentScreen === 'bot' && state.currentPlayer === getBotSymbol();
          const canAct =
            !isBotTurn &&
            (!isOnline ||
              (onlineSnapshot.phase === 'connected' &&
                state.currentPlayer === onlineSnapshot.mySymbol));
          updateConnect4Hover(state, canAct);
          return;
        }
        if ((e.key === 'ArrowDown' || e.key === 'Enter' || e.code === 'Space') && c4HoverCol >= 0) {
          e.preventDefault();
          handleConnect4ColClick(c4HoverCol);
          return;
        }
      } else if (state.variant !== 'ultimate' && state.variant !== 'connect4' && e.key >= '1' && e.key <= '9') {
        handleClassicCellClick(Number(e.key) - 1);
      } else if (e.code === 'Space' && roundOver) {
        e.preventDefault();
        cancelPendingC4Audio();
        if (currentScreen === 'online' && onlineSession) {
          onlineSession.sendNextRound();
        } else {
          cancelPendingBotMove();
          resetTurnTimerKey();
          if (currentScreen === 'bot' && localState.matchWinner) {
            activeBotHumanSymbol = resolveBotHumanSymbol();
          }
          localState = getEngineForVariant(localState.variant).startNextRound(localState);
          render();
        }
      } else if (
        (currentScreen === 'local' || currentScreen === 'bot') &&
        (e.key === 'z' || e.key === 'Z') &&
        (e.ctrlKey || e.metaKey)
      ) {
        e.preventDefault();
        cancelPendingC4Audio();
        performUndo();
      }
    });

    window.addEventListener('resize', () => {
      if (isConnect4Active()) {
        updateConnect4WinLine(getActiveState());
      }
    });

    window.addEventListener('beforeunload', () => {
      cancelPendingBotMove();
      cancelPendingC4Audio();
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

  buildUltimateBoardDom();
  buildConnect4BoardDom();
  bindEvents();
  checkInviteParam();
  render();
})();
