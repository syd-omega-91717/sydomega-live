// A ring may only be drawn for a figure that is itself a proportion (omega-kpi-rings.js).
const assert = require('node:assert');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const window = {};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname, '../../omega-kpi-rings.js'), 'utf8'), { window });
const { ratio } = window.OmegaKpiRings;

test('proportions become 0..100', () => {
  assert.equal(ratio('40%'), 40);
  assert.equal(ratio(' 0% '), 0);
  assert.equal(ratio('3/5'), 60);
});

test('everything else is left alone', () => {
  for (const t of ['6', '0d', '$51', '120%', '5/3', '0/0', '--', '', '91717/1', '-4%', '1,2/3']) assert.equal(ratio(t), null, t);
});
