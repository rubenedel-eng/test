const test = require('node:test');
const assert = require('node:assert/strict');
const QR = require('./qr.js');

test('generates valid QR matrix with finder patterns and SVG output for invite URL', () => {
  const url = 'https://rubenedel-eng.github.io/test/?room=K7M9P2';
  const qr = QR.generate(url);

  assert.ok(qr.version >= 3 && qr.version <= 5);
  assert.equal(qr.size, qr.version * 4 + 17);
  assert.equal(qr.modules.length, qr.size);
  assert.equal(qr.modules[0].length, qr.size);

  // Verify top-left 7x7 finder pattern outer ring and 3x3 center
  for (let i = 0; i < 7; i++) {
    assert.equal(qr.modules[0][i], true);
    assert.equal(qr.modules[6][i], true);
    assert.equal(qr.modules[i][0], true);
    assert.equal(qr.modules[i][6], true);
  }
  assert.equal(qr.modules[3][3], true);

  const svg = qr.toSvg();
  assert.ok(svg.startsWith('<svg '));
  assert.ok(svg.includes('<path d="M'));
});
