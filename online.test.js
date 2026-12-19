const test = require('node:test');
const assert = require('node:assert/strict');
const Online = require('./online.js');

function waitFor(fn, timeoutMs = 10000, label = 'condition') {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const timer = setInterval(() => {
      try {
        const val = fn();
        if (val) {
          clearInterval(timer);
          resolve(val);
        } else if (Date.now() - start > timeoutMs) {
          clearInterval(timer);
          reject(new Error(`Timeout waiting for ${label}`));
        }
      } catch (err) {
        clearInterval(timer);
        reject(err);
      }
    }, 30);
  });
}

test('full 2-player online match synchronization over live broker', async () => {
  const roomCode = Online.generateRoomCode(6);
  let hostSnap = null;
  let guestSnap = null;

  const host = Online.createOnlineSession({
    role: 'host',
    roomCode,
    playerName: 'Alice',
    mode: 'bo3',
    alternateStarter: true,
    onUpdate: (snap) => {
      hostSnap = snap;
    }
  });

  host.start();
  await waitFor(() => hostSnap && hostSnap.phase === 'waiting', 10000, 'host waiting');

  const guest = Online.createOnlineSession({
    role: 'guest',
    roomCode,
    playerName: 'Bob',
    onUpdate: (snap) => {
      guestSnap = snap;
    }
  });

  guest.start();
  await waitFor(
    () => hostSnap?.phase === 'connected' && guestSnap?.phase === 'connected',
    10000,
    'both connected'
  );

  assert.equal(hostSnap.hostName, 'Alice');
  assert.equal(hostSnap.guestName, 'Bob');
  assert.equal(guestSnap.hostName, 'Alice');
  assert.equal(guestSnap.guestName, 'Bob');
  assert.equal(guestSnap.state.mode, 'bo3');

  // Guest cannot play out of turn (X starts)
  const badMove = guest.sendMove(0);
  assert.equal(badMove.ok, false);

  // Round 1: X (0), O (1), X (4), O (2), X (8) -> X wins
  assert.equal(host.sendMove(0).ok, true);
  await waitFor(() => guestSnap.state.board[0] === 'X', 6000, 'guest sees X at 0');

  assert.equal(guest.sendMove(1).ok, true);
  await waitFor(() => hostSnap.state.board[1] === 'O', 6000, 'host sees O at 1');

  assert.equal(host.sendMove(4).ok, true);
  await waitFor(() => guestSnap.state.board[4] === 'X', 6000, 'guest sees X at 4');

  assert.equal(guest.sendMove(2).ok, true);
  await waitFor(() => hostSnap.state.board[2] === 'O', 6000, 'host sees O at 2');

  assert.equal(host.sendMove(8).ok, true);
  await waitFor(() => guestSnap.state.winner === 'X', 6000, 'guest sees X win');

  assert.equal(hostSnap.state.scores.X, 1);
  assert.equal(guestSnap.state.scores.X, 1);

  // Guest triggers next round (Round 2 starts with O because alternateStarter is true)
  assert.equal(guest.sendNextRound(), true);
  await waitFor(
    () => hostSnap.state.round === 2 && guestSnap.state.round === 2,
    6000,
    'both advance to round 2'
  );
  assert.equal(hostSnap.state.currentPlayer, 'O');
  assert.equal(guestSnap.state.currentPlayer, 'O');

  // Guest (O) makes opening move in Round 2
  assert.equal(guest.sendMove(4).ok, true);
  await waitFor(() => hostSnap.state.board[4] === 'O', 6000, 'host sees O opening in round 2');

  // Guest leaves -> Host sees opponent_left
  guest.leave();
  await waitFor(() => hostSnap.phase === 'opponent_left', 6000, 'host sees guest leave');

  host.leave();
});

