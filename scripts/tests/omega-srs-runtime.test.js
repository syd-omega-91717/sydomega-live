#!/usr/bin/env node
'use strict';

// Executes the actual shared scheduler in an isolated Node VM; no dependencies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');
const source = fs.readFileSync(path.join(root, 'omega-srs.js'), 'utf8');
const window = {};
vm.runInNewContext(source, { window, Date, Math, isFinite }, { filename: 'omega-srs.js' });
const srs = window.OmegaSRS;
assert.ok(srs, 'omega-srs.js must expose window.OmegaSRS');

assert.deepEqual(
  JSON.parse(JSON.stringify(srs.BUTTONS.map(({ label, q }) => [label, q]))),
  [['AGAIN', 1], ['HARD', 3], ['GOOD', 4], ['EASY', 5]],
  'the four visible grades must map to SM-2 quality 1/3/4/5'
);

assert.equal(srs.nextInterval({ reps: 0, interval: 0, ef: 2.5 }, 4, 'card'), 1);
assert.equal(srs.nextInterval({ reps: 1, interval: 1, ef: 2.5 }, 4, 'card'), 6);
const untouched = { reps: 2, interval: 6, ef: 2.5 };
assert.equal(srs.nextInterval(untouched, 3, 'card'), 15);
assert.deepEqual(untouched, { reps: 2, interval: 6, ef: 2.5 }, 'nextInterval must not mutate the item');

const hard = { reps: 2, interval: 6, ef: 2.5, due: null };
srs.review(hard, 3, 'card');
assert.equal(hard.interval, 15, 'HARD is a pass and uses the pre-update ease factor');
assert.equal(hard.reps, 3);
assert.ok(Math.abs(hard.ef - 2.36) < 1e-9, 'ease factor adjusts after interval calculation');
assert.match(hard.due, /^\d{4}-\d{2}-\d{2}$/);
assert.match(hard.lastReviewed, /^\d{4}-\d{2}-\d{2}$/);

const again = { reps: 2, interval: 6, ef: 2.36, due: null };
srs.review(again, 1, 'card');
assert.equal(again.interval, 1);
assert.equal(again.reps, 0);
assert.equal(again.ef, 2.36, 'AGAIN must leave the ease factor unchanged');

assert.equal(srs.isDue({ due: null }, 'card', '2026-12-02'), false, 'new cards are not due');
assert.equal(srs.isDue({ due: '2026-12-01' }, 'card', '2026-12-02'), true);
assert.equal(srs.isDue({ due: '2026-12-02' }, 'card', '2026-12-02'), true);
assert.equal(srs.isDue({ due: '2026-12-03' }, 'card', '2026-12-02'), false);

console.log('OMEGA_SRS_RUNTIME=PASS');
