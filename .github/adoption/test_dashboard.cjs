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

  const summary = clonerSummary;
  assert.equal(summary('2026-11-04','2026-11-04').value, 0);
  assert.equal(summary('2026-11-03','2026-11-03').value, null);
  assert.equal(summary('2026-11-01','2026-11-02').value, null);
  data.traffic.clones = Object.fromEntries([1,2,3,4,5,6,7,8].map(i => ['2026-11-0'+i,[150,100]]));
  data.clone_window_history = {'2026-11-01/2026-11-04':200};
  const reported = summary('2026-11-01','2026-11-04');
  assert.equal(reported.value, 200);
  assert.equal(reported.kind, 'reported');
  // Four equal days doubling the daily count implies square-root growth.
  const longer = summary('2026-11-01','2026-11-08');
  assert.equal(longer.kind, 'estimated');
  assert.equal(longer.value, 280);
  assert.equal(summary('2026-11-01','2026-11-02').value, 140);
  assert.equal(summary(min,max).observed, 8);
  assert.equal(summary(min,max).value, longer.value);
  data.traffic_windows = {clones:{from:'2026-11-05',to:'2026-11-08',uniques:300}};
  assert.equal(summary('2026-11-05','2026-11-08').value, 300);
  assert.ok(summary('2026-11-01','2026-11-08').value > longer.value);
  assert.equal(summary('2026-11-01','2026-11-04').value, 200);
  delete data.traffic.clones['2026-11-03'];
  assert.equal(summary('2026-11-01','2026-11-08').observed, 7);
  assert.equal(summary('2026-11-01','2026-11-04').value, 200);
  data.traffic_windows = {};
  assert.equal(summary('2026-11-01','2026-11-08').value, null);
`, context);
console.log('Daily unique cloners passed');