test('online Ultimate Tic-Tac-Toe synchronizes variant, forced target board, and moves', async () => {
  const roomCode = Online.generateRoomCode(6);
  let hostSnap = null;
  let guestSnap = null;

  const host = Online.createOnlineSession({
    role: 'host',
    variant: 'ultimate',
    roomCode,
    playerName: 'Clara',
    mode: 'free',
    onUpdate: (snap) => {
      hostSnap = snap;
    }
  });

  host.start();
  await waitFor(() => hostSnap && hostSnap.phase === 'waiting', 10000, 'ultimate host waiting');

  const guest = Online.createOnlineSession({
    role: 'guest',
    roomCode,
    playerName: 'David',
    onUpdate: (snap) => {
      guestSnap = snap;
    }
  });

  guest.start();
  await waitFor(
    () => hostSnap?.phase === 'connected' && guestSnap?.phase === 'connected',
    10000,
    'ultimate both connected'
  );

  assert.equal(guestSnap.state.variant, 'ultimate');
  assert.equal(guestSnap.state.activeBoard, null);

  // Host (X) plays (4, 2) -> forces Guest (O) into board 2
  assert.equal(host.sendMove(4, 2).ok, true);
  await waitFor(() => guestSnap.state.boards[4][2] === 'X', 6000, 'guest sees X at (4, 2)');
  assert.equal(guestSnap.state.activeBoard, 2);

  // Guest cannot play in wrong board (e.g. board 0)
  assert.equal(guest.sendMove(0, 0).ok, false);

  // Guest plays (2, 7) -> forces Host into board 7
  assert.equal(guest.sendMove(2, 7).ok, true);
  await waitFor(() => hostSnap.state.boards[2][7] === 'O', 6000, 'host sees O at (2, 7)');
  assert.equal(hostSnap.state.activeBoard, 7);

  // Host times out -> Guest (O) wins round on both clients
  assert.equal(hostSnap.state.turnTimeLimitSec, 120);
  assert.equal(guestSnap.state.turnTimeLimitSec, 120);
  const timeoutRes = host.sendTimeout();
  assert.equal(timeoutRes.ok, true);
  await waitFor(
    () => guestSnap.state.winner === 'O' && guestSnap.state.winReason === 'timeout',
    6000,
    'guest receives timeout win'
  );
  assert.equal(hostSnap.state.scores.O, 1);
  assert.equal(guestSnap.state.scores.O, 1);

  guest.leave();
  host.leave();
});

test('online random starter stays synchronized across welcome, next_round, and reset_match', () => {
  const subscribers = new Map();
  function createMockClient() {
    const handlers = {};
    let topic = '';
    return {
      on(ev, fn) {
        handlers[ev] = fn;
      },
      subscribe(t) {
        topic = t;
      },
      connect() {
        if (!subscribers.has(topic)) subscribers.set(topic, new Set());
        subscribers.get(topic).add(this);
        if (handlers.connect) handlers.connect();
        if (handlers.subscribed) handlers.subscribed();
      },
      publish(t, payload) {
        const set = subscribers.get(t);
        if (!set) return false;
        for (const sub of set) {
          sub._deliver(t, payload);
        }
        return true;
      },
      _deliver(t, payload) {
        if (handlers.message) handlers.message(t, payload);
      },
      close() {
        const set = subscribers.get(topic);
        if (set) set.delete(this);
      }
    };
  }

  let hostSnap = null;
  let guestSnap = null;
  const host = Online.createOnlineSession({
    role: 'host',
    roomCode: 'RND123',
    starterMode: 'random',
    alternateStarter: false,
    clientFactory: createMockClient,
    onUpdate: (s) => {
      hostSnap = s;
    }
  });
  host.start();

  const guest = Online.createOnlineSession({
    role: 'guest',
    roomCode: 'RND123',
    clientFactory: createMockClient,
    onUpdate: (s) => {
      guestSnap = s;
    }
  });
  guest.start();

  assert.equal(hostSnap.phase, 'connected');
  assert.equal(guestSnap.phase, 'connected');
  assert.equal(guestSnap.state.starterMode, 'random');
  assert.equal(guestSnap.state.startingPlayer, hostSnap.state.startingPlayer);
  assert.equal(guestSnap.state.currentPlayer, hostSnap.state.currentPlayer);

  for (let i = 0; i < 12; i++) {
    host.sendResetMatch();
    assert.equal(guestSnap.state.startingPlayer, hostSnap.state.startingPlayer);
    assert.equal(guestSnap.state.currentPlayer, hostSnap.state.currentPlayer);
  }

  guest.leave();
  host.leave();
});

