(function () {
  const ClassicEngine = window.TicTacToeEngine;
  const UltimateEngine = window.UltimateTicTacToeEngine;
  const Connect4Engine = window.Connect4Engine;
  const MuehleEngine = window.MuehleEngine;
  const Elo = window.KurzduellElo;
  const Bot = window.TicTacToeBot;
  const Online = window.TicTacToeOnline;
  const QR = window.TicTacToeQR;
  const STORAGE_KEY = 'ttt_local_duel_prefs_v1';
  const ELO_STORAGE_KEY = 'ttt_online_elo_v1';

  const BOT_DIFF_META = {
    easy: {
      label: 'Leicht',
      hint: 'Leicht: Spielt entspannt und macht Fehler — ideal zum Ausprobieren.',
      c4Hint: 'Leicht: Lässt Steine locker fallen und übersieht manchmal Vierer.',
      muehleHint: 'Leicht: Spielt entspannt und lässt offene Mühlen manchmal liegen.'
    },
    medium: {
      label: 'Mittel',
      hint: 'Mittel: Blockt Gefahren und spielt solide Taktik, bleibt aber schlagbar.',
      c4Hint: 'Mittel: Blockt direkte Vierer und baut solide Reihen auf.',
      muehleHint: 'Mittel: Blockt Mühlen und spielt taktisch, bleibt aber schlagbar.'
    },
    hard: {
      label: 'Schwer',
      hint: 'Schwer: Unschlagbar im 3×3 und starke Alpha-Beta-KI im Ultimate-Modus.',
      c4Hint: 'Schwer: Starke Alpha-Beta-KI mit Vorausplanung über mehrere Züge.',
      muehleHint: 'Schwer: Starke Alpha-Beta-KI mit Fokus auf Mühlen, Blockaden & Kreuzungen.'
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
    themeColorMeta: document.getElementById('themeColorMeta'),
    appShell: document.getElementById('appShell'),
    backToMenuBtn: document.getElementById('backToMenuBtn'),
    headerTitle: document.getElementById('headerTitle'),
    headerSubtitle: document.getElementById('headerSubtitle'),
    profileSettingsBtn: document.getElementById('profileSettingsBtn'),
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
    chooseGameMuehleBtn: document.getElementById('chooseGameMuehleBtn'),

    startMenuView: document.getElementById('startMenuView'),
    menuMarksTtt: document.getElementById('menuMarksTtt'),
    menuMarksC4: document.getElementById('menuMarksC4'),
    menuMarksMuehle: document.getElementById('menuMarksMuehle'),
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
    lobbyProfileCard: document.getElementById('lobbyProfileCard'),
    onlineNameInput: document.getElementById('onlineNameInput'),
    lobbySetupPanels: document.getElementById('lobbySetupPanels'),
    onlineRankedBtn: document.getElementById('onlineRankedBtn'),
    onlineUnrankedBtn: document.getElementById('onlineUnrankedBtn'),
    quickMatchVariantPill: document.getElementById('quickMatchVariantPill'),
    quickMatchVariantSeg: document.getElementById('quickMatchVariantSeg'),
    quickVariantClassicBtn: document.getElementById('quickVariantClassicBtn'),
    quickVariantUltimateBtn: document.getElementById('quickVariantUltimateBtn'),
    findRandomMatchBtn: document.getElementById('findRandomMatchBtn'),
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
    waitingRankedBadge: document.getElementById('waitingRankedBadge'),
    matchmakingMeta: document.getElementById('matchmakingMeta'),
    matchmakingVariantLabel: document.getElementById('matchmakingVariantLabel'),
    matchmakingTimer: document.getElementById('matchmakingTimer'),
    mmFallbackBox: document.getElementById('mmFallbackBox'),
    mmPlayBotBtn: document.getElementById('mmPlayBotBtn'),
    mmCreateRoomBtn: document.getElementById('mmCreateRoomBtn'),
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

    muehleBoardWrapper: document.getElementById('muehleBoardWrapper'),
    muehleTrayX: document.getElementById('muehleTrayX'),
    muehleTrayO: document.getElementById('muehleTrayO'),
    muehleTrayLabelX: document.getElementById('muehleTrayLabelX'),
    muehleTrayLabelO: document.getElementById('muehleTrayLabelO'),
    muehleTrayDotsX: document.getElementById('muehleTrayDotsX'),
    muehleTrayDotsO: document.getElementById('muehleTrayDotsO'),
    muehleTrayCountX: document.getElementById('muehleTrayCountX'),
    muehleTrayCountO: document.getElementById('muehleTrayCountO'),
    muehlePhasePill: document.getElementById('muehlePhasePill'),
    muehleStage: document.getElementById('muehleStage'),
    muehleLinesSvg: document.getElementById('muehleLinesSvg'),
    muehleFxSvg: document.getElementById('muehleFxSvg'),
    muehleNodes: document.getElementById('muehleNodes'),
    muehleFxLayer: document.getElementById('muehleFxLayer'),
    muehleBanner: document.getElementById('muehleBanner'),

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
    eloRowX: document.getElementById('eloRowX'),
    eloRowO: document.getElementById('eloRowO'),
    eloValueX: document.getElementById('eloValueX'),
    eloValueO: document.getElementById('eloValueO'),
    eloDeltaX: document.getElementById('eloDeltaX'),
    eloDeltaO: document.getElementById('eloDeltaO'),
    lobbyEloValue: document.getElementById('lobbyEloValue'),
    lobbyEloRank: document.getElementById('lobbyEloRank'),
    lobbyEloRecord: document.getElementById('lobbyEloRecord'),
    profileSettingsModal: document.getElementById('profileSettingsModal'),
    closeProfileSettingsBtn: document.getElementById('closeProfileSettingsBtn'),
    globalPlayerNameForm: document.getElementById('globalPlayerNameForm'),
    globalPlayerNameInput: document.getElementById('globalPlayerNameInput'),
    saveGlobalNameBtn: document.getElementById('saveGlobalNameBtn'),
    globalNameHint: document.getElementById('globalNameHint'),
    profileEloValue: document.getElementById('profileEloValue'),
    profileEloDelta: document.getElementById('profileEloDelta'),
    profileEloRank: document.getElementById('profileEloRank'),
    profileStatGames: document.getElementById('profileStatGames'),
    profileStatWins: document.getElementById('profileStatWins'),
    profileStatDraws: document.getElementById('profileStatDraws'),
    profileStatLosses: document.getElementById('profileStatLosses'),
    profileStatPeak: document.getElementById('profileStatPeak'),
    profileHistoryWrap: document.getElementById('profileHistoryWrap'),
    profileEloHistory: document.getElementById('profileEloHistory'),
    profileThemeToggleBtn: document.getElementById('profileThemeToggleBtn'),
    profileSoundToggleBtn: document.getElementById('profileSoundToggleBtn'),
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
  let muehleNodeRefs = [];
  let muehleEdgeHighlightRefs = new Map();
  let muehleTrayDotRefs = { X: [], O: [] };
  let muehleSelectedNode = -1;
  let muehleLastAnimatedKey = '';
  let muehleIntroKey = '';
  let muehleBannerTimer = null;
  let prefs = loadPrefs();
  let eloProfile = loadEloProfile();
  let appliedEloRoundKeys = new Set();
  let lastRoundEloResult = null;
  let globalNameHintTimer = null;
  let activeBotHumanSymbol = prefs.botHumanSymbol === 'O' ? 'O' : 'X';
  let currentScreen = 'game_select'; // 'game_select' | 'menu' | 'bot_setup' | 'lobby' | 'local' | 'bot' | 'online'
  let localState = createLocalState(prefs.variant);
  let onlineSession = null;
  let onlineSnapshot = null;
  let matchmaker = null;
  let matchmakingSnapshot = null;
  let matchmakingTickTimer = null;
  let activeMatchIsQuick = false;
  let prevOnlineMoveKey = '';
  let lastRenderedQrRoom = '';
  let qrStream = null;
  let qrScanTimer = null;
  let turnTimerInterval = null;
  let turnTimerDeadline = null;
  let turnTimerKey = '';
  let botMoveTimeout = null;
  let audioCtx = null;

  function loadEloProfile() {
    if (!Elo) {
      return {
        rating: 1200,
        peakRating: 1200,
        games: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        lastDelta: null,
        history: []
      };
    }
    try {
      const raw = localStorage.getItem(ELO_STORAGE_KEY);
      if (!raw) return Elo.createProfile();
      return Elo.createProfile(JSON.parse(raw));
    } catch {
      return Elo.createProfile();
    }
  }

  function saveEloProfile() {
    try {
      localStorage.setItem(ELO_STORAGE_KEY, JSON.stringify(eloProfile));
    } catch {
      // Ignore storage errors
    }
  }

  function getGameShortLabel(variant) {
    if (variant === 'ultimate') return 'Ultimate TTT';
    if (variant === 'connect4') return 'Vier Gewinnt';
    if (variant === 'muehle') return 'Mühle';
    return 'Tic-Tac-Toe';
  }

  function setDeltaChip(el, delta) {
    if (!el || !Elo) return;
    el.classList.remove('pos', 'neg', 'even', 'hidden');
    if (delta === null || delta === undefined) {
      el.classList.add('hidden');
      return;
    }
    const d = Math.round(Number(delta) || 0);
    el.textContent = Elo.formatDelta(d);
    if (d > 0) el.classList.add('pos');
    else if (d < 0) el.classList.add('neg');
    else el.classList.add('even');
  }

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
      onlineRanked: true,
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
        game:
          parsed.game === 'connect4'
            ? 'connect4'
            : parsed.game === 'muehle'
            ? 'muehle'
            : 'tictactoe',
        variant: parsed.variant === 'ultimate' ? 'ultimate' : 'classic',
        botDifficulty: BOT_DIFF_META[parsed.botDifficulty] ? parsed.botDifficulty : 'medium',
        botHumanSymbol: botSym,
        starterMode,
        onlineRanked: parsed.onlineRanked !== false,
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
    if (variant === 'muehle') return MuehleEngine;
    return ClassicEngine;
  }

  function getEffectiveVariant() {
    if (prefs.game === 'connect4') return 'connect4';
    if (prefs.game === 'muehle') return 'muehle';
    return prefs.variant;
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
      } else if (type === 'muehle_place_x') {
        playNote(240, now, 0.07, 0.12, 'triangle');
        playNote(490, now + 0.01, 0.04, 0.05, 'sine');
      } else if (type === 'muehle_place_o') {
        playNote(290, now, 0.07, 0.12, 'triangle');
        playNote(560, now + 0.01, 0.04, 0.05, 'sine');
      } else if (type === 'muehle_slide') {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(380, now + 0.12);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === 'muehle_fly') {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(310, now);
        osc.frequency.exponentialRampToValueAtTime(620, now + 0.16);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.28);
        gain.gain.setValueAtTime(0.075, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.31);
      } else if (type === 'muehle_mill') {
        playNote(523.25, now, 0.11, 0.085, 'triangle');
        playNote(659.25, now + 0.075, 0.12, 0.085, 'triangle');
        playNote(783.99, now + 0.15, 0.18, 0.095, 'sine');
        playNote(1046.5, now + 0.22, 0.22, 0.07, 'sine');
      } else if (type === 'muehle_capture') {
        playNote(460, now, 0.06, 0.09, 'triangle');
        playNote(270, now + 0.055, 0.12, 0.09, 'sine');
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

  function playMuehleMoveSound(state, player) {
    const lm = state.lastMove;
    if (state.winner) {
      playTone('win');
      return;
    }
    if (state.isDraw) {
      playTone('draw');
      return;
    }
    if (!lm) {
      playTone(player === 'O' ? 'muehle_place_o' : 'muehle_place_x');
      return;
    }
    if (lm.type === 'remove') {
      playTone('muehle_capture');
    } else if (lm.formedMills && lm.formedMills.length > 0) {
      playTone('muehle_mill');
    } else if (lm.type === 'move') {
      playTone(lm.isFly ? 'muehle_fly' : 'muehle_slide');
    } else {
      playTone(player === 'O' ? 'muehle_place_o' : 'muehle_place_x');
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

  function isMuehleContext() {
    if (isGameScreen()) {
      return getActiveState().variant === 'muehle';
    }
    return prefs.game === 'muehle';
  }

  function isDiscGameContext() {
    return isConnect4Context() || isMuehleContext();
  }

  function isUltimateActive() {
    const state = getActiveState();
    return isGameScreen() && state.variant === 'ultimate';
  }

  function isConnect4Active() {
    const state = getActiveState();
    return isGameScreen() && state.variant === 'connect4';
  }

  function isMuehleActive() {
    const state = getActiveState();
    return isGameScreen() && state.variant === 'muehle';
  }

  function isDiscGameActive() {
    return isConnect4Active() || isMuehleActive();
  }

  function getSymbolLabel(symbol) {
    if (isDiscGameActive()) {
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

  function getMuehleSvgPoint(idx) {
    const [gx, gy] = MuehleEngine.COORDS[idx];
    return {
      x: 30 + gx * 50,
      y: 30 + gy * 50
    };
  }

  function clearMuehleFx() {
    if (els.muehleFxSvg) els.muehleFxSvg.innerHTML = '';
    if (els.muehleFxLayer) els.muehleFxLayer.innerHTML = '';
    if (muehleBannerTimer) {
      clearTimeout(muehleBannerTimer);
      muehleBannerTimer = null;
    }
    if (els.muehleBanner) {
      els.muehleBanner.classList.add('hidden');
      els.muehleBanner.classList.remove('show');
    }
  }

  function buildMuehleBoardDom() {
    if (!MuehleEngine || !els.muehleLinesSvg || !els.muehleNodes) return;
    const SVG_NS = 'http://www.w3.org/2000/svg';
    els.muehleLinesSvg.innerHTML = '';
    els.muehleNodes.innerHTML = '';
    muehleNodeRefs = [];
    muehleEdgeHighlightRefs = new Map();

    // 3 concentric squares + 4 cross spokes
    const squares = [
      { x: 30, y: 30, size: 300, delay: 0 },
      { x: 80, y: 80, size: 200, delay: 90 },
      { x: 130, y: 130, size: 100, delay: 180 }
    ];
    for (const sq of squares) {
      const rect = document.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('x', String(sq.x));
      rect.setAttribute('y', String(sq.y));
      rect.setAttribute('width', String(sq.size));
      rect.setAttribute('height', String(sq.size));
      rect.setAttribute('rx', '2');
      rect.setAttribute('class', 'muehle-board-line');
      const perim = sq.size * 4;
      rect.style.strokeDasharray = String(perim);
      rect.style.setProperty('--dash-len', String(perim));
      rect.style.setProperty('--line-delay', `${sq.delay}ms`);
      els.muehleLinesSvg.appendChild(rect);
    }

    const spokes = [
      [180, 30, 180, 130, 240],
      [180, 230, 180, 330, 270],
      [30, 180, 130, 180, 300],
      [230, 180, 330, 180, 330]
    ];
    for (const [x1, y1, x2, y2, delay] of spokes) {
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('x1', String(x1));
      line.setAttribute('y1', String(y1));
      line.setAttribute('x2', String(x2));
      line.setAttribute('y2', String(y2));
      line.setAttribute('class', 'muehle-board-line');
      line.style.strokeDasharray = '100';
      line.style.setProperty('--dash-len', '100');
      line.style.setProperty('--line-delay', `${delay}ms`);
      els.muehleLinesSvg.appendChild(line);
    }

    // Highlightable edge overlays for selected stone valid neighbor paths
    for (const [a, b] of MuehleEngine.EDGES) {
      const p1 = getMuehleSvgPoint(a);
      const p2 = getMuehleSvgPoint(b);
      const hl = document.createElementNS(SVG_NS, 'line');
      hl.setAttribute('x1', String(p1.x));
      hl.setAttribute('y1', String(p1.y));
      hl.setAttribute('x2', String(p2.x));
      hl.setAttribute('y2', String(p2.y));
      hl.setAttribute('class', 'muehle-edge-highlight');
      els.muehleLinesSvg.appendChild(hl);
      muehleEdgeHighlightRefs.set(`${a}-${b}`, hl);
    }

    // 24 interactive intersection nodes
    for (let i = 0; i < MuehleEngine.POINTS; i++) {
      const { x, y } = getMuehleSvgPoint(i);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'muehle-node';
      btn.dataset.index = String(i);
      btn.dataset.value = '';
      btn.style.left = `${(x / 360) * 100}%`;
      btn.style.top = `${(y / 360) * 100}%`;
      const distFromCenter = Math.hypot(x - 180, y - 180);
      btn.style.setProperty('--node-delay', `${Math.round((distFromCenter / 220) * 240)}ms`);
      btn.setAttribute('aria-label', `Mühle Feld ${i + 1}`);

      const dot = document.createElement('span');
      dot.className = 'muehle-dot';
      btn.appendChild(dot);

      els.muehleNodes.appendChild(btn);
      muehleNodeRefs.push(btn);
    }

    // Build 9-stone tray dots for both players
    if (els.muehleTrayDotsX && els.muehleTrayDotsO) {
      els.muehleTrayDotsX.innerHTML = '';
      els.muehleTrayDotsO.innerHTML = '';
      muehleTrayDotRefs = { X: [], O: [] };
      for (let i = 0; i < MuehleEngine.STONES_PER_PLAYER; i++) {
        const dx = document.createElement('span');
        dx.className = 'muehle-tray-dot';
        els.muehleTrayDotsX.appendChild(dx);
        muehleTrayDotRefs.X.push(dx);

        const doEl = document.createElement('span');
        doEl.className = 'muehle-tray-dot';
        els.muehleTrayDotsO.appendChild(doEl);
        muehleTrayDotRefs.O.push(doEl);
      }
    }
  }

  function setScreen(nextScreen) {
    cancelPendingBotMove();
    cancelPendingC4Audio();
    resetTurnTimerKey();
    c4HoverCol = -1;
    muehleSelectedNode = -1;
    muehleLastAnimatedKey = '';
    muehleIntroKey = '';
    clearMuehleFx();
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

  function cancelMatchmaking() {
    if (matchmakingTickTimer) {
      clearInterval(matchmakingTickTimer);
      matchmakingTickTimer = null;
    }
    if (matchmaker) {
      matchmaker.cancel();
      matchmaker = null;
    }
    matchmakingSnapshot = null;
  }

  function cleanupOnlineSession() {
    resetTurnTimerKey();
    cancelMatchmaking();
    if (onlineSession) {
      onlineSession.leave();
      onlineSession = null;
    }
    onlineSnapshot = null;
    activeMatchIsQuick = false;
    prevOnlineMoveKey = '';
    lastRenderedQrRoom = '';
    lastRoundEloResult = null;
    closeQrShareModal();
    closeQrScanner();
  }

  function getQuickMatchVariantLabel(variant) {
    if (variant === 'ultimate') return 'Ultimate 9×9';
    if (variant === 'connect4') return 'Vier Gewinnt';
    if (variant === 'muehle') return 'Mühle';
    return 'Standard 3×3';
  }

  function isOnlineMatchLocked() {
    return Boolean(
      matchmaker ||
        (onlineSession && (!onlineSnapshot || onlineSnapshot.phase !== 'error'))
    );
  }

  function isLocalRoundActive() {
    if (currentScreen !== 'local' && currentScreen !== 'bot') return false;
    if (!localState) return false;
    const over = Boolean(localState.winner || localState.isDraw || localState.matchWinner);
    return !over && Array.isArray(localState.history) && localState.history.length > 0;
  }

  function renderVariantSelector() {
    const isC4 = isConnect4Context();
    const isMuehle = isMuehleContext();
    const isDisc = isC4 || isMuehle;
    const isUltimate = !isDisc && prefs.variant === 'ultimate';

    els.menuMarksTtt.classList.toggle('hidden', isDisc);
    els.menuMarksC4.classList.toggle('hidden', !isC4);
    els.menuMarksMuehle.classList.toggle('hidden', !isMuehle);
    els.variantCard.classList.toggle('hidden', isDisc);
    els.botVariantField.classList.toggle('hidden', isDisc);
    els.onlineVariantField.classList.toggle('hidden', isDisc);
    els.localVariantField.classList.toggle('hidden', isDisc);

    if (els.quickMatchVariantSeg) {
      els.quickMatchVariantSeg.classList.toggle('hidden', isDisc);
    }
    if (els.quickVariantClassicBtn && els.quickVariantUltimateBtn) {
      els.quickVariantClassicBtn.classList.toggle('active', !isUltimate);
      els.quickVariantClassicBtn.setAttribute('aria-selected', String(!isUltimate));
      els.quickVariantUltimateBtn.classList.toggle('active', isUltimate);
      els.quickVariantUltimateBtn.setAttribute('aria-selected', String(isUltimate));
    }
    if (els.quickMatchVariantPill) {
      els.quickMatchVariantPill.textContent = getQuickMatchVariantLabel(getEffectiveVariant());
      els.quickMatchVariantPill.classList.toggle('hidden', !isDisc);
    }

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
    } else if (isMuehle) {
      els.menuHeroTitle.textContent = 'Bereit für Mühle?';
      els.menuHeroDesc.textContent = 'Setzen, Ziehen & Springen — gegen Bot, lokal oder online.';
      els.chooseBotDesc.textContent = 'Mühle (9 Steine) — Leicht, Mittel oder Schwer';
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
    const isMuehle = prefs.game === 'muehle';
    const isDisc = isC4 || isMuehle;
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
    els.botDiffHint.textContent = isC4 ? meta.c4Hint : isMuehle ? meta.muehleHint : meta.hint;

    els.botBadgeX.textContent = isDisc ? '' : 'X';
    els.botBadgeO.textContent = isDisc ? '' : 'O';
    els.botBadgeX.classList.toggle('badge-disc', isDisc);
    els.botBadgeO.classList.toggle('badge-disc', isDisc);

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
    const isLocalOrBot = currentScreen === 'local' || currentScreen === 'bot';
    const localLocked = isLocalRoundActive();
    els.settingsToggleBtn.classList.toggle('hidden', !isLocalOrBot);
    els.settingsToggleBtn.disabled = localLocked;
    if (localLocked && !els.settingsPanel.classList.contains('hidden')) {
      els.settingsPanel.classList.add('hidden');
      els.settingsToggleBtn.setAttribute('aria-expanded', 'false');
    }

    const isBot = currentScreen === 'bot';
    els.playerXNameField.classList.toggle('hidden', isBot);
    els.playerONameField.classList.toggle('hidden', isBot);
    els.starterModeField.classList.toggle('hidden', isBot);
    els.botDifficultyField.classList.toggle('hidden', !isBot);

    const isC4 = isConnect4Context();
    const isMuehle = isMuehleContext();
    const ultimateMode = isUltimateActive();
    const c4Mode = isConnect4Active();
    const muehleMode = isMuehleActive();

    els.appShell.classList.toggle('hub-mode', currentScreen === 'game_select');
    els.appShell.classList.toggle('ultimate-mode', ultimateMode);
    els.appShell.classList.toggle('connect4-mode', c4Mode);
    els.appShell.classList.toggle('muehle-mode', muehleMode);
    els.classicBoardWrapper.classList.toggle('hidden', ultimateMode || c4Mode || muehleMode);
    els.ultimateBoardWrapper.classList.toggle('hidden', !ultimateMode);
    els.connect4BoardWrapper.classList.toggle('hidden', !c4Mode);
    els.muehleBoardWrapper.classList.toggle('hidden', !muehleMode);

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
        els.headerSubtitle.textContent = activeMatchIsQuick
          ? 'Online · Zufallsmatch'
          : `Online · Raum ${onlineSnapshot.roomCode}`;
      }
    } else if (isMuehle) {
      els.headerTitle.textContent = 'Mühle';
      if (currentScreen === 'menu') {
        els.headerSubtitle.textContent = 'Wähle einen Spielmodus';
      } else if (currentScreen === 'bot_setup') {
        els.headerSubtitle.textContent = '9 Steine · Gegen Bot';
      } else if (currentScreen === 'lobby') {
        els.headerSubtitle.textContent = 'Online-Multiplayer';
      } else if (currentScreen === 'bot') {
        els.headerSubtitle.textContent = `9 Steine · Gegen ${getBotLabel()}`;
      } else if (currentScreen === 'local') {
        els.headerSubtitle.textContent = '9 Steine · Lokal auf einem Gerät';
      } else if (currentScreen === 'online' && onlineSnapshot) {
        els.headerSubtitle.textContent = activeMatchIsQuick
          ? 'Mühle Online · Zufallsmatch'
          : `Mühle Online · Raum ${onlineSnapshot.roomCode}`;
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
        els.headerSubtitle.textContent = activeMatchIsQuick
          ? `${varLabel} Online · Zufallsmatch`
          : `${varLabel} Online · Raum ${onlineSnapshot.roomCode}`;
      }
    }
  }

  function formatElapsedMmSs(startedAt) {
    const sec = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
    const m = Math.floor(sec / 60);
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function renderLobby() {
    if (currentScreen !== 'lobby') return;

    const locked = isOnlineMatchLocked();
    if (els.lobbyProfileCard) els.lobbyProfileCard.classList.toggle('is-locked', locked);
    if (els.onlineNameInput) els.onlineNameInput.disabled = locked;

    const isRankedPref = prefs.onlineRanked !== false;
    if (els.onlineRankedBtn && els.onlineUnrankedBtn) {
      els.onlineRankedBtn.classList.toggle('active', isRankedPref);
      els.onlineRankedBtn.setAttribute('aria-selected', String(isRankedPref));
      els.onlineRankedBtn.disabled = locked;
      els.onlineUnrankedBtn.classList.toggle('active', !isRankedPref);
      els.onlineUnrankedBtn.setAttribute('aria-selected', String(!isRankedPref));
      els.onlineUnrankedBtn.disabled = locked;
    }

    const isDisc = isConnect4Context() || isMuehleContext();
    if (els.quickMatchVariantPill) {
      els.quickMatchVariantPill.textContent = getQuickMatchVariantLabel(getEffectiveVariant());
      els.quickMatchVariantPill.classList.toggle('hidden', !isDisc);
    }

    // Active random matchmaking queue state
    if (matchmaker && matchmakingSnapshot && matchmakingSnapshot.phase !== 'error') {
      els.lobbySetupPanels.classList.add('hidden');
      els.onlineWaitingBox.classList.remove('hidden');
      els.roomCodeSection.classList.add('hidden');
      els.onlineLobbyStatus.textContent = matchmakingSnapshot.statusMessage;
      els.cancelOnlineBtn.textContent = 'Suche abbrechen';

      if (els.waitingRankedBadge) {
        const mmRanked = matchmakingSnapshot.ranked !== false;
        els.waitingRankedBadge.textContent = mmRanked ? 'Mit Rang' : 'Ohne Rang';
        els.waitingRankedBadge.className = `role-pill ${mmRanked ? 'role-o' : 'role-neutral'}`;
      }
      if (els.matchmakingMeta) els.matchmakingMeta.classList.remove('hidden');
      if (els.matchmakingVariantLabel) {
        els.matchmakingVariantLabel.textContent = getQuickMatchVariantLabel(matchmakingSnapshot.variant);
      }
      if (els.matchmakingTimer) {
        els.matchmakingTimer.textContent = formatElapsedMmSs(matchmakingSnapshot.startedAt);
      }
      if (els.mmFallbackBox) {
        const elapsedSec = Math.floor((Date.now() - matchmakingSnapshot.startedAt) / 1000);
        const showFallback = matchmakingSnapshot.phase === 'searching' && elapsedSec >= 15;
        els.mmFallbackBox.classList.toggle('hidden', !showFallback);
      }
      return;
    }

    if (els.matchmakingMeta) els.matchmakingMeta.classList.add('hidden');
    if (els.mmFallbackBox) els.mmFallbackBox.classList.add('hidden');
    els.cancelOnlineBtn.textContent = 'Abbrechen';

    if (!onlineSession || !onlineSnapshot || onlineSnapshot.phase === 'error') {
      els.lobbySetupPanels.classList.remove('hidden');
      els.onlineWaitingBox.classList.add('hidden');
      const errMsg =
        (onlineSnapshot && onlineSnapshot.phase === 'error' && onlineSnapshot.errorMessage) ||
        (matchmakingSnapshot && matchmakingSnapshot.phase === 'error' && matchmakingSnapshot.errorMessage) ||
        '';
      if (errMsg) {
        els.lobbyErrorText.textContent = errMsg;
        els.lobbyErrorText.classList.remove('hidden');
      } else {
        els.lobbyErrorText.classList.add('hidden');
      }
      return;
    }

    els.lobbySetupPanels.classList.add('hidden');
    els.onlineWaitingBox.classList.remove('hidden');
    els.onlineLobbyStatus.textContent = onlineSnapshot.statusMessage;

    if (els.waitingRankedBadge) {
      if (onlineSnapshot.role === 'host' || activeMatchIsQuick) {
        const roomRanked = onlineSnapshot.ranked !== false;
        els.waitingRankedBadge.textContent = roomRanked ? 'Mit Rang' : 'Ohne Rang';
        els.waitingRankedBadge.className = `role-pill ${roomRanked ? 'role-o' : 'role-neutral'}`;
      } else {
        els.waitingRankedBadge.classList.add('hidden');
      }
    }

    if (onlineSnapshot.role === 'host' && !activeMatchIsQuick) {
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

    if (els.showGameQrBtn) els.showGameQrBtn.classList.toggle('hidden', activeMatchIsQuick);
    if (els.copyGameInviteBtn) els.copyGameInviteBtn.classList.toggle('hidden', activeMatchIsQuick);

    const snap = onlineSnapshot;
    els.onlineConnDot.className = 'conn-dot';
    if (snap.phase === 'connected') {
      els.onlineConnDot.classList.add('connected');
      const oppName = snap.role === 'host' ? snap.guestName : snap.hostName;
      const myLabel = isDiscGameActive() ? getSymbolLabel(snap.mySymbol) : snap.mySymbol;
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

  function prefersReducedMotion() {
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function triggerMuehleBoardIntro() {
    if (!els.muehleLinesSvg || prefersReducedMotion()) return;
    const lines = els.muehleLinesSvg.querySelectorAll('.muehle-board-line');
    lines.forEach((el) => {
      el.classList.remove('intro-draw');
      void el.getBoundingClientRect();
      el.classList.add('intro-draw');
    });
    muehleNodeRefs.forEach((btn) => {
      btn.classList.remove('intro-pop');
      void btn.offsetWidth;
      btn.classList.add('intro-pop');
    });
  }

  function spawnMuehleRipple(idx, colorVar, delayMs = 0) {
    if (!els.muehleFxLayer || prefersReducedMotion()) return;
    const { x, y } = getMuehleSvgPoint(idx);
    const ring = document.createElement('span');
    ring.className = 'muehle-ripple-ring';
    ring.style.left = `${(x / 360) * 100}%`;
    ring.style.top = `${(y / 360) * 100}%`;
    ring.style.setProperty('--fx-color', colorVar);
    if (delayMs > 0) ring.style.animationDelay = `${delayMs}ms`;
    els.muehleFxLayer.appendChild(ring);
    setTimeout(() => ring.remove(), 520 + delayMs);
  }

  function showMuehleBanner(text) {
    if (!els.muehleBanner) return;
    if (muehleBannerTimer) {
      clearTimeout(muehleBannerTimer);
      muehleBannerTimer = null;
    }
    els.muehleBanner.textContent = text;
    els.muehleBanner.classList.remove('hidden', 'show');
    void els.muehleBanner.offsetWidth;
    els.muehleBanner.classList.add('show');
    muehleBannerTimer = setTimeout(() => {
      els.muehleBanner.classList.add('hidden');
      els.muehleBanner.classList.remove('show');
      muehleBannerTimer = null;
    }, 1380);
  }

  function animateMuehleSlide(fromIdx, toIdx, stoneEl, player) {
    if (prefersReducedMotion()) return;
    const colorVar = player === 'X' ? 'var(--x-color)' : 'var(--o-color)';
    const p1 = getMuehleSvgPoint(fromIdx);
    const p2 = getMuehleSvgPoint(toIdx);

    // SVG glowing motion trail along the board line
    if (els.muehleFxSvg) {
      const SVG_NS = 'http://www.w3.org/2000/svg';
      const trail = document.createElementNS(SVG_NS, 'line');
      const len = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
      trail.setAttribute('x1', String(p1.x));
      trail.setAttribute('y1', String(p1.y));
      trail.setAttribute('x2', String(p2.x));
      trail.setAttribute('y2', String(p2.y));
      trail.setAttribute('class', 'muehle-slide-trail');
      trail.style.stroke = colorVar;
      trail.style.setProperty('--trail-len', String(Math.round(len)));
      els.muehleFxSvg.appendChild(trail);
      setTimeout(() => trail.remove(), 440);
    }

    // Smooth physical glide of the stone from source vertex to destination vertex
    const fromBtn = muehleNodeRefs[fromIdx];
    const toBtn = muehleNodeRefs[toIdx];
    if (stoneEl && fromBtn && toBtn && typeof stoneEl.animate === 'function') {
      const rFrom = fromBtn.getBoundingClientRect();
      const rTo = toBtn.getBoundingClientRect();
      const dx = rFrom.left - rTo.left;
      const dy = rFrom.top - rTo.top;
      if (Math.hypot(dx, dy) > 1) {
        stoneEl.animate(
          [
            { transform: `translate(${dx}px, ${dy}px) scale(1.06)`, offset: 0 },
            { transform: `translate(${dx * 0.14}px, ${dy * 0.14}px) scale(1.08)`, offset: 0.72 },
            { transform: 'translate(0px, 0px) scale(0.95)', offset: 0.88 },
            { transform: 'translate(0px, 0px) scale(1)', offset: 1 }
          ],
          {
            duration: 310,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
          }
        );
      }
    }

    spawnMuehleRipple(toIdx, colorVar, 180);
  }

  function animateMuehleFly(fromIdx, toIdx, stoneEl, player) {
    if (prefersReducedMotion()) return;
    const colorVar = player === 'X' ? 'var(--x-color)' : 'var(--o-color)';
    const p1 = getMuehleSvgPoint(fromIdx);
    const p2 = getMuehleSvgPoint(toIdx);
    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);

    // Dashed curved SVG flight path arc
    if (els.muehleFxSvg) {
      const SVG_NS = 'http://www.w3.org/2000/svg';
      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2 - Math.max(42, dist * 0.32);
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', `M ${p1.x} ${p1.y} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${p2.x} ${p2.y}`);
      path.setAttribute('class', 'muehle-fly-arc');
      path.style.stroke = colorVar;
      els.muehleFxSvg.appendChild(path);
      setTimeout(() => path.remove(), 580);
    }

    // Parabolic high-arc leap via Web Animations API
    const fromBtn = muehleNodeRefs[fromIdx];
    const toBtn = muehleNodeRefs[toIdx];
    if (stoneEl && fromBtn && toBtn && typeof stoneEl.animate === 'function') {
      const rFrom = fromBtn.getBoundingClientRect();
      const rTo = toBtn.getBoundingClientRect();
      const dx = rFrom.left - rTo.left;
      const dy = rFrom.top - rTo.top;
      const arcLift = Math.max(32, Math.min(72, Math.hypot(dx, dy) * 0.34));
      const frames = [];
      const steps = 8;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const x = dx * (1 - t);
        const lift = 4 * t * (1 - t) * arcLift;
        const y = dy * (1 - t) - lift;
        const scale = 1 + 4 * t * (1 - t) * 0.34;
        frames.push({
          transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(3)})`,
          offset: t * 0.88
        });
      }
      frames.push({ transform: 'translate(0px, 2px) scale(1.1, 0.9)', offset: 0.94 });
      frames.push({ transform: 'translate(0px, 0px) scale(1)', offset: 1 });

      stoneEl.animate(frames, {
        duration: 450,
        easing: 'cubic-bezier(0.25, 0.9, 0.32, 1)'
      });
    }

    spawnMuehleRipple(toIdx, colorVar, 360);
  }

  function animateMuehleCapture(idx, removedPlayer) {
    if (!els.muehleFxLayer || prefersReducedMotion()) return;
    const { x, y } = getMuehleSvgPoint(idx);
    const leftPct = `${(x / 360) * 100}%`;
    const topPct = `${(y / 360) * 100}%`;
    const colorVar = removedPlayer === 'X' ? 'var(--x-color)' : 'var(--o-color)';

    // Spinning shrinking ghost stone
    const ghost = document.createElement('span');
    ghost.className = 'muehle-capture-ghost';
    ghost.style.left = leftPct;
    ghost.style.top = topPct;
    ghost.style.setProperty('--fx-color', colorVar);
    els.muehleFxLayer.appendChild(ghost);
    setTimeout(() => ghost.remove(), 380);

    // 8 radial burst particles
    const particleCount = 8;
    for (let k = 0; k < particleCount; k++) {
      const angle = (Math.PI * 2 * k) / particleCount + (k % 2 === 0 ? 0.12 : -0.12);
      const radius = 26 + (k % 3) * 8;
      const p = document.createElement('span');
      p.className = 'muehle-particle';
      p.style.left = leftPct;
      p.style.top = topPct;
      p.style.setProperty('--fx-color', colorVar);
      p.style.setProperty('--px', `${Math.round(Math.cos(angle) * radius)}px`);
      p.style.setProperty('--py', `${Math.round(Math.sin(angle) * radius)}px`);
      els.muehleFxLayer.appendChild(p);
      setTimeout(() => p.remove(), 460);
    }

    spawnMuehleRipple(idx, colorVar, 0);
  }

  function renderMuehleMillBeams(millLines, celebrateNew) {
    if (!els.muehleFxSvg) return;
    // Remove previous persistent beams
    els.muehleFxSvg.querySelectorAll('.muehle-mill-beam').forEach((el) => el.remove());

    if (!millLines || millLines.length === 0) return;
    const SVG_NS = 'http://www.w3.org/2000/svg';
    for (const line of millLines) {
      const p1 = getMuehleSvgPoint(line[0]);
      const p3 = getMuehleSvgPoint(line[2]);
      const len = Math.max(20, Math.hypot(p3.x - p1.x, p3.y - p1.y));
      const beam = document.createElementNS(SVG_NS, 'line');
      beam.setAttribute('x1', String(p1.x));
      beam.setAttribute('y1', String(p1.y));
      beam.setAttribute('x2', String(p3.x));
      beam.setAttribute('y2', String(p3.y));
      beam.setAttribute('class', 'muehle-mill-beam persistent');
      beam.style.setProperty('--beam-len', String(Math.round(len)));
      els.muehleFxSvg.appendChild(beam);

      if (celebrateNew) {
        line.forEach((pt, idx) => {
          spawnMuehleRipple(pt, 'var(--win-color)', idx * 80);
        });
      }
    }
  }

  function renderMuehleBoard(state, canAct) {
    if (!MuehleEngine || muehleNodeRefs.length !== MuehleEngine.POINTS) return;

    const roundOver = Boolean(state.winner || state.isDraw || state.matchWinner);
    const actor = state.currentPlayer;
    const opp = MuehleEngine.otherPlayer(actor);
    const phase = MuehleEngine.getPlayerPhase(state, actor);

    // Trigger board intro draw animation on fresh round
    const introKey = `${currentScreen}:${state.round}:${state.history.length === 0 ? 'fresh' : 'active'}`;
    if (state.history.length === 0 && muehleIntroKey !== introKey) {
      muehleIntroKey = introKey;
      muehleSelectedNode = -1;
      clearMuehleFx();
      triggerMuehleBoardIntro();
    } else if (state.history.length > 0) {
      muehleIntroKey = `${currentScreen}:${state.round}:active`;
    }

    // Validate selection
    if (
      roundOver ||
      !canAct ||
      state.pendingCapture ||
      phase === 'placing' ||
      muehleSelectedNode < 0 ||
      state.board[muehleSelectedNode] !== actor
    ) {
      muehleSelectedNode = -1;
    }

    const validTargets =
      muehleSelectedNode >= 0
        ? new Set(MuehleEngine.getDestinationsForStone(state, muehleSelectedNode))
        : new Set();

    const removableSet =
      !roundOver && state.pendingCapture
        ? new Set(MuehleEngine.getRemovableIndices(state.board, opp))
        : new Set();

    // Update Stone Trays & Phase HUD
    const onBoardX = MuehleEngine.countStonesOnBoard(state.board, 'X');
    const onBoardO = MuehleEngine.countStonesOnBoard(state.board, 'O');
    const inPlacingX = state.inHand.X > 0;
    const inPlacingO = state.inHand.O > 0;

    if (els.muehleTrayLabelX) {
      els.muehleTrayLabelX.textContent = inPlacingX ? 'Vorrat' : 'Steine';
    }
    if (els.muehleTrayLabelO) {
      els.muehleTrayLabelO.textContent = inPlacingO ? 'Vorrat' : 'Steine';
    }
    if (els.muehleTrayCountX) {
      els.muehleTrayCountX.textContent = String(inPlacingX ? state.inHand.X : onBoardX);
    }
    if (els.muehleTrayCountO) {
      els.muehleTrayCountO.textContent = String(inPlacingO ? state.inHand.O : onBoardO);
    }

    const activeDotsX = inPlacingX ? state.inHand.X : onBoardX;
    const activeDotsO = inPlacingO ? state.inHand.O : onBoardO;
    muehleTrayDotRefs.X.forEach((dot, i) => {
      const wasSpent = dot.classList.contains('spent');
      const isSpent = i >= activeDotsX;
      dot.classList.toggle('spent', isSpent);
      dot.classList.toggle('spent-pop', !wasSpent && isSpent && state.history.length > 0);
    });
    muehleTrayDotRefs.O.forEach((dot, i) => {
      const wasSpent = dot.classList.contains('spent');
      const isSpent = i >= activeDotsO;
      dot.classList.toggle('spent', isSpent);
      dot.classList.toggle('spent-pop', !wasSpent && isSpent && state.history.length > 0);
    });

    if (els.muehlePhasePill) {
      els.muehlePhasePill.classList.remove('phase-capture', 'phase-flying');
      if (roundOver) {
        els.muehlePhasePill.textContent = state.winner ? 'Beendet' : 'Remis';
      } else if (state.pendingCapture) {
        els.muehlePhasePill.textContent = 'Mühle!';
        els.muehlePhasePill.classList.add('phase-capture');
      } else if (phase === 'placing') {
        els.muehlePhasePill.textContent = 'Setzphase';
      } else if (phase === 'flying') {
        els.muehlePhasePill.textContent = 'Sprungphase';
        els.muehlePhasePill.classList.add('phase-flying');
      } else {
        els.muehlePhasePill.textContent = 'Zugphase';
      }
    }

    if (!state.pendingCapture && els.muehleBanner && !els.muehleBanner.classList.contains('hidden')) {
      if (muehleBannerTimer) {
        clearTimeout(muehleBannerTimer);
        muehleBannerTimer = null;
      }
      els.muehleBanner.classList.add('hidden');
      els.muehleBanner.classList.remove('show');
    }

    // Highlight valid connecting edges from selected stone during moving phase
    muehleEdgeHighlightRefs.forEach((hlEl, edgeKey) => {
      let active = false;
      if (muehleSelectedNode >= 0 && phase === 'moving') {
        const [aStr, bStr] = edgeKey.split('-');
        const a = Number(aStr);
        const b = Number(bStr);
        if (
          (a === muehleSelectedNode && validTargets.has(b)) ||
          (b === muehleSelectedNode && validTargets.has(a))
        ) {
          active = true;
        }
      }
      hlEl.classList.toggle('active', active);
      hlEl.classList.toggle('turn-x', active && actor === 'X');
      hlEl.classList.toggle('turn-o', active && actor === 'O');
    });

    // Determine whether this render represents a brand-new move to animate
    const lm = state.lastMove;
    const moveAnimKey = lm
      ? `${currentScreen}:${state.round}:${state.history.length}:${lm.type}:${lm.from ?? ''}:${lm.to ?? lm.index ?? ''}`
      : '';
    const isFreshMove = Boolean(moveAnimKey && moveAnimKey !== muehleLastAnimatedKey);
    if (isFreshMove) {
      muehleLastAnimatedKey = moveAnimKey;
    } else if (!lm) {
      muehleLastAnimatedKey = '';
    }

    // Collect all currently active mill nodes for subtle green ring indicator
    const millPointSet = new Set();
    for (const line of state.activeMillLines || []) {
      for (const p of line) millPointSet.add(p);
    }

    let animatedMoveStoneEl = null;

    for (let i = 0; i < MuehleEngine.POINTS; i++) {
      const btn = muehleNodeRefs[i];
      const value = state.board[i];
      const existingValue = btn.dataset.value || '';

      if (value && existingValue !== value) {
        const isPlaceAnim = isFreshMove && lm && lm.type === 'place' && lm.to === i;
        const stone = document.createElement('span');
        stone.className = `muehle-stone ${value === 'X' ? 'x' : 'o'}${isPlaceAnim ? ' placing' : ''}`;
        btn.innerHTML = '';
        btn.appendChild(stone);
        btn.dataset.value = value;
        if (isFreshMove && lm && lm.type === 'move' && lm.to === i) {
          animatedMoveStoneEl = stone;
        }
      } else if (!value && existingValue !== '') {
        const dot = document.createElement('span');
        dot.className = 'muehle-dot';
        btn.innerHTML = '';
        btn.appendChild(dot);
        btn.dataset.value = '';
      }

      const canPlaceHere = !roundOver && canAct && !state.pendingCapture && phase === 'placing' && !value;
      const canSelectHere =
        !roundOver &&
        canAct &&
        !state.pendingCapture &&
        phase !== 'placing' &&
        value === actor &&
        MuehleEngine.getDestinationsForStone(state, i).length > 0;
      const isValidDest = !roundOver && canAct && validTargets.has(i);
      const isRemovable = !roundOver && canAct && state.pendingCapture && removableSet.has(i);
      const isProtectedOpp =
        !roundOver && state.pendingCapture && value === opp && !removableSet.has(i);
      const isLastTarget = Boolean(
        lm && ((lm.type === 'place' && lm.to === i) || (lm.type === 'move' && lm.to === i))
      );

      btn.disabled = !(canPlaceHere || canSelectHere || isValidDest || isRemovable);
      btn.classList.toggle('can-place', canPlaceHere);
      btn.classList.toggle('selectable', canSelectHere);
      btn.classList.toggle('selected', i === muehleSelectedNode);
      btn.classList.toggle('valid-target', isValidDest);
      btn.classList.toggle('removable', isRemovable);
      btn.classList.toggle('protected', isProtectedOpp);
      btn.classList.toggle('last-move', isLastTarget && !state.pendingCapture);
      btn.classList.toggle('in-mill', Boolean(value && millPointSet.has(i)));
      btn.classList.toggle('turn-x', actor === 'X');
      btn.classList.toggle('turn-o', actor === 'O');

      // Mill wave celebration stagger
      const millOrder =
        isFreshMove && lm && lm.formedMills && lm.formedMills.length > 0
          ? lm.formedMills[0].indexOf(i)
          : -1;
      btn.classList.toggle('mill-celebrate', millOrder !== -1);
      if (millOrder !== -1) {
        btn.style.setProperty('--mill-delay', `${millOrder * 85}ms`);
      } else {
        btn.style.removeProperty('--mill-delay');
      }
    }

    // Fire custom move animations on fresh move
    if (isFreshMove && lm) {
      const moverColor = lm.player === 'X' ? 'var(--x-color)' : 'var(--o-color)';
      if (lm.type === 'place') {
        spawnMuehleRipple(lm.to, moverColor, 80);
      } else if (lm.type === 'move') {
        if (lm.isFly) {
          animateMuehleFly(lm.from, lm.to, animatedMoveStoneEl, lm.player);
        } else {
          animateMuehleSlide(lm.from, lm.to, animatedMoveStoneEl, lm.player);
        }
      } else if (lm.type === 'remove') {
        animateMuehleCapture(lm.index, lm.removedPlayer);
      }

      if (lm.formedMills && lm.formedMills.length > 0) {
        renderMuehleMillBeams(lm.formedMills, true);
        showMuehleBanner(
          lm.formedMills.length > 1 ? 'Doppelmühle! Stein entfernen' : 'Mühle! Stein entfernen'
        );
      } else {
        renderMuehleMillBeams(state.activeMillLines, false);
      }
    } else {
      renderMuehleMillBeams(state.activeMillLines, false);
    }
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
    } else if (state.variant === 'muehle') {
      renderMuehleBoard(state, canAct);
    } else {
      renderClassicBoard(state, canAct);
    }
  }

  function renderTurnBadge(cls, symbol, pulse = false) {
    const pulseCls = pulse ? ' pulse' : '';
    if (isDiscGameActive() && (symbol === 'X' || symbol === 'O')) {
      return `<span class="turn-badge ${cls} disc-badge${pulseCls}" aria-hidden="true"></span>`;
    }
    return `<span class="turn-badge ${cls}${pulseCls}" aria-hidden="true">${symbol}</span>`;
  }

  function getMuehleActionPrompt(state, isYourTurn) {
    if (!MuehleEngine || state.variant !== 'muehle') return '';
    if (state.pendingCapture) {
      return isYourTurn ? 'Mühle! Entferne einen Gegner-Stein' : 'Mühle! Wählt einen Stein...';
    }
    const phase = MuehleEngine.getPlayerPhase(state, state.currentPlayer);
    if (phase === 'placing') {
      return isYourTurn ? 'Setze einen Stein' : 'setzt einen Stein';
    }
    if (phase === 'flying') {
      return isYourTurn ? 'Sprungphase: Springe frei' : 'darf frei springen';
    }
    return isYourTurn ? 'Ziehe einen Stein' : 'zieht einen Stein';
  }

  function renderStatusAndScores() {
    const state = getActiveState();
    const isOnline = currentScreen === 'online' && onlineSnapshot;
    const isBot = currentScreen === 'bot';
    const isUltimate = state.variant === 'ultimate';
    const isC4 = state.variant === 'connect4';
    const isMuehle = state.variant === 'muehle';
    const isDisc = isC4 || isMuehle;
    const engine = getEngineForVariant(state.variant);

    const nameX = getPlayerName('X');
    const nameO = getPlayerName('O');

    els.badgeX.textContent = isDisc ? '' : 'X';
    els.badgeO.textContent = isDisc ? '' : 'O';
    els.badgeX.classList.toggle('badge-disc', isDisc);
    els.badgeO.classList.toggle('badge-disc', isDisc);

    els.labelX.textContent = nameX;
    els.labelO.textContent = nameO;
    els.scoreX.textContent = state.scores.X;
    els.scoreO.textContent = state.scores.O;
    els.scoreDraw.textContent = state.scores.draws;

    const isOnlineRanked = Boolean(isOnline && onlineSnapshot.ranked !== false);

    if (els.eloRowX && els.eloRowO && Elo) {
      els.eloRowX.classList.toggle('hidden', !isOnline);
      els.eloRowO.classList.toggle('hidden', !isOnline);
      if (isOnline) {
        const res = isOnlineRanked ? lastRoundEloResult : null;
        const matchKey = getCompletedEloRoundKey(onlineSnapshot);
        const showDelta = Boolean(res && matchKey && res.roundKey === matchKey);
        const displayX = showDelta
          ? res.mySymbol === 'X'
            ? res.myAfter
            : res.oppAfter
          : onlineSnapshot.hostElo ?? 1200;
        const displayO = showDelta
          ? res.mySymbol === 'O'
            ? res.myAfter
            : res.oppAfter
          : onlineSnapshot.guestElo ?? 1200;
        els.eloValueX.textContent = `Elo ${displayX}`;
        els.eloValueO.textContent = `Elo ${displayO}`;
        setDeltaChip(
          els.eloDeltaX,
          showDelta ? (res.mySymbol === 'X' ? res.myDelta : res.oppDelta) : null
        );
        setDeltaChip(
          els.eloDeltaO,
          showDelta ? (res.mySymbol === 'O' ? res.myDelta : res.oppDelta) : null
        );
      }
    }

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
        if (isMuehle && state.pendingCapture) {
          chipEl.textContent = 'MÜHLE!';
        } else if (isBot) {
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
    els.muehleBoardWrapper.setAttribute('data-active-turn', boardFrameState);

    const target = engine.MATCH_TARGETS[state.mode];
    const modeLabel = target ? ` · Ziel: ${target} Siege` : '';
    const rankedMetaLabel = isOnline ? (isOnlineRanked ? ' · Mit Rang' : ' · Ohne Rang') : '';
    els.roundMeta.textContent = `Runde ${state.round}${modeLabel}${rankedMetaLabel}`;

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

    const winReasonSuffix =
      state.winReason === 'blocked'
        ? ' (Gegner blockiert)'
        : state.winReason === 'stones'
        ? ' (< 3 Steine beim Gegner)'
        : '';

    const activeEloSuffix =
      isOnlineRanked && Elo && lastRoundEloResult && lastRoundEloResult.roundKey === getCompletedEloRoundKey(onlineSnapshot)
        ? ` · Elo: ${lastRoundEloResult.myBefore} → ${lastRoundEloResult.myAfter} (${Elo.formatDelta(lastRoundEloResult.myDelta)})`
        : isOnline && !isOnlineRanked
        ? ' · Ohne Rang'
        : '';

    if (state.matchWinner) {
      const champ = getPlayerName(state.matchWinner);
      const prefix = state.winReason === 'timeout' ? 'Zeit abgelaufen! ' : '';
      els.statusBar.setAttribute('data-turn-state', 'win');
      els.statusText.innerHTML = `<span class="turn-badge win" aria-hidden="true">✓</span><span>${prefix}<strong>${escapeHtml(champ)} (${getSymbolLabel(state.matchWinner)})</strong> gewinnt das Match!${activeEloSuffix}</span>`;
      els.nextRoundBtn.textContent = 'Neues Match starten';
    } else if (state.winner) {
      const winnerName = getPlayerName(state.winner);
      const prefix = state.winReason === 'timeout' ? 'Zeit abgelaufen! ' : '';
      els.statusBar.setAttribute('data-turn-state', 'win');
      els.statusText.innerHTML = `<span class="turn-badge win" aria-hidden="true">✓</span><span>${prefix}<strong>${escapeHtml(winnerName)} (${getSymbolLabel(state.winner)})</strong> gewinnt${winReasonSuffix}!${activeEloSuffix}</span>`;
      els.nextRoundBtn.textContent = 'Nächste Runde';
    } else if (state.isDraw) {
      const drawDesc =
        state.drawReason === 'repetition'
          ? '3× gleiche Stellung.'
          : state.drawReason === 'no_capture'
          ? '50 Züge ohne Schlagen.'
          : 'Keiner gewinnt.';
      els.statusBar.setAttribute('data-turn-state', 'draw');
      els.statusText.innerHTML = `<span class="turn-badge draw" aria-hidden="true">=</span><span><strong>Unentschieden!</strong> ${drawDesc}${activeEloSuffix}</span>`;
      els.nextRoundBtn.textContent = 'Nächste Runde';
    } else if (isOnline) {
      const activeName = getPlayerName(state.currentPlayer);
      const cls = state.currentPlayer === 'X' ? 'x' : 'o';
      if (onlineDisconnected) {
        els.statusBar.setAttribute('data-turn-state', 'draw');
        els.statusText.innerHTML = `<span class="turn-badge draw" aria-hidden="true">…</span><span>${escapeHtml(onlineSnapshot.statusMessage)}</span>`;
      } else if (state.currentPlayer === onlineSnapshot.mySymbol) {
        els.statusBar.setAttribute('data-turn-state', cls);
        const detail = isMuehle ? ` — ${getMuehleActionPrompt(state, true)}` : '';
        els.statusText.innerHTML = `${renderTurnBadge(cls, onlineSnapshot.mySymbol, true)}<span><strong>Du bist dran!</strong>${detail}</span>`;
      } else {
        els.statusBar.setAttribute('data-turn-state', cls);
        const detail = isMuehle ? ` — ${getMuehleActionPrompt(state, false)}` : ' ist dran...';
        els.statusText.innerHTML = `${renderTurnBadge(cls, state.currentPlayer, true)}<span><strong>${escapeHtml(activeName)}</strong>${detail}</span>`;
      }
      els.nextRoundBtn.textContent = 'Nächste Runde';
    } else if (isBot) {
      const cls = state.currentPlayer === 'X' ? 'x' : 'o';
      els.statusBar.setAttribute('data-turn-state', cls);
      if (state.currentPlayer === getBotSymbol()) {
        const botDetail =
          isMuehle && state.pendingCapture ? ' entfernt einen Stein...' : ' zieht...';
        els.statusText.innerHTML = `${renderTurnBadge(cls, state.currentPlayer, true)}<span><strong>${escapeHtml(getBotLabel())}</strong>${botDetail}</span>`;
      } else {
        const detail = isMuehle ? ` — ${getMuehleActionPrompt(state, true)}` : '';
        els.statusText.innerHTML = `${renderTurnBadge(cls, state.currentPlayer, true)}<span><strong>Du bist dran!</strong>${detail}</span>`;
      }
      els.nextRoundBtn.textContent = 'Runde neu starten';
    } else {
      const activeName = getPlayerName(state.currentPlayer);
      const cls = state.currentPlayer === 'X' ? 'x' : 'o';
      els.statusBar.setAttribute('data-turn-state', cls);
      const detail = isMuehle ? ` — ${getMuehleActionPrompt(state, true)}` : ' ist dran';
      els.statusText.innerHTML = `${renderTurnBadge(cls, state.currentPlayer, true)}<span><strong>${escapeHtml(activeName)}</strong>${detail}</span>`;
      els.nextRoundBtn.textContent = 'Runde neu starten';
    }

    if (isOnline) {
      els.undoBtn.disabled = true;
      els.nextRoundBtn.disabled = !roundOver || onlineSnapshot.phase !== 'connected';
      els.resetMatchBtn.disabled = onlineSnapshot.phase !== 'connected';
    } else if (isBot) {
      const canUndoBot =
        !roundOver &&
        (state.currentPlayer === getBotSymbol() || (isMuehle && state.pendingCapture)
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
    } else if (isMuehle) {
      els.keyboardHint.innerHTML = isOnline
        ? '3 in einer Reihe = Mühle (Gegner-Stein entfernen). Bei 3 eigenen Steinen darfst du frei springen.'
        : '3 in einer Reihe = Mühle (Gegner-Stein entfernen). Ab 3 Steinen frei springen. <kbd>Strg+Z</kbd> rückgängig.';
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
    const delayMs =
      localState.variant === 'muehle' && localState.pendingCapture
        ? 620
        : localState.variant === 'muehle'
        ? 440
        : localState.variant === 'classic' || !localState.variant
        ? 380
        : 320;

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
          : localState.variant === 'muehle'
          ? MuehleEngine.makeMove(localState, move)
          : ClassicEngine.makeMove(localState, move);

      if (!result.ok) return;
      localState = result.state;
      if (localState.variant === 'connect4') {
        playConnect4MoveSound(localState, movingSymbol);
      } else if (localState.variant === 'muehle') {
        playMuehleMoveSound(localState, movingSymbol);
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
    if (els.themeColorMeta) {
      els.themeColorMeta.setAttribute('content', isDark ? '#161514' : '#f6f4ef');
    }
    els.themeToggleBtn.setAttribute('aria-pressed', String(isDark));
    els.themeIconSun.classList.toggle('hidden', !isDark);
    els.themeIconMoon.classList.toggle('hidden', isDark);
    if (els.profileThemeToggleBtn) {
      els.profileThemeToggleBtn.textContent = `Dark Mode: ${isDark ? 'An' : 'Aus'}`;
    }
  }

  function renderSoundToggle() {
    els.soundToggleBtn.setAttribute('aria-pressed', String(prefs.soundEnabled));
    els.soundIconOn.classList.toggle('hidden', !prefs.soundEnabled);
    els.soundIconOff.classList.toggle('hidden', prefs.soundEnabled);
    if (els.profileSoundToggleBtn) {
      els.profileSoundToggleBtn.textContent = `Sound: ${prefs.soundEnabled ? 'An' : 'Aus'}`;
    }
  }

  function renderEloUi() {
    if (!Elo) return;
    const rank = Elo.getRankLabel(eloProfile.rating);
    const recordText = `${eloProfile.wins} S · ${eloProfile.draws} U · ${eloProfile.losses} N`;

    if (els.lobbyEloValue) els.lobbyEloValue.textContent = String(eloProfile.rating);
    if (els.lobbyEloRank) els.lobbyEloRank.textContent = rank;
    if (els.lobbyEloRecord) els.lobbyEloRecord.textContent = recordText;

    if (els.profileEloValue) els.profileEloValue.textContent = String(eloProfile.rating);
    if (els.profileEloRank) els.profileEloRank.textContent = rank;
    setDeltaChip(els.profileEloDelta, eloProfile.lastDelta);
    if (els.profileStatGames) els.profileStatGames.textContent = String(eloProfile.games);
    if (els.profileStatWins) els.profileStatWins.textContent = String(eloProfile.wins);
    if (els.profileStatDraws) els.profileStatDraws.textContent = String(eloProfile.draws);
    if (els.profileStatLosses) els.profileStatLosses.textContent = String(eloProfile.losses);
    if (els.profileStatPeak) els.profileStatPeak.textContent = String(eloProfile.peakRating);

    if (els.profileHistoryWrap && els.profileEloHistory) {
      const items = (eloProfile.history || []).slice(0, 6);
      els.profileHistoryWrap.classList.toggle('hidden', items.length === 0);
      els.profileEloHistory.innerHTML = items
        .map((entry) => {
          const d = Math.round(Number(entry.delta) || 0);
          const dCls = d > 0 ? 'pos' : d < 0 ? 'neg' : 'even';
          const outcomeTag = entry.outcome === 'win' ? 'Sieg' : entry.outcome === 'draw' ? 'Remis' : 'Nied.';
          return `<li class="profile-history-item">
            <span class="profile-history-opp">${escapeHtml(outcomeTag)} vs. ${escapeHtml(entry.opponentName || 'Gegner')}</span>
            <span class="profile-history-game">${escapeHtml(getGameShortLabel(entry.variant))}</span>
            <span class="elo-delta ${dCls}">${Elo.formatDelta(d)}</span>
          </li>`;
        })
        .join('');
    }
  }

  function openProfileSettings() {
    if (!els.profileSettingsModal) return;
    const locked = isOnlineMatchLocked();
    if (els.globalPlayerNameInput) {
      els.globalPlayerNameInput.value = prefs.onlineName || prefs.botPlayerName || prefs.nameX || 'Spieler';
      els.globalPlayerNameInput.disabled = locked;
    }
    if (els.saveGlobalNameBtn) {
      els.saveGlobalNameBtn.disabled = locked;
    }
    if (els.globalNameHint) {
      if (globalNameHintTimer) {
        clearTimeout(globalNameHintTimer);
        globalNameHintTimer = null;
      }
      els.globalNameHint.textContent = '';
      els.globalNameHint.classList.remove('saved');
      els.globalNameHint.classList.add('hidden');
    }
    renderEloUi();
    els.profileSettingsModal.classList.remove('hidden');
  }

  function closeProfileSettings() {
    if (!els.profileSettingsModal) return;
    els.profileSettingsModal.classList.add('hidden');
  }

  function applyGlobalPlayerName(rawName, showFeedback = true) {
    if (isOnlineMatchLocked()) return;
    const clean = String(rawName || '').trim().slice(0, 18) || 'Spieler';
    prefs.onlineName = clean;
    prefs.botPlayerName = clean;
    prefs.nameX = clean;
    savePrefs();

    if (els.onlineNameInput) els.onlineNameInput.value = clean;
    if (els.botPlayerNameInput) els.botPlayerNameInput.value = clean;
    if (els.playerXNameInput) els.playerXNameInput.value = clean;
    if (els.globalPlayerNameInput) els.globalPlayerNameInput.value = clean;

    if (onlineSession && typeof onlineSession.updateProfile === 'function') {
      onlineSession.updateProfile({ name: clean, elo: eloProfile.rating, games: eloProfile.games });
    }

    if (showFeedback && els.globalNameHint) {
      if (globalNameHintTimer) clearTimeout(globalNameHintTimer);
      els.globalNameHint.textContent = `Gespeichert als „${clean}“.`;
      els.globalNameHint.classList.add('saved');
      els.globalNameHint.classList.remove('hidden');
      globalNameHintTimer = setTimeout(() => {
        if (els.globalNameHint) {
          els.globalNameHint.textContent = '';
          els.globalNameHint.classList.remove('saved');
          els.globalNameHint.classList.add('hidden');
        }
        globalNameHintTimer = null;
      }, 2000);
    }

    render();
  }

  function getCompletedEloRoundKey(snap) {
    if (!snap || !snap.state) return '';
    const st = snap.state;
    const outcome = st.matchWinner || st.winner || (st.isDraw ? 'draw' : '');
    if (!outcome) return '';
    return `${snap.roomCode}:${st.variant || 'classic'}:${st.round}:${outcome}:${st.history.length}:${st.winReason || ''}`;
  }

  function maybeApplyOnlineElo(snap) {
    if (!Elo || !snap || !snap.state) return;
    if (snap.ranked === false) {
      lastRoundEloResult = null;
      return;
    }
    const roundKey = getCompletedEloRoundKey(snap);
    if (!roundKey) {
      lastRoundEloResult = null;
      return;
    }
    if (appliedEloRoundKeys.has(roundKey)) return;
    appliedEloRoundKeys.add(roundKey);

    const st = snap.state;
    const mySym = snap.mySymbol;
    const winner = st.winner || st.matchWinner || null;
    const outcome = winner === mySym ? 'win' : winner ? 'loss' : 'draw';
    const oppElo = mySym === 'X' ? snap.guestElo ?? 1200 : snap.hostElo ?? 1200;
    const oppGames = mySym === 'X' ? snap.guestGames ?? 0 : snap.hostGames ?? 0;
    const oppName = mySym === 'X' ? snap.guestName : snap.hostName;

    const myBefore = eloProfile.rating;
    const myGamesBefore = eloProfile.games;
    const pairCalc = Elo.calculateMatchUpdate(
      myBefore,
      oppElo,
      outcome === 'win' ? 1 : outcome === 'draw' ? 0.5 : 0,
      myGamesBefore,
      oppGames
    );

    const updated = Elo.applyResultToProfile(eloProfile, oppElo, outcome, {
      variant: st.variant || 'classic',
      opponentName: oppName,
      opponentGames: oppGames,
      reason: st.winReason || st.drawReason || null
    });
    eloProfile = updated.profile;
    saveEloProfile();

    lastRoundEloResult = {
      roundKey,
      mySymbol: mySym,
      myBefore,
      myAfter: updated.after,
      myDelta: updated.delta,
      oppBefore: pairCalc.oldRatingB,
      oppAfter: pairCalc.newRatingB,
      oppDelta: pairCalc.deltaB
    };

    if (onlineSession && typeof onlineSession.updateProfile === 'function') {
      setTimeout(() => {
        if (onlineSession) {
          onlineSession.updateProfile({ elo: eloProfile.rating, games: eloProfile.games });
        }
      }, 0);
    }
  }

  function render() {
    renderTheme();
    renderSoundToggle();
    renderEloUi();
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
    if (state.variant === 'muehle') {
      const lm = state.lastMove;
      return `${state.round}:${state.history.length}:${lm ? `${lm.type}-${lm.from ?? ''}-${lm.to ?? lm.index ?? ''}` : ''}:${state.winReason || ''}`;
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
      prefs.game =
        nextState.variant === 'connect4'
          ? 'connect4'
          : nextState.variant === 'muehle'
          ? 'muehle'
          : 'tictactoe';
      currentScreen = 'online';
    } else if (snap.phase === 'error' && currentScreen === 'lobby') {
      cleanupOnlineSession();
      onlineSnapshot = snap;
    } else if (nextKey !== prevKey) {
      if (nextState.winReason === 'timeout') {
        playTone('timeout');
      } else if (nextState.history.length > 0) {
        let mover = null;
        if (
          nextState.variant === 'ultimate' ||
          nextState.variant === 'connect4' ||
          nextState.variant === 'muehle'
        ) {
          mover = nextState.lastMove ? nextState.lastMove.player : null;
        } else {
          const lastIdx = nextState.history[nextState.history.length - 1];
          mover = nextState.board[lastIdx];
        }
        if (nextState.variant === 'connect4' && mover) {
          if (mover !== snap.mySymbol) {
            playConnect4MoveSound(nextState, mover);
          }
        } else if (nextState.variant === 'muehle' && mover) {
          if (mover !== snap.mySymbol) {
            playMuehleMoveSound(nextState, mover);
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

    if (snap.phase === 'connected' || currentScreen === 'online') {
      maybeApplyOnlineElo(snap);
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

  function startRandomMatchmaking() {
    if (!Online || typeof Online.createMatchmaker !== 'function') return;
    cleanupOnlineSession();

    const myName = (els.onlineNameInput.value || '').trim() || 'Spieler';
    prefs.onlineName = myName;
    if (prefs.game === 'tictactoe') {
      prefs.variant = els.onlineVariantSelect.value === 'ultimate' ? 'ultimate' : 'classic';
    }
    savePrefs();

    const variant = getEffectiveVariant();
    const ranked = prefs.onlineRanked !== false;

    matchmaker = Online.createMatchmaker({
      variant,
      ranked,
      playerName: myName,
      playerElo: eloProfile.rating,
      playerGames: eloProfile.games,
      onUpdate: (snap) => {
        matchmakingSnapshot = snap;
        if (snap.phase === 'error') {
          if (matchmakingTickTimer) {
            clearInterval(matchmakingTickTimer);
            matchmakingTickTimer = null;
          }
          matchmaker = null;
        }
        renderLobby();
      },
      onMatch: (match) => {
        if (matchmakingTickTimer) {
          clearInterval(matchmakingTickTimer);
          matchmakingTickTimer = null;
        }
        matchmaker = null;
        matchmakingSnapshot = null;
        activeMatchIsQuick = true;

        onlineSession = Online.createOnlineSession({
          role: match.role,
          roomCode: match.roomCode,
          variant: match.variant,
          ranked: match.ranked,
          playerName: myName,
          playerElo: eloProfile.rating,
          playerGames: eloProfile.games,
          mode: 'free',
          starterMode: 'random',
          turnTimeLimitSec: 120,
          alternateStarter: true,
          onUpdate: handleOnlineUpdate
        });
        onlineSnapshot = onlineSession.getSnapshot();
        onlineSession.start();
        render();
      }
    });

    matchmakingSnapshot = matchmaker.getSnapshot();
    matchmaker.start();
    matchmakingTickTimer = setInterval(() => {
      if (matchmaker && currentScreen === 'lobby') {
        renderLobby();
      }
    }, 1000);
    render();
  }

  function startOnlineHost() {
    cleanupOnlineSession();
    const myName = (els.onlineNameInput.value || '').trim() || 'Spieler 1';
    prefs.onlineName = myName;
    if (prefs.game === 'tictactoe') {
      prefs.variant = els.onlineVariantSelect.value === 'ultimate' ? 'ultimate' : 'classic';
    }
    prefs.turnTimeLimitSec = Number(els.onlineTurnTimerSelect.value);
    prefs.starterMode = els.onlineStarterModeSelect.value;
    savePrefs();

    onlineSession = Online.createOnlineSession({
      role: 'host',
      variant: getEffectiveVariant(),
      ranked: prefs.onlineRanked !== false,
      playerName: myName,
      playerElo: eloProfile.rating,
      playerGames: eloProfile.games,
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
      playerElo: eloProfile.rating,
      playerGames: eloProfile.games,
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
    if (
      localState.variant === 'ultimate' ||
      localState.variant === 'connect4' ||
      localState.variant === 'muehle'
    ) {
      return;
    }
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

  function handleMuehleNodeClick(index) {
    if (!MuehleEngine) return;
    const isOnline = currentScreen === 'online' && onlineSession && onlineSnapshot;
    const state = getActiveState();
    if (!state || state.variant !== 'muehle') return;
    if (state.winner || state.isDraw || state.matchWinner) return;

    if (isOnline) {
      if (onlineSnapshot.phase !== 'connected' || state.currentPlayer !== onlineSnapshot.mySymbol) {
        return;
      }
    } else if (currentScreen === 'bot') {
      if (state.currentPlayer === getBotSymbol()) return;
    } else if (currentScreen !== 'local') {
      return;
    }

    const actor = state.currentPlayer;
    const phase = MuehleEngine.getPlayerPhase(state, actor);
    let move = null;

    if (state.pendingCapture) {
      move = { type: 'remove', index };
    } else if (phase === 'placing') {
      if (state.board[index] !== null) return;
      move = { type: 'place', to: index };
    } else {
      // Moving or Flying phase: select own stone or move selected stone to target
      if (state.board[index] === actor) {
        if (muehleSelectedNode === index) {
          muehleSelectedNode = -1;
        } else if (MuehleEngine.getDestinationsForStone(state, index).length > 0) {
          muehleSelectedNode = index;
        }
        renderBoard();
        return;
      }
      if (muehleSelectedNode >= 0 && state.board[index] === null) {
        const dests = MuehleEngine.getDestinationsForStone(state, muehleSelectedNode);
        if (dests.includes(index)) {
          move = { type: 'move', from: muehleSelectedNode, to: index };
        }
      }
    }

    if (!move) return;

    if (isOnline) {
      const res = onlineSession.sendMove(move);
      if (!res.ok) return;
      muehleSelectedNode = -1;
      playMuehleMoveSound(res.state, actor);
      return;
    }

    const result = MuehleEngine.makeMove(localState, move);
    if (!result.ok) return;

    muehleSelectedNode = -1;
    localState = result.state;
    playMuehleMoveSound(localState, actor);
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
    muehleSelectedNode = -1;
    if (localState.variant === 'muehle') {
      clearMuehleFx();
    }

    if (currentScreen === 'bot') {
      cancelPendingBotMove();
      const botSym = getBotSymbol();
      if (localState.variant === 'muehle') {
        // Undo step by step until it's the human's turn again
        let st = localState;
        let changed = false;
        if (st.currentPlayer !== botSym && st.pendingCapture) {
          const r = engine.undoMove(st);
          if (r.ok) {
            st = r.state;
            changed = true;
          }
        } else {
          // Undo any bot moves first, then undo 1 human move
          let guard = 0;
          while (guard++ < 4 && st.history.length > 0 && st.currentPlayer === botSym) {
            const r = engine.undoMove(st);
            if (!r.ok) break;
            st = r.state;
            changed = true;
          }
          if (!changed) {
            // Currently human's normal turn: pop bot's last turn(s) + human's previous move
            while (guard++ < 6 && st.history.length > 0) {
              const prevEntry = st.history[st.history.length - 1];
              const r = engine.undoMove(st);
              if (!r.ok) break;
              st = r.state;
              changed = true;
              if (prevEntry.player !== botSym && !st.pendingCapture) break;
            }
          }
        }
        if (changed) {
          localState = st;
          muehleLastAnimatedKey = '';
          render();
        }
        return;
      }

      const isBotsTurnNow = localState.currentPlayer === botSym;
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
      if (localState.variant === 'muehle') muehleLastAnimatedKey = '';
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

    if (els.chooseGameMuehleBtn) {
      els.chooseGameMuehleBtn.addEventListener('click', () => {
        prefs.game = 'muehle';
        savePrefs();
        setScreen('menu');
      });
    }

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

    if (els.onlineRankedBtn) {
      els.onlineRankedBtn.addEventListener('click', () => {
        if (isOnlineMatchLocked()) return;
        prefs.onlineRanked = true;
        savePrefs();
        renderLobby();
      });
    }

    if (els.onlineUnrankedBtn) {
      els.onlineUnrankedBtn.addEventListener('click', () => {
        if (isOnlineMatchLocked()) return;
        prefs.onlineRanked = false;
        savePrefs();
        renderLobby();
      });
    }

    if (els.quickVariantClassicBtn) {
      els.quickVariantClassicBtn.addEventListener('click', () => {
        if (isOnlineMatchLocked()) return;
        prefs.variant = 'classic';
        savePrefs();
        renderVariantSelector();
      });
    }

    if (els.quickVariantUltimateBtn) {
      els.quickVariantUltimateBtn.addEventListener('click', () => {
        if (isOnlineMatchLocked()) return;
        prefs.variant = 'ultimate';
        savePrefs();
        renderVariantSelector();
      });
    }

    if (els.findRandomMatchBtn) {
      els.findRandomMatchBtn.addEventListener('click', startRandomMatchmaking);
    }

    if (els.mmPlayBotBtn) {
      els.mmPlayBotBtn.addEventListener('click', () => {
        cleanupOnlineSession();
        setScreen('bot_setup');
      });
    }

    if (els.mmCreateRoomBtn) {
      els.mmCreateRoomBtn.addEventListener('click', startOnlineHost);
    }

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

    if (els.profileSettingsBtn) {
      els.profileSettingsBtn.addEventListener('click', openProfileSettings);
    }
    if (els.closeProfileSettingsBtn) {
      els.closeProfileSettingsBtn.addEventListener('click', closeProfileSettings);
    }
    if (els.profileSettingsModal) {
      els.profileSettingsModal.addEventListener('click', (e) => {
        if (e.target === els.profileSettingsModal) closeProfileSettings();
      });
    }
    if (els.globalPlayerNameForm) {
      els.globalPlayerNameForm.addEventListener('submit', (e) => {
        e.preventDefault();
        applyGlobalPlayerName(els.globalPlayerNameInput.value, true);
      });
    }
    if (els.profileThemeToggleBtn) {
      els.profileThemeToggleBtn.addEventListener('click', () => {
        prefs.theme = prefs.theme === 'light' ? 'dark' : 'light';
        savePrefs();
        renderTheme();
      });
    }
    if (els.profileSoundToggleBtn) {
      els.profileSoundToggleBtn.addEventListener('click', () => {
        prefs.soundEnabled = !prefs.soundEnabled;
        savePrefs();
        renderSoundToggle();
      });
    }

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

    if (els.muehleNodes) {
      els.muehleNodes.addEventListener('click', (e) => {
        const btn = e.target.closest('.muehle-node');
        if (!btn || btn.disabled) return;
        handleMuehleNodeClick(Number(btn.dataset.index));
      });
    }

    els.undoBtn.addEventListener('click', () => {
      cancelPendingC4Audio();
      performUndo();
    });

    els.nextRoundBtn.addEventListener('click', () => {
      cancelPendingC4Audio();
      muehleSelectedNode = -1;
      muehleLastAnimatedKey = '';
      clearMuehleFx();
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
      muehleSelectedNode = -1;
      muehleLastAnimatedKey = '';
      muehleIntroKey = '';
      clearMuehleFx();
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
      if (isLocalRoundActive()) return;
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
        closeProfileSettings();
        if (muehleSelectedNode >= 0) {
          muehleSelectedNode = -1;
          if (isMuehleActive()) renderBoard();
        }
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
      } else if (
        state.variant !== 'ultimate' &&
        state.variant !== 'connect4' &&
        state.variant !== 'muehle' &&
        e.key >= '1' &&
        e.key <= '9'
      ) {
        handleClassicCellClick(Number(e.key) - 1);
      } else if (e.code === 'Space' && roundOver) {
        e.preventDefault();
        cancelPendingC4Audio();
        muehleSelectedNode = -1;
        muehleLastAnimatedKey = '';
        clearMuehleFx();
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
  buildMuehleBoardDom();
  bindEvents();
  checkInviteParam();
  render();
})();
