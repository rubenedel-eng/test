const test = require('node:test');
const assert = require('node:assert/strict');
const Elo = require('./elo.js');

test('Elo starts at 1200 with dynamic K-factor and rank tiers', () => {
  const p = Elo.createProfile();
  assert.equal(p.rating, 1200);
  assert.equal(p.peakRating, 1200);
  assert.equal(p.games, 0);
  assert.equal(Elo.getKFactor(1200, 0), 40);
  assert.equal(Elo.getKFactor(1200, 12), 24);
  assert.equal(Elo.getKFactor(2050, 50), 16);
  assert.equal(Elo.getRankLabel(1000), 'Anfänger');
  assert.equal(Elo.getRankLabel(1200), 'Amateur');
  assert.equal(Elo.getRankLabel(1450), 'Fortgeschritten');
  assert.equal(Elo.getRankLabel(1600), 'Experte');
  assert.equal(Elo.getRankLabel(1800), 'Meister');
  assert.equal(Elo.getRankLabel(2000), 'Großmeister');
});

test('Elo rewards equal-rating win/loss symmetrically and keeps draw at 0', () => {
  const win = Elo.calculateMatchUpdate(1200, 1200, 1, 0, 0);
  assert.equal(win.deltaA, 20);
  assert.equal(win.deltaB, -20);
  assert.equal(win.newRatingA, 1220);
  assert.equal(win.newRatingB, 1180);

  const draw = Elo.calculateMatchUpdate(1200, 1200, 0.5, 10, 10);
  assert.equal(draw.deltaA, 0);
  assert.equal(draw.deltaB, 0);
});

test('Elo awards more points for upsetting a stronger opponent and enforces floor', () => {
  const upset = Elo.calculateMatchUpdate(1100, 1500, 1, 15, 15);
  const expectedWin = Elo.calculateMatchUpdate(1500, 1100, 1, 15, 15);
  assert.ok(upset.deltaA > expectedWin.deltaA, 'Upset win must gain more points');

  const floorCheck = Elo.calculateMatchUpdate(105, 105, 0, 0, 0);
  assert.equal(floorCheck.newRatingA, 100);
  assert.equal(floorCheck.deltaA, -5);
});

test('applyResultToProfile updates counts, peak rating, lastDelta, and capped history', () => {
  let profile = Elo.createProfile();
  const r1 = Elo.applyResultToProfile(profile, 1300, 'win', {
    variant: 'muehle',
    opponentName: 'Alex',
    opponentGames: 5
  });
  profile = r1.profile;
  assert.equal(profile.games, 1);
  assert.equal(profile.wins, 1);
  assert.equal(profile.losses, 0);
  assert.equal(profile.draws, 0);
  assert.ok(r1.delta > 20);
  assert.equal(profile.peakRating, profile.rating);
  assert.equal(profile.history.length, 1);
  assert.equal(profile.history[0].opponentName, 'Alex');
  assert.equal(profile.history[0].variant, 'muehle');

  const r2 = Elo.applyResultToProfile(profile, 1200, 'loss', {
    variant: 'connect4',
    opponentName: 'Sam',
    opponentGames: 5
  });
  profile = r2.profile;
  assert.equal(profile.games, 2);
  assert.equal(profile.losses, 1);
  assert.ok(r2.delta < 0);
  assert.ok(profile.peakRating >= profile.rating);
  assert.equal(profile.history.length, 2);
  assert.equal(profile.history[0].opponentName, 'Sam');
  assert.equal(Elo.formatDelta(18), '+18');
  assert.equal(Elo.formatDelta(-14), '-14');
  assert.equal(Elo.formatDelta(0), '±0');
});