test('online Vier Gewinnt synchronizes variant, gravity drops, wins, and timeout', () => {
  const subscribers = new Map();
  function createMockClient() {
    const handlers = {};
    let topic = '';
    return {
      on(ev, fn) {
        handlers[ev] = fn;
      },
      subscribe(t) {
        topic = t;
      },
      connect() {
        if (!subscribers.has(topic)) subscribers.set(topic, new Set());
        subscribers.get(topic).add(this);
        if (handlers.connect) handlers.connect();
        if (handlers.subscribed) handlers.subscribed();
      },
      publish(t, payload) {
        const set = subscribers.get(t);
        if (!set) return false;
        for (const sub of set) {
          sub._deliver(t, payload);
        }
        return true;
      },
      _deliver(t, payload) {
        if (handlers.message) handlers.message(t, payload);
      },
      close() {
        const set = subscribers.get(topic);
        if (set) set.delete(this);
      }
    };
  }

  let hostSnap = null;
  let guestSnap = null;
  const host = Online.createOnlineSession({
    role: 'host',
    variant: 'connect4',
    roomCode: 'C4TEST',
    starterMode: 'X',
    clientFactory: createMockClient,
    onUpdate: (s) => {
      hostSnap = s;
    }
  });
  host.start();

  const guest = Online.createOnlineSession({
    role: 'guest',
    roomCode: 'C4TEST',
    clientFactory: createMockClient,
    onUpdate: (s) => {
      guestSnap = s;
    }
  });
  guest.start();

  assert.equal(guestSnap.state.variant, 'connect4');
  assert.equal(guest.sendMove(3).ok, false); // Not guest's turn

  // X wins horizontally on bottom row (cols 0,1,2,3) while O drops in col 6
  assert.equal(host.sendMove(0).ok, true);
  assert.equal(guest.sendMove(6).ok, true);
  assert.equal(host.sendMove(1).ok, true);
  assert.equal(guest.sendMove(6).ok, true);
  assert.equal(host.sendMove(2).ok, true);
  assert.equal(guest.sendMove(6).ok, true);
  assert.equal(host.sendMove(3).ok, true);

  assert.equal(hostSnap.state.winner, 'X');
  assert.equal(guestSnap.state.winner, 'X');
  assert.equal(guestSnap.state.scores.X, 1);

  guest.leave();
  host.leave();
});

test('online Mühle synchronizes variant, placement, mill formation, and capture removal', () => {
  const subscribers = new Map();
  function createMockClient() {
    const handlers = {};
    let topic = '';
    return {
      on(ev, fn) {
        handlers[ev] = fn;
      },
      subscribe(t) {
        topic = t;
      },
      connect() {
        if (!subscribers.has(topic)) subscribers.set(topic, new Set());
        subscribers.get(topic).add(this);
        if (handlers.connect) handlers.connect();
        if (handlers.subscribed) handlers.subscribed();
      },
      publish(t, payload) {
        const set = subscribers.get(t);
        if (!set) return false;
        for (const sub of set) {
          sub._deliver(t, payload);
        }
        return true;
      },
      _deliver(t, payload) {
        if (handlers.message) handlers.message(t, payload);
      },
      close() {
        const set = subscribers.get(topic);
        if (set) set.delete(this);
      }
    };
  }

  let hostSnap = null;
  let guestSnap = null;
  const host = Online.createOnlineSession({
    role: 'host',
    variant: 'muehle',
    roomCode: 'MHL123',
    starterMode: 'X',
    clientFactory: createMockClient,
    onUpdate: (s) => {
      hostSnap = s;
    }
  });
  host.start();

  const guest = Online.createOnlineSession({
    role: 'guest',
    roomCode: 'MHL123',
    clientFactory: createMockClient,
    onUpdate: (s) => {
      guestSnap = s;
    }
  });
  guest.start();

  assert.equal(guestSnap.state.variant, 'muehle');
  assert.equal(host.sendMove({ type: 'place', to: 0 }).ok, true);
  assert.equal(guest.sendMove({ type: 'place', to: 21 }).ok, true);
  assert.equal(host.sendMove({ type: 'place', to: 1 }).ok, true);
  assert.equal(guest.sendMove({ type: 'place', to: 22 }).ok, true);
  assert.equal(host.sendMove({ type: 'place', to: 2 }).ok, true); // X completes mill [0,1,2]

  assert.equal(hostSnap.state.pendingCapture, true);
  assert.equal(guestSnap.state.pendingCapture, true);
  assert.equal(guestSnap.state.currentPlayer, 'X');
  assert.equal(guest.sendMove({ type: 'place', to: 9 }).ok, false); // Not guest's turn

  assert.equal(host.sendMove({ type: 'remove', index: 21 }).ok, true);
  assert.equal(guestSnap.state.pendingCapture, false);
  assert.equal(guestSnap.state.board[21], null);
  assert.equal(guestSnap.state.captured.X, 1);
  assert.equal(guestSnap.state.currentPlayer, 'O');

  guest.leave();
  host.leave();
});

