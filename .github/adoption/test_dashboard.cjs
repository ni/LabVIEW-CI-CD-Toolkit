'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, 'site/dashboard.js'), 'utf8');
const context = vm.createContext({assert});
vm.runInContext(source.slice(0, source.indexOf('init().catch')), context);
vm.runInContext(`
  data = {
    traffic: {clones: {
      '2026-11-01': [1475, 88],
      '2026-11-02': [2041, 158],
      '2026-11-04': [0, 0],
      '2026-12-31': [15, 9]
    }},
    clients: {}
  };
  min = '2026-06-15';
  max = '2026-12-31';
  metric = defaultMetric();
  assert.equal(metric, 'unique_cloners');
  preset(defaultRange());
  const tracked = series();
  assert.equal(tracked.mode, 'day');
  assert.equal(tracked.bins.length, 61);
  assert.equal(tracked.bins[0].value, 88);
  assert.equal(tracked.bins.at(-1).value, 9);

  from = '2026-11-02';
  through = '2026-11-04';
  bucketSetting = 'month';
  assert.deepEqual(series().bins.map(b => [b.start, b.value]), [
    ['2026-11-02', 158], ['2026-11-03', null], ['2026-11-04', 0]
  ]);
  for (const range of ['14', '30', '90']) {
    preset(range);
    assert.equal(series().bins.length, Number(range));
    assert.equal(series().bins.at(-1).value, 9);
  }
  metric = 'clones';
  assert.equal(series().mode, 'month');
`, context);
console.log('Daily unique cloners passed');
