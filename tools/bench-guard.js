'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const reportPath = path.join(__dirname, '..', 'reports', 'latest.json');
const MAX_EXPLICIT_QUEUE_SLOWDOWN = 0.8;
const MAX_EXPLICIT_MIXED_SLOWDOWN = 0.8;
const MIN_STRICT_ITERATIONS = 1000;
const MIN_STRICT_SAMPLES = 300;

const keyFor = (measurement) => (
  `${measurement.environment}:${measurement.workload}:${measurement.runtime}`
);

const readReport = () => {
  if (!fs.existsSync(reportPath)) {
    throw new Error('Missing reports/latest.json. Run npm run bench:smoke, bench:ci, or bench:perf first.');
  }

  return JSON.parse(fs.readFileSync(reportPath, 'utf8'));
};

const createIndex = (measurements) => {
  const index = new Map();

  for (const measurement of measurements) {
    index.set(keyFor(measurement), measurement);
  }

  return index;
};

const getMeasurement = (index, key) => {
  const measurement = index.get(key);
  assert.ok(measurement, `Missing benchmark result for ${key}`);
  return measurement;
};

const assertSlowdownBelow = (index, key, maximum) => {
  const measurement = getMeasurement(index, key);
  assert.equal(measurement.status || 'passed', 'passed', `${key} did not pass`);
  assert.equal(typeof measurement.slowdown, 'number', `${key} has no slowdown value`);
  assert.ok(
    measurement.slowdown < maximum,
    `${key} slowdown ${measurement.slowdown.toFixed(3)}x exceeded ${maximum.toFixed(3)}x`
  );
};

const main = () => {
  const report = readReport();
  const index = createIndex(report.measurements || []);

  const config = report.config || {};
  const strictPerformanceGuard = process.env.BENCH_GUARD_STRICT === '1'
    || (config.iterations >= MIN_STRICT_ITERATIONS && config.samples >= MIN_STRICT_SAMPLES);
  const checked = [];

  if (strictPerformanceGuard) {
    assertSlowdownBelow(
      index,
      'normal:queue:03-explicit-contract',
      MAX_EXPLICIT_QUEUE_SLOWDOWN
    );
    assertSlowdownBelow(
      index,
      'normal:mixed:03-explicit-contract',
      MAX_EXPLICIT_MIXED_SLOWDOWN
    );
    checked[checked.length] = 'normal:queue:03-explicit-contract';
    checked[checked.length] = 'normal:mixed:03-explicit-contract';
  }

  assert.equal(
    getMeasurement(index, 'polluted:mixed:01-baseline').status,
    'failed',
    'polluted baseline must fail'
  );
  assert.equal(
    getMeasurement(index, 'polluted:mixed:02-primordials').status,
    'passed',
    'polluted primordials must pass'
  );
  assert.equal(
    getMeasurement(index, 'polluted:mixed:03-explicit-contract').status,
    'passed',
    'polluted explicit-contract must pass'
  );

  console.log(JSON.stringify({
    ok: true,
    strictPerformanceGuard,
    checked: [
      ...checked,
      'polluted:mixed:01-baseline',
      'polluted:mixed:02-primordials',
      'polluted:mixed:03-explicit-contract',
    ],
    thresholds: {
      explicitQueueSlowdown: MAX_EXPLICIT_QUEUE_SLOWDOWN,
      explicitMixedSlowdown: MAX_EXPLICIT_MIXED_SLOWDOWN,
    },
  }, null, 2));
};

main();