test('online session exchanges Elo ratings and synchronizes live profile updates', () => {
  const subscribers = new Map();
  function createMockClient() {
    const handlers = {};
    let topic = '';
    return {
      on(ev, fn) {
        handlers[ev] = fn;
      },
      subscribe(t) {
        topic = t;
      },
      connect() {
        if (!subscribers.has(topic)) subscribers.set(topic, new Set());
        subscribers.get(topic).add(this);
        if (handlers.connect) handlers.connect();
        if (handlers.subscribed) handlers.subscribed();
      },
      publish(t, payload) {
        const set = subscribers.get(t);
        if (!set) return false;
        for (const sub of set) {
          sub._deliver(t, payload);
        }
        return true;
      },
      _deliver(t, payload) {
        if (handlers.message) handlers.message(t, payload);
      },
      close() {
        const set = subscribers.get(topic);
        if (set) set.delete(this);
      }
    };
  }

  let hostSnap = null;
  let guestSnap = null;
  const host = Online.createOnlineSession({
    role: 'host',
    roomCode: 'ELO123',
    playerName: 'Anna',
    playerElo: 1340,
    playerGames: 14,
    clientFactory: createMockClient,
    onUpdate: (s) => {
      hostSnap = s;
    }
  });
  host.start();

  const guest = Online.createOnlineSession({
    role: 'guest',
    roomCode: 'ELO123',
    playerName: 'Ben',
    playerElo: 1180,
    playerGames: 4,
    clientFactory: createMockClient,
    onUpdate: (s) => {
      guestSnap = s;
    }
  });
  guest.start();

  assert.equal(hostSnap.hostElo, 1340);
  assert.equal(hostSnap.guestElo, 1180);
  assert.equal(hostSnap.hostGames, 14);
  assert.equal(hostSnap.guestGames, 4);
  assert.equal(guestSnap.hostElo, 1340);
  assert.equal(guestSnap.guestElo, 1180);

  host.updateProfile({ name: 'Anna Pro', elo: 1358, games: 15 });
  assert.equal(guestSnap.hostName, 'Anna Pro');
  assert.equal(guestSnap.hostElo, 1358);
  assert.equal(guestSnap.hostGames, 15);

  guest.updateName('Benny');
  assert.equal(hostSnap.guestName, 'Benny');
  assert.equal(hostSnap.guestElo, 1180);

  guest.leave();
  host.leave();
});

