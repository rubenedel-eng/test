(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(
      require('./game.js'),
      require('./ultimate.js'),
      require('./connect4.js'),
      require('./muehle.js'),
      require('./mqtt-ws.js')
    );
  } else {
    root.TicTacToeOnline = factory(
      root.TicTacToeEngine,
      root.UltimateTicTacToeEngine,
      root.Connect4Engine,
      root.MuehleEngine,
      root.MqttWsClient
    );
  }
})(typeof self !== 'undefined' ? self : this, function (Engine, UltimateEngine, Connect4Engine, MuehleEngine, MqttWs) {
  const DEFAULT_BROKERS = [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt'
  ];
  const TOPIC_PREFIX = 'ttt-rubenedel-v1/';
  const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  function getEngineForVariant(variant) {
    if (variant === 'ultimate' && UltimateEngine) return UltimateEngine;
    if (variant === 'connect4' && Connect4Engine) return Connect4Engine;
    if (variant === 'muehle' && MuehleEngine) return MuehleEngine;
    return Engine;
  }

  function getEngineForState(state) {
    return getEngineForVariant(state && state.variant);
  }

  function generateRoomCode(length = 6) {
    let code = '';
    for (let i = 0; i < length; i++) {
      code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
    return code;
  }

  function normalizeRoomCode(raw) {
    return String(raw || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .trim();
  }

  function createOnlineSession(options = {}) {
    const role = options.role === 'guest' ? 'guest' : 'host';
    const variant =
      options.variant === 'ultimate'
        ? 'ultimate'
        : options.variant === 'connect4'
        ? 'connect4'
        : options.variant === 'muehle'
        ? 'muehle'
        : 'classic';
    const mySymbol = role === 'host' ? 'X' : 'O';
    const opponentSymbol = role === 'host' ? 'O' : 'X';
    const roomCode =
      role === 'host'
        ? normalizeRoomCode(options.roomCode) || generateRoomCode(6)
        : normalizeRoomCode(options.roomCode);

    if (!roomCode || roomCode.length < 4) {
      throw new Error('Ungültiger Raumcode.');
    }

    const topic = TOPIC_PREFIX + roomCode;
    const senderId = `p_${Math.random().toString(36).slice(2, 10)}`;
    const brokers = options.brokers || DEFAULT_BROKERS;
    const clientFactory = options.clientFactory || MqttWs.createClient;
    const onUpdate = typeof options.onUpdate === 'function' ? options.onUpdate : () => {};

    let myName = (options.playerName || (role === 'host' ? 'Spieler 1' : 'Spieler 2')).trim();
    let myElo = Number.isFinite(Number(options.playerElo)) ? Math.round(Number(options.playerElo)) : 1200;
    let myGames = Number.isFinite(Number(options.playerGames))
      ? Math.max(0, Math.floor(Number(options.playerGames)))
      : 0;
    let hostName = role === 'host' ? myName : 'Host';
    let guestName = role === 'guest' ? myName : 'Gast';
    let hostElo = role === 'host' ? myElo : 1200;
    let guestElo = role === 'guest' ? myElo : 1200;
    let hostGames = role === 'host' ? myGames : 0;
    let guestGames = role === 'guest' ? myGames : 0;
    let ranked = role === 'host' ? options.ranked !== false : true;
    let guestId = null;

    const initialEngine = getEngineForVariant(variant);
    let state = initialEngine.createGameState({
      mode: options.mode || 'free',
      starterMode: options.starterMode,
      alternateStarter: options.alternateStarter !== undefined ? options.alternateStarter : true,
      turnTimeLimitSec: options.turnTimeLimitSec
    });

    let phase = 'connecting';
    let statusMessage = 'Verbinde mit Spielserver...';
    let errorMessage = null;
    let opponentConnected = false;
    let lastOpponentSeenAt = 0;
    let destroyed = false;

    const seenResetIds = new Set();
    let helloRetryTimer = null;
    let helloAttempts = 0;
    let heartbeatTimer = null;
    let watchdogTimer = null;
    let client = null;

    function snapshot() {
      return {
        role,
        mySymbol,
        roomCode,
        phase,
        statusMessage,
        errorMessage,
        hostName,
        guestName,
        hostElo,
        guestElo,
        hostGames,
        guestGames,
        ranked,
        opponentConnected,
        state
      };
    }

    function notify() {
      if (!destroyed) onUpdate(snapshot());
    }

    function clearTimers() {
      if (helloRetryTimer) {
        clearInterval(helloRetryTimer);
        helloRetryTimer = null;
      }
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
      if (watchdogTimer) {
        clearInterval(watchdogTimer);
        watchdogTimer = null;
      }
    }

    function publishJson(payload) {
      if (!client) return false;
      return client.publish(topic, JSON.stringify({ ...payload, senderId }));
    }

    function startHeartbeat() {
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      if (watchdogTimer) clearInterval(watchdogTimer);

      heartbeatTimer = setInterval(() => {
        if (destroyed) return;
        if (phase === 'connected' || role === 'host') {
          publishJson({ type: 'heartbeat', name: myName });
        }
      }, 4000);

      watchdogTimer = setInterval(() => {
        if (destroyed || !opponentConnected) return;
        if (Date.now() - lastOpponentSeenAt > 15000) {
          opponentConnected = false;
          phase = 'opponent_left';
          statusMessage = `${role === 'host' ? guestName : hostName} antwortet gerade nicht...`;
          notify();
        }
      }, 3000);
    }

    function sendHelloLoop() {
      if (helloRetryTimer) clearInterval(helloRetryTimer);
      helloAttempts = 0;
      const tryHello = () => {
        if (destroyed || phase === 'connected') {
          if (helloRetryTimer) {
            clearInterval(helloRetryTimer);
            helloRetryTimer = null;
          }
          return;
        }
        helloAttempts += 1;
        if (helloAttempts > 8) {
          clearInterval(helloRetryTimer);
          helloRetryTimer = null;
          phase = 'error';
          errorMessage = 'Raum nicht gefunden oder Host ist nicht mehr online.';
          statusMessage = errorMessage;
          notify();
          return;
        }
        publishJson({ type: 'hello', name: myName, elo: myElo, games: myGames });
      };
      tryHello();
      helloRetryTimer = setInterval(tryHello, 1500);
    }

    function handleMessage(msg) {
      if (!msg || typeof msg !== 'object' || msg.senderId === senderId) return;

      lastOpponentSeenAt = Date.now();

      if (msg.type === 'hello' && role === 'host') {
        if (!guestId || guestId === msg.senderId || !opponentConnected) {
          guestId = msg.senderId;
          guestName = (msg.name || 'Spieler 2').trim() || 'Spieler 2';
          if (Number.isFinite(Number(msg.elo))) guestElo = Math.round(Number(msg.elo));
          if (Number.isFinite(Number(msg.games))) guestGames = Math.max(0, Math.floor(Number(msg.games)));
          opponentConnected = true;
          phase = 'connected';
          errorMessage = null;
          statusMessage = `Verbunden mit ${guestName}`;
          publishJson({
            type: 'welcome',
            guestId,
            hostName,
            guestName,
            hostElo,
            guestElo,
            hostGames,
            guestGames,
            ranked,
            state
          });
          startHeartbeat();
          notify();
        } else {
          publishJson({ type: 'room_full', targetId: msg.senderId });
        }
        return;
      }

      if (msg.type === 'welcome' && role === 'guest') {
        if (msg.guestId !== senderId) return;
        if (helloRetryTimer) {
          clearInterval(helloRetryTimer);
          helloRetryTimer = null;
        }
        hostName = (msg.hostName || 'Spieler 1').trim() || 'Spieler 1';
        guestName = myName;
        if (Number.isFinite(Number(msg.hostElo))) hostElo = Math.round(Number(msg.hostElo));
        if (Number.isFinite(Number(msg.hostGames))) hostGames = Math.max(0, Math.floor(Number(msg.hostGames)));
        guestElo = myElo;
        guestGames = myGames;
        if (typeof msg.ranked === 'boolean') ranked = msg.ranked;
        state = msg.state;
        opponentConnected = true;
        phase = 'connected';
        errorMessage = null;
        statusMessage = `Verbunden mit ${hostName}`;
        startHeartbeat();
        notify();
        return;
      }

      if (msg.type === 'room_full' && role === 'guest' && msg.targetId === senderId) {
        clearTimers();
        phase = 'error';
        errorMessage = 'Dieser Raum ist bereits voll (2 Spieler).';
        statusMessage = errorMessage;
        notify();
        return;
      }

      if (msg.type === 'heartbeat') {
        if (phase === 'opponent_left') {
          phase = 'connected';
          opponentConnected = true;
          statusMessage = `Wieder verbunden mit ${role === 'host' ? guestName : hostName}`;
          notify();
        }
        return;
      }

      if (msg.type === 'name_update') {
        const clean = (msg.name || '').trim();
        let changed = false;
        if (clean) {
          if (role === 'host') guestName = clean;
          else hostName = clean;
          changed = true;
        }
        if (Number.isFinite(Number(msg.elo))) {
          const eloVal = Math.round(Number(msg.elo));
          if (role === 'host') guestElo = eloVal;
          else hostElo = eloVal;
          changed = true;
        }
        if (Number.isFinite(Number(msg.games))) {
          const gVal = Math.max(0, Math.floor(Number(msg.games)));
          if (role === 'host') guestGames = gVal;
          else hostGames = gVal;
          changed = true;
        }
        if (changed) notify();
        return;
      }

      if (msg.type === 'move') {
        if (msg.symbol !== opponentSymbol) return;
        if (msg.round !== state.round || msg.moveCount !== state.history.length) {
          if (role === 'guest') {
            publishJson({ type: 'sync_request' });
          }
          return;
        }
        const activeEngine = getEngineForState(state);
        const res =
          state.variant === 'ultimate'
            ? activeEngine.makeMove(state, msg.boardIndex, msg.cellIndex)
            : state.variant === 'muehle'
            ? activeEngine.makeMove(state, msg.move)
            : activeEngine.makeMove(state, msg.index);
        if (res.ok) {
          state = res.state;
          notify();
        }
        return;
      }

      if (msg.type === 'timeout') {
        if (
          msg.round !== state.round ||
          msg.moveCount !== state.history.length ||
          msg.loser !== state.currentPlayer
        ) {
          if (role === 'guest') {
            publishJson({ type: 'sync_request' });
          }
          return;
        }
        const res = getEngineForState(state).forfeitByTimeout(state);
        if (res.ok) {
          state = res.state;
          notify();
        }
        return;
      }

      if (msg.type === 'next_round') {
        if (msg.fromRound === state.round && (state.winner || state.isDraw || state.matchWinner)) {
          state = getEngineForState(state).startNextRound(state, msg.startingPlayer);
          notify();
        }
        return;
      }

      if (msg.type === 'reset_match') {
        if (msg.resetId && seenResetIds.has(msg.resetId)) return;
        if (msg.resetId) seenResetIds.add(msg.resetId);
        state = getEngineForState(state).resetMatch(state, msg.startingPlayer);
        notify();
        return;
      }

      if (msg.type === 'sync_request' && role === 'host') {
        publishJson({
          type: 'sync',
          hostName,
          guestName,
          hostElo,
          guestElo,
          hostGames,
          guestGames,
          ranked,
          state
        });
        return;
      }

      if (msg.type === 'sync' && role === 'guest') {
        state = msg.state;
        if (msg.hostName) hostName = msg.hostName;
        if (msg.guestName) guestName = msg.guestName;
        if (Number.isFinite(Number(msg.hostElo))) hostElo = Math.round(Number(msg.hostElo));
        if (Number.isFinite(Number(msg.guestElo))) guestElo = Math.round(Number(msg.guestElo));
        if (Number.isFinite(Number(msg.hostGames))) hostGames = Math.max(0, Math.floor(Number(msg.hostGames)));
        if (Number.isFinite(Number(msg.guestGames))) guestGames = Math.max(0, Math.floor(Number(msg.guestGames)));
        if (typeof msg.ranked === 'boolean') ranked = msg.ranked;
        notify();
        return;
      }

      if (msg.type === 'leave') {
        opponentConnected = false;
        phase = 'opponent_left';
        statusMessage = `${role === 'host' ? guestName : hostName} hat den Raum verlassen.`;
        if (role === 'host') {
          guestId = null;
        }
        notify();
      }
    }

    function start() {
      client = clientFactory(brokers);
      client.subscribe(topic);

      client.on('connect', () => {
        if (destroyed) return;
        if (role === 'host' && phase === 'connecting') {
          statusMessage = 'Raum wird vorbereitet...';
          notify();
        } else if (role === 'guest' && phase === 'connecting') {
          statusMessage = `Trete Raum ${roomCode} bei...`;
          notify();
        }
      });

      client.on('subscribed', () => {
        if (destroyed) return;
        if (role === 'host') {
          if (phase === 'connecting') {
            phase = 'waiting';
            statusMessage = 'Warte auf Mitspieler...';
            notify();
          } else if (phase === 'connected') {
            publishJson({
              type: 'sync',
              hostName,
              guestName,
              hostElo,
              guestElo,
              hostGames,
              guestGames,
              ranked,
              state
            });
          }
        } else {
          if (phase === 'connecting' || phase === 'waiting') {
            phase = 'waiting';
            statusMessage = `Suche Raum ${roomCode}...`;
            notify();
            sendHelloLoop();
          } else if (phase === 'connected') {
            publishJson({ type: 'hello', name: myName });
          }
        }
      });

      client.on('message', (t, rawPayload) => {
        if (t !== topic || destroyed) return;
        try {
          const msg = JSON.parse(rawPayload);
          handleMessage(msg);
        } catch {
          // Ignore malformed JSON
        }
      });

      client.on('close', () => {
        if (destroyed || phase === 'error') return;
        statusMessage = 'Verbindung unterbrochen, verbinde neu...';
        notify();
      });

      client.on('error', (err) => {
        if (destroyed) return;
        clearTimers();
        phase = 'error';
        errorMessage = err.message || 'Verbindung zum Online-Server fehlgeschlagen.';
        statusMessage = errorMessage;
        notify();
      });

      client.connect();
    }

    function sendMove(arg1, arg2) {
      if (phase !== 'connected' || state.currentPlayer !== mySymbol) {
        return { ok: false, reason: 'not_your_turn' };
      }
      const prevMoveCount = state.history.length;
      const activeEngine = getEngineForState(state);
      const isUltimate = state.variant === 'ultimate';
      const isMuehle = state.variant === 'muehle';
      const res = isUltimate
        ? activeEngine.makeMove(state, arg1, arg2)
        : activeEngine.makeMove(state, arg1);
      if (!res.ok) return res;
      state = res.state;
      publishJson(
        isUltimate
          ? {
              type: 'move',
              symbol: mySymbol,
              boardIndex: arg1,
              cellIndex: arg2,
              round: state.round,
              moveCount: prevMoveCount
            }
          : isMuehle
          ? {
              type: 'move',
              symbol: mySymbol,
              move: arg1,
              round: state.round,
              moveCount: prevMoveCount
            }
          : {
              type: 'move',
              symbol: mySymbol,
              index: arg1,
              round: state.round,
              moveCount: prevMoveCount
            }
      );
      notify();
      return { ok: true, state };
    }

    function sendTimeout() {
      if (phase !== 'connected') return { ok: false, reason: 'not_connected' };
      const loser = state.currentPlayer;
      const moveCount = state.history.length;
      const round = state.round;
      const res = getEngineForState(state).forfeitByTimeout(state);
      if (!res.ok) return res;
      state = res.state;
      publishJson({
        type: 'timeout',
        loser,
        round,
        moveCount
      });
      notify();
      return { ok: true, state };
    }

    function sendNextRound() {
      if (phase !== 'connected') return false;
      if (!(state.winner || state.isDraw || state.matchWinner)) return false;
      const fromRound = state.round;
      state = getEngineForState(state).startNextRound(state);
      publishJson({ type: 'next_round', fromRound, startingPlayer: state.startingPlayer });
      notify();
      return true;
    }

    function sendResetMatch() {
      if (phase !== 'connected' && role !== 'host') return false;
      const resetId = `r_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      seenResetIds.add(resetId);
      state = getEngineForState(state).resetMatch(state);
      publishJson({ type: 'reset_match', resetId, startingPlayer: state.startingPlayer });
      notify();
      return true;
    }

    function updateName(newName) {
      updateProfile({ name: newName });
    }

    function updateProfile({ name, elo, games } = {}) {
      if (name !== undefined) {
        const clean = (name || '').trim() || (role === 'host' ? 'Spieler 1' : 'Spieler 2');
        myName = clean;
        if (role === 'host') hostName = clean;
        else guestName = clean;
      }
      if (Number.isFinite(Number(elo))) {
        myElo = Math.round(Number(elo));
        if (role === 'host') hostElo = myElo;
        else guestElo = myElo;
      }
      if (Number.isFinite(Number(games))) {
        myGames = Math.max(0, Math.floor(Number(games)));
        if (role === 'host') hostGames = myGames;
        else guestGames = myGames;
      }
      if (phase === 'connected') {
        publishJson({ type: 'name_update', name: myName, elo: myElo, games: myGames });
      }
      notify();
    }

    function leave() {
      if (destroyed) return;
      if (client) {
        publishJson({ type: 'leave', name: myName });
      }
      destroyed = true;
      clearTimers();
      if (client) {
        client.close();
        client = null;
      }
    }

    return {
      start,
      sendMove,
      sendTimeout,
      sendNextRound,
      sendResetMatch,
      updateName,
      updateProfile,
      leave,
      getSnapshot: snapshot
    };
  }

  function createMatchmaker(options = {}) {
    const variant =
      options.variant === 'ultimate'
        ? 'ultimate'
        : options.variant === 'connect4'
        ? 'connect4'
        : options.variant === 'muehle'
        ? 'muehle'
        : 'classic';
    const ranked = options.ranked !== false;
    const topic = `${TOPIC_PREFIX}mm/${variant}/${ranked ? 'ranked' : 'unranked'}`;
    const playerId =
      options.playerId ||
      `mm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    const myName = (options.playerName || 'Spieler').trim() || 'Spieler';
    const myElo = Number.isFinite(Number(options.playerElo))
      ? Math.round(Number(options.playerElo))
      : 1200;
    const myGames = Number.isFinite(Number(options.playerGames))
      ? Math.max(0, Math.floor(Number(options.playerGames)))
      : 0;
    const brokers = options.brokers || DEFAULT_BROKERS;
    const clientFactory = options.clientFactory || MqttWs.createClient;
    const onUpdate = typeof options.onUpdate === 'function' ? options.onUpdate : () => {};
    const onMatch = typeof options.onMatch === 'function' ? options.onMatch : () => {};
    const seekIntervalMs = Number(options.seekIntervalMs) > 0 ? Number(options.seekIntervalMs) : 1500;
    const offerTimeoutMs = Number(options.offerTimeoutMs) > 0 ? Number(options.offerTimeoutMs) : 4000;
    const closeDelayMs =
      options.closeDelayMs !== undefined ? Math.max(0, Number(options.closeDelayMs)) : 120;

    let phase = 'connecting'; // 'connecting' | 'searching' | 'offering' | 'matched' | 'cancelled' | 'error'
    let statusMessage = 'Verbinde mit Spielersuche...';
    let errorMessage = null;
    let startedAt = Date.now();
    let pendingOffer = null; // { otherId, offerId, roomCode, oppName, oppElo, oppGames }
    let destroyed = false;
    let client = null;
    let seekTimer = null;
    let offerTimer = null;
    let closeTimer = null;
    let lastSeekReplyAt = 0;
    const recentDeclines = new Map(); // otherId -> expiresAt

    function snapshot() {
      return {
        phase,
        variant,
        ranked,
        playerId,
        statusMessage,
        errorMessage,
        startedAt
      };
    }

    function notify() {
      if (!destroyed) onUpdate(snapshot());
    }

    function clearTimers() {
      if (seekTimer) {
        clearInterval(seekTimer);
        seekTimer = null;
      }
      if (offerTimer) {
        clearTimeout(offerTimer);
        offerTimer = null;
      }
    }

    function closeClient() {
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
      if (client) {
        try {
          client.close();
        } catch {
          // Ignore close errors
        }
        client = null;
      }
    }

    function publishJson(payload) {
      if (!client) return false;
      return client.publish(topic, JSON.stringify({ ...payload, ts: Date.now() }));
    }

    function sendSeek() {
      if (destroyed || phase !== 'searching') return;
      publishJson({
        type: 'seek',
        playerId,
        name: myName,
        elo: myElo,
        games: myGames
      });
    }

    function returnToSearching() {
      if (destroyed || phase === 'matched' || phase === 'cancelled' || phase === 'error') return;
      if (offerTimer) {
        clearTimeout(offerTimer);
        offerTimer = null;
      }
      pendingOffer = null;
      phase = 'searching';
      statusMessage = 'Suche zufälligen Gegner...';
      notify();
      sendSeek();
    }

    function finishMatch(matchInfo) {
      if (destroyed || phase === 'matched') return;
      phase = 'matched';
      clearTimers();
      statusMessage = `Gegner gefunden: ${matchInfo.opponentName}!`;
      notify();
      destroyed = true;
      if (closeDelayMs > 0) {
        closeTimer = setTimeout(closeClient, closeDelayMs);
      } else {
        closeClient();
      }
      onMatch(matchInfo);
    }

    function isDeclinedRecently(otherId) {
      const expiresAt = recentDeclines.get(otherId);
      if (!expiresAt) return false;
      if (Date.now() >= expiresAt) {
        recentDeclines.delete(otherId);
        return false;
      }
      return true;
    }

    function handleMessage(msg) {
      if (destroyed || !msg || typeof msg !== 'object') return;

      if (msg.type === 'seek') {
        const otherId = String(msg.playerId || '');
        if (!otherId || otherId === playerId) return;
        if (phase !== 'searching') return;
        if (isDeclinedRecently(otherId)) return;

        // Deterministic tie-breaker: higher playerId sends the offer
        if (playerId > otherId) {
          const offerId = `of_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
          const roomCode = generateRoomCode(6);
          pendingOffer = {
            otherId,
            offerId,
            roomCode,
            oppName: (msg.name || 'Spieler').trim() || 'Spieler',
            oppElo: Number.isFinite(Number(msg.elo)) ? Math.round(Number(msg.elo)) : 1200,
            oppGames: Number.isFinite(Number(msg.games)) ? Math.max(0, Math.floor(Number(msg.games))) : 0
          };
          phase = 'offering';
          statusMessage = 'Gegner gefunden — verbinde...';
          notify();
          publishJson({
            type: 'offer',
            from: playerId,
            to: otherId,
            offerId,
            roomCode,
            name: myName,
            elo: myElo,
            games: myGames
          });
          if (offerTimer) clearTimeout(offerTimer);
          offerTimer = setTimeout(() => {
            if (phase === 'offering' && pendingOffer && pendingOffer.offerId === offerId) {
              recentDeclines.set(otherId, Date.now() + 1200);
              returnToSearching();
            }
          }, offerTimeoutMs);
        } else {
          // Reply with a fresh seek so the higher-ID peer can immediately offer
          const now = Date.now();
          if (now - lastSeekReplyAt > 450) {
            lastSeekReplyAt = now;
            sendSeek();
          }
        }
        return;
      }

      if (msg.type === 'offer') {
        if (msg.to !== playerId) return;
        const fromId = String(msg.from || '');
        if (!fromId || fromId === playerId) return;

        if (phase !== 'searching') {
          publishJson({
            type: 'decline',
            from: playerId,
            to: fromId,
            offerId: msg.offerId
          });
          return;
        }

        const roomCode = normalizeRoomCode(msg.roomCode);
        if (!roomCode || roomCode.length < 4) return;

        const oppName = (msg.name || 'Spieler').trim() || 'Spieler';
        const oppElo = Number.isFinite(Number(msg.elo)) ? Math.round(Number(msg.elo)) : 1200;
        const oppGames = Number.isFinite(Number(msg.games)) ? Math.max(0, Math.floor(Number(msg.games))) : 0;

        publishJson({
          type: 'accept',
          from: playerId,
          to: fromId,
          offerId: msg.offerId,
          roomCode,
          name: myName,
          elo: myElo,
          games: myGames
        });

        finishMatch({
          role: 'guest',
          roomCode,
          variant,
          ranked,
          opponentName: oppName,
          opponentElo: oppElo,
          opponentGames: oppGames
        });
        return;
      }

      if (msg.type === 'accept') {
        if (msg.to !== playerId) return;
        if (phase !== 'offering' || !pendingOffer || pendingOffer.offerId !== msg.offerId) return;
        const match = pendingOffer;
        pendingOffer = null;
        finishMatch({
          role: 'host',
          roomCode: match.roomCode,
          variant,
          ranked,
          opponentName: (msg.name || match.oppName || 'Spieler').trim() || 'Spieler',
          opponentElo: Number.isFinite(Number(msg.elo)) ? Math.round(Number(msg.elo)) : match.oppElo,
          opponentGames: Number.isFinite(Number(msg.games))
            ? Math.max(0, Math.floor(Number(msg.games)))
            : match.oppGames
        });
        return;
      }

      if (msg.type === 'decline') {
        if (msg.to !== playerId) return;
        if (phase === 'offering' && pendingOffer && pendingOffer.offerId === msg.offerId) {
          recentDeclines.set(pendingOffer.otherId, Date.now() + 1200);
          returnToSearching();
        }
        return;
      }

      if (msg.type === 'cancel') {
        if (phase === 'offering' && pendingOffer && pendingOffer.otherId === msg.playerId) {
          returnToSearching();
        }
      }
    }

    function start() {
      startedAt = Date.now();
      client = clientFactory(brokers);
      client.subscribe(topic);

      client.on('connect', () => {
        if (destroyed) return;
        if (phase === 'connecting') {
          statusMessage = 'Suche zufälligen Gegner...';
          notify();
        }
      });

      client.on('subscribed', () => {
        if (destroyed) return;
        if (phase === 'connecting') {
          phase = 'searching';
          statusMessage = 'Suche zufälligen Gegner...';
          notify();
          sendSeek();
          if (!destroyed && phase === 'searching') {
            if (seekTimer) clearInterval(seekTimer);
            seekTimer = setInterval(sendSeek, seekIntervalMs);
          }
        }
      });

      client.on('message', (t, rawPayload) => {
        if (t !== topic || destroyed) return;
        try {
          handleMessage(JSON.parse(rawPayload));
        } catch {
          // Ignore malformed JSON
        }
      });

      client.on('close', () => {
        if (destroyed || phase === 'error' || phase === 'matched') return;
        statusMessage = 'Verbindung unterbrochen, verbinde neu...';
        notify();
      });

      client.on('error', (err) => {
        if (destroyed) return;
        clearTimers();
        phase = 'error';
        errorMessage = err.message || 'Verbindung zur Spielersuche fehlgeschlagen.';
        statusMessage = errorMessage;
        notify();
      });

      client.connect();
    }

    function cancel() {
      if (destroyed) return;
      if (client) {
        publishJson({ type: 'cancel', playerId });
      }
      destroyed = true;
      phase = 'cancelled';
      clearTimers();
      closeClient();
    }

    return {
      start,
      cancel,
      getSnapshot: snapshot
    };
  }

  return {
    DEFAULT_BROKERS,
    generateRoomCode,
    normalizeRoomCode,
    createOnlineSession,
    createMatchmaker
  };
});
