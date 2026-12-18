(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.KurzduellElo = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const DEFAULT_RATING = 1200;
  const MIN_RATING = 100;
  const MAX_HISTORY = 20;

  const TIERS = [
    { min: 1900, label: 'Großmeister' },
    { min: 1700, label: 'Meister' },
    { min: 1500, label: 'Experte' },
    { min: 1300, label: 'Fortgeschritten' },
    { min: 1100, label: 'Amateur' },
    { min: 0, label: 'Anfänger' }
  ];

  function normalizeRating(val) {
    const num = Number(val);
    if (!Number.isFinite(num)) return DEFAULT_RATING;
    return Math.max(MIN_RATING, Math.round(num));
  }

  function getKFactor(rating, gamesPlayed = 0) {
    const r = normalizeRating(rating);
    const games = Math.max(0, Math.floor(Number(gamesPlayed) || 0));
    if (games < 10) return 40;
    if (r >= 2000) return 16;
    return 24;
  }

  function getExpectedScore(ratingA, ratingB) {
    const a = normalizeRating(ratingA);
    const b = normalizeRating(ratingB);
    return 1 / (1 + Math.pow(10, (b - a) / 400));
  }

  function getRankLabel(rating) {
    const r = normalizeRating(rating);
    for (const tier of TIERS) {
      if (r >= tier.min) return tier.label;
    }
    return 'Anfänger';
  }

  function createProfile(overrides = {}) {
    const rating = normalizeRating(overrides.rating);
    const peakRating = Math.max(rating, normalizeRating(overrides.peakRating ?? rating));
    const wins = Math.max(0, Math.floor(Number(overrides.wins) || 0));
    const losses = Math.max(0, Math.floor(Number(overrides.losses) || 0));
    const draws = Math.max(0, Math.floor(Number(overrides.draws) || 0));
    const games = Math.max(wins + losses + draws, Math.floor(Number(overrides.games) || 0));
    const history = Array.isArray(overrides.history) ? overrides.history.slice(0, MAX_HISTORY) : [];
    const lastDelta =
      typeof overrides.lastDelta === 'number' && Number.isFinite(overrides.lastDelta)
        ? Math.round(overrides.lastDelta)
        : null;

    return {
      rating,
      peakRating,
      games,
      wins,
      losses,
      draws,
      lastDelta,
      history
    };
  }

  /**
   * Computes standard chess Elo changes for a finished online game.
   * actualScore: 1 = win, 0.5 = draw, 0 = loss (from player A's perspective).
   */
  function calculateMatchUpdate(ratingA, ratingB, actualScore, gamesA = 0, gamesB = 0) {
    const rA = normalizeRating(ratingA);
    const rB = normalizeRating(ratingB);
    const scoreA = actualScore === 1 ? 1 : actualScore === 0.5 ? 0.5 : 0;
    const scoreB = 1 - scoreA;

    const kA = getKFactor(rA, gamesA);
    const kB = getKFactor(rB, gamesB);

    const expectedA = getExpectedScore(rA, rB);
    const expectedB = 1 - expectedA;

    const rawDeltaA = Math.round(kA * (scoreA - expectedA));
    const rawDeltaB = Math.round(kB * (scoreB - expectedB));

    const newRatingA = Math.max(MIN_RATING, rA + rawDeltaA);
    const newRatingB = Math.max(MIN_RATING, rB + rawDeltaB);

    return {
      oldRatingA: rA,
      oldRatingB: rB,
      newRatingA,
      newRatingB,
      deltaA: newRatingA - rA,
      deltaB: newRatingB - rB,
      expectedA,
      expectedB,
      kA,
      kB
    };
  }

  function applyResultToProfile(profile, opponentRating, outcome, meta = {}) {
    const base = createProfile(profile);
    const actualScore = outcome === 'win' ? 1 : outcome === 'draw' ? 0.5 : 0;
    const calc = calculateMatchUpdate(
      base.rating,
      opponentRating,
      actualScore,
      base.games,
      meta.opponentGames ?? 10
    );

    const entry = {
      at: meta.at || Date.now(),
      variant: meta.variant || 'classic',
      opponentName: String(meta.opponentName || 'Gegner').trim() || 'Gegner',
      opponentRating: normalizeRating(opponentRating),
      outcome,
      before: base.rating,
      after: calc.newRatingA,
      delta: calc.deltaA,
      reason: meta.reason || null
    };

    const nextProfile = {
      rating: calc.newRatingA,
      peakRating: Math.max(base.peakRating, calc.newRatingA),
      games: base.games + 1,
      wins: base.wins + (outcome === 'win' ? 1 : 0),
      losses: base.losses + (outcome === 'loss' ? 1 : 0),
      draws: base.draws + (outcome === 'draw' ? 1 : 0),
      lastDelta: calc.deltaA,
      history: [entry, ...base.history].slice(0, MAX_HISTORY)
    };

    return {
      profile: nextProfile,
      delta: calc.deltaA,
      before: base.rating,
      after: calc.newRatingA,
      entry
    };
  }

  function formatDelta(delta) {
    const d = Math.round(Number(delta) || 0);
    if (d > 0) return `+${d}`;
    if (d < 0) return `${d}`;
    return '±0';
  }

  return {
    DEFAULT_RATING,
    MIN_RATING,
    MAX_HISTORY,
    normalizeRating,
    getKFactor,
    getExpectedScore,
    getRankLabel,
    createProfile,
    calculateMatchUpdate,
    applyResultToProfile,
    formatDelta
  };
});