test('online unranked flag (ranked: false) syncs via welcome and sync and defaults to true', () => {
  const subscribers = new Map();
  function createMockClient() {
    const handlers = {};
    let topic = '';
    return {
      on(ev, fn) {
        handlers[ev] = fn;
      },
      subscribe(t) {
        topic = t;
      },
      connect() {
        if (!subscribers.has(topic)) subscribers.set(topic, new Set());
        subscribers.get(topic).add(this);
        if (handlers.connect) handlers.connect();
        if (handlers.subscribed) handlers.subscribed();
      },
      publish(t, payload) {
        const set = subscribers.get(t);
        if (!set) return false;
        for (const sub of set) {
          sub._deliver(t, payload);
        }
        return true;
      },
      _deliver(t, payload) {
        if (handlers.message) handlers.message(t, payload);
      },
      close() {
        const set = subscribers.get(topic);
        if (set) set.delete(this);
      }
    };
  }

  let hostSnap = null;
  let guestSnap = null;
  const host = Online.createOnlineSession({
    role: 'host',
    roomCode: 'UNRK12',
    ranked: false,
    playerName: 'Clara',
    clientFactory: createMockClient,
    onUpdate: (s) => {
      hostSnap = s;
    }
  });
  host.start();
  assert.equal(hostSnap.ranked, false);

  const guest = Online.createOnlineSession({
    role: 'guest',
    roomCode: 'UNRK12',
    playerName: 'Ben',
    clientFactory: createMockClient,
    onUpdate: (s) => {
      guestSnap = s;
    }
  });
  guest.start();
  assert.equal(guestSnap.ranked, false);

  guest.leave();
  host.leave();

  // Default should be ranked: true
  let rHostSnap = null;
  let rGuestSnap = null;
  const rHost = Online.createOnlineSession({
    role: 'host',
    roomCode: 'RNKD34',
    clientFactory: createMockClient,
    onUpdate: (s) => {
      rHostSnap = s;
    }
  });
  rHost.start();
  const rGuest = Online.createOnlineSession({
    role: 'guest',
    roomCode: 'RNKD34',
    clientFactory: createMockClient,
    onUpdate: (s) => {
      rGuestSnap = s;
    }
  });
  rGuest.start();

  assert.equal(rHostSnap.ranked, true);
  assert.equal(rGuestSnap.ranked, true);

  rGuest.leave();
  rHost.leave();
});

test('createMatchmaker pairs two players with deterministic host/guest roles and matching roomCode', () => {
  const subscribers = new Map();
  function createMockClient() {
    const handlers = {};
    let topic = '';
    return {
      on(ev, fn) {
        handlers[ev] = fn;
      },
      subscribe(t) {
        topic = t;
      },
      connect() {
        if (!subscribers.has(topic)) subscribers.set(topic, new Set());
        subscribers.get(topic).add(this);
        if (handlers.connect) handlers.connect();
        if (handlers.subscribed) handlers.subscribed();
      },
      publish(t, payload) {
        const set = subscribers.get(t);
        if (!set) return false;
        for (const sub of Array.from(set)) {
          sub._deliver(t, payload);
        }
        return true;
      },
      _deliver(t, payload) {
        if (handlers.message) handlers.message(t, payload);
      },
      close() {
        const set = subscribers.get(topic);
        if (set) set.delete(this);
      }
    };
  }

  let matchA = null;
  let matchB = null;
  const mmA = Online.createMatchmaker({
    variant: 'connect4',
    ranked: true,
    playerId: 'mm_001',
    playerName: 'Anna',
    playerElo: 1250,
    closeDelayMs: 0,
    clientFactory: createMockClient,
    onMatch: (m) => {
      matchA = m;
    }
  });
  const mmB = Online.createMatchmaker({
    variant: 'connect4',
    ranked: true,
    playerId: 'mm_002',
    playerName: 'Ben',
    playerElo: 1300,
    closeDelayMs: 0,
    clientFactory: createMockClient,
    onMatch: (m) => {
      matchB = m;
    }
  });

  mmA.start();
  mmB.start();

  assert.ok(matchA, 'Player A should be matched');
  assert.ok(matchB, 'Player B should be matched');
  assert.equal(matchA.role, 'guest');
  assert.equal(matchB.role, 'host');
  assert.equal(matchA.roomCode, matchB.roomCode);
  assert.equal(matchA.variant, 'connect4');
  assert.equal(matchB.variant, 'connect4');
  assert.equal(matchA.ranked, true);
  assert.equal(matchB.ranked, true);
  assert.equal(matchA.opponentName, 'Ben');
  assert.equal(matchB.opponentName, 'Anna');
  assert.equal(matchA.opponentElo, 1300);
  assert.equal(matchB.opponentElo, 1250);

  mmA.cancel();
  mmB.cancel();
});

