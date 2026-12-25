const { test } = require('node:test'), assert = require('node:assert'), Secours = require('../src/secours.js');
test('les copies de secours : trois récentes, une d’hier, deux d’une autre partie', () => {
  const H = 36e5, t = 1e12, c = (h, gid = 'a') => ({ id: t - h * H, gid });
  const l = [c(0), c(1), c(2), c(3), c(26), c(50), c(5, 'b'), c(6, 'b'), c(7, 'b')];
  assert.deepEqual(Secours.aJeter(l, 'a', t).map(i => (t - i) / H).sort((x, y) => x - y), [3, 7, 50]);
  assert.deepEqual(Secours.aJeter([], 'a', t), []);
});