test('createMatchmaker isolates queues by variant and ranked flag', () => {
  const subscribers = new Map();
  function createMockClient() {
    const handlers = {};
    let topic = '';
    return {
      on(ev, fn) {
        handlers[ev] = fn;
      },
      subscribe(t) {
        topic = t;
      },
      connect() {
        if (!subscribers.has(topic)) subscribers.set(topic, new Set());
        subscribers.get(topic).add(this);
        if (handlers.connect) handlers.connect();
        if (handlers.subscribed) handlers.subscribed();
      },
      publish(t, payload) {
        const set = subscribers.get(t);
        if (!set) return false;
        for (const sub of Array.from(set)) {
          sub._deliver(t, payload);
        }
        return true;
      },
      _deliver(t, payload) {
        if (handlers.message) handlers.message(t, payload);
      },
      close() {
        const set = subscribers.get(topic);
        if (set) set.delete(this);
      }
    };
  }

  let matched = false;
  const mmRanked = Online.createMatchmaker({
    variant: 'classic',
    ranked: true,
    playerId: 'mm_010',
    closeDelayMs: 0,
    clientFactory: createMockClient,
    onMatch: () => {
      matched = true;
    }
  });
  const mmUnranked = Online.createMatchmaker({
    variant: 'classic',
    ranked: false,
    playerId: 'mm_020',
    closeDelayMs: 0,
    clientFactory: createMockClient,
    onMatch: () => {
      matched = true;
    }
  });
  const mmUltimate = Online.createMatchmaker({
    variant: 'ultimate',
    ranked: true,
    playerId: 'mm_030',
    closeDelayMs: 0,
    clientFactory: createMockClient,
    onMatch: () => {
      matched = true;
    }
  });

  mmRanked.start();
  mmUnranked.start();
  mmUltimate.start();

  assert.equal(matched, false);

  mmRanked.cancel();
  mmUnranked.cancel();
  mmUltimate.cancel();
});

test('createMatchmaker handles 3 players without double-matching and matches remaining pair with 4th', () => {
  const subscribers = new Map();
  function createMockClient() {
    const handlers = {};
    let topic = '';
    return {
      on(ev, fn) {
        handlers[ev] = fn;
      },
      subscribe(t) {
        topic = t;
      },
      connect() {
        if (!subscribers.has(topic)) subscribers.set(topic, new Set());
        subscribers.get(topic).add(this);
        if (handlers.connect) handlers.connect();
        if (handlers.subscribed) handlers.subscribed();
      },
      publish(t, payload) {
        const set = subscribers.get(t);
        if (!set) return false;
        for (const sub of Array.from(set)) {
          sub._deliver(t, payload);
        }
        return true;
      },
      _deliver(t, payload) {
        if (handlers.message) handlers.message(t, payload);
      },
      close() {
        const set = subscribers.get(topic);
        if (set) set.delete(this);
      }
    };
  }

  const matches = {};
  const make = (id, name) =>
    Online.createMatchmaker({
      variant: 'muehle',
      ranked: false,
      playerId: id,
      playerName: name,
      closeDelayMs: 0,
      clientFactory: createMockClient,
      onMatch: (m) => {
        matches[id] = m;
      }
    });

  const p1 = make('mm_1', 'Eins');
  const p2 = make('mm_2', 'Zwei');
  const p3 = make('mm_3', 'Drei');
  p1.start();
  p2.start();
  p3.start();

  // Exactly 2 players should have matched (p1 & p2); p3 waits cleanly
  assert.equal(Object.keys(matches).length, 2);
  assert.equal(matches.mm_1.roomCode, matches.mm_2.roomCode);
  assert.equal(p3.getSnapshot().phase, 'searching');

  // 4th player joins -> matches cleanly with p3
  const p4 = make('mm_4', 'Vier');
  p4.start();
  assert.equal(Object.keys(matches).length, 4);
  assert.equal(matches.mm_3.roomCode, matches.mm_4.roomCode);
  assert.notEqual(matches.mm_1.roomCode, matches.mm_3.roomCode);

  p1.cancel();
  p2.cancel();
  p3.cancel();
  p4.cancel();
});

