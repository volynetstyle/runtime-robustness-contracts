'use strict';

const childProcess = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { performance } = require('node:perf_hooks');

const { verifyProject } = require('./verify.js');
const { withMutations } = require('./contracts.js');
const {
  createBaseline,
  createPrimordials,
  createExplicitContract,
} = require('../src/solutions/index.js');
const { workloadDefinitions } = require('../src/workloads.js');

const DEFAULT_ITERATIONS = 1000;
const DEFAULT_SAMPLES = 1000;
const DEFAULT_WARMUP = 100;

const runtimeFactories = [
  createBaseline,
  createPrimordials,
  createExplicitContract,
];

const pollutedMutations = [
  'Array.prototype.push',
  'Array.prototype.shift',
  'Array.prototype.join',
  'Array.prototype.reduce',
  'Promise.resolve',
];

const parseNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const readOptions = () => ({
  iterations: parseNumber(process.argv[2], DEFAULT_ITERATIONS),
  samples: parseNumber(process.argv[3], DEFAULT_SAMPLES),
  warmup: parseNumber(process.argv[4], DEFAULT_WARMUP),
});

const getCommitHash = () => {
  try {
    return childProcess
      .execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
        cwd: path.join(__dirname, '..'),
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      })
      .trim();
  } catch {
    return 'unknown';
  }
};

const envValue = (name) => process.env[name] || 'unknown';

const getBenchmarkMetadata = (options) => ({
  date: new Date().toISOString(),
  node: process.version,
  v8: process.versions.v8,
  uv: process.versions.uv,
  platform: process.platform,
  arch: process.arch,
  osRelease: os.release(),
  cpu: os.cpus()[0]?.model || 'unknown',
  cpuCount: os.cpus().length,
  totalMemory: os.totalmem(),
  freeMemory: os.freemem(),
  powerMode: 'unknown',
  commit: getCommitHash(),
  githubSha: envValue('GITHUB_SHA'),
  githubRunId: envValue('GITHUB_RUN_ID'),
  githubRunAttempt: envValue('GITHUB_RUN_ATTEMPT'),
  runnerName: envValue('RUNNER_NAME'),
  runnerOS: envValue('RUNNER_OS'),
  runnerArch: envValue('RUNNER_ARCH'),
  ci: Boolean(process.env.CI),
  samples: options.samples,
  warmup: options.warmup,
  iterations: options.iterations,
});

const percentile = (sorted, ratio) => {
  const index = Math.floor((sorted.length - 1) * ratio);
  return sorted[index];
};

const mean = (values) => {
  let total = 0;
  for (let index = 0; index < values.length; index++) {
    total += values[index];
  }
  return total / values.length;
};

const standardDeviation = (values, average) => {
  let squared = 0;
  for (let index = 0; index < values.length; index++) {
    const delta = values[index] - average;
    squared += delta * delta;
  }
  return Math.sqrt(squared / values.length);
};

const summarize = (times) => {
  const sorted = times.slice().sort((left, right) => left - right);
  const average = mean(sorted);

  return {
    minMs: sorted[0],
    medianMs: percentile(sorted, 0.5),
    meanMs: average,
    p75Ms: percentile(sorted, 0.75),
    p95Ms: percentile(sorted, 0.95),
    p99Ms: percentile(sorted, 0.99),
    maxMs: sorted[sorted.length - 1],
    stddevMs: standardDeviation(sorted, average),
  };
};

const runWorkload = async (runtime, workload, iterations) => (
  workload.run(runtime, iterations)
);

const assertExpected = (workload, iterations, actual) => {
  const expected = workload.expected(iterations);
  if (actual !== expected) {
    throw new Error(
      `${workload.id} returned ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`
    );
  }
};

const measure = async (runtime, workload, options) => {
  for (let index = 0; index < options.warmup; index++) {
    const actual = await runWorkload(runtime, workload, options.iterations);
    assertExpected(workload, options.iterations, actual);
  }

  const times = [];
  let lastResult;

  for (let index = 0; index < options.samples; index++) {
    const start = performance.now();
    lastResult = await runWorkload(runtime, workload, options.iterations);
    const end = performance.now();

    assertExpected(workload, options.iterations, lastResult);
    times[index] = end - start;
  }

  return {
    result: lastResult,
    sampleTimesMs: times,
    ...summarize(times),
  };
};

const measureSync = (runtime, workload, options) => {
  for (let index = 0; index < options.warmup; index++) {
    const actual = workload.run(runtime, options.iterations);
    assertExpected(workload, options.iterations, actual);
  }

  const times = [];
  let lastResult;

  for (let index = 0; index < options.samples; index++) {
    const start = performance.now();
    lastResult = workload.run(runtime, options.iterations);
    const end = performance.now();

    assertExpected(workload, options.iterations, lastResult);
    times[index] = end - start;
  }

  return {
    result: lastResult,
    sampleTimesMs: times,
    ...summarize(times),
  };
};

const createNormalMeasurements = async (options) => {
  const measurements = [];

  for (const workload of workloadDefinitions) {
    for (const createRuntime of runtimeFactories) {
      const runtime = createRuntime();
      const measured = await measure(runtime, workload, options);

      measurements[measurements.length] = {
        environment: 'normal',
        workload: workload.id,
        workloadLabel: workload.label,
        runtime: runtime.id,
        runtimeLabel: runtime.label,
        ...measured,
      };
    }
  }

  return measurements;
};

const createPollutedMeasurements = async (options) => {
  const measurements = [];
  const workload = workloadDefinitions.find((entry) => entry.id === 'mixed');

  for (const createRuntime of runtimeFactories) {
    const runtime = createRuntime();

    try {
      const measured = withMutations(pollutedMutations, () => (
        measureSync(runtime, workload, options)
      ));

      measurements[measurements.length] = {
        environment: 'polluted',
        workload: workload.id,
        workloadLabel: workload.label,
        runtime: runtime.id,
        runtimeLabel: runtime.label,
        status: 'passed',
        ...measured,
      };
    } catch (error) {
      measurements[measurements.length] = {
        environment: 'polluted',
        workload: workload.id,
        workloadLabel: workload.label,
        runtime: runtime.id,
        runtimeLabel: runtime.label,
        status: 'failed',
        error: error.message,
      };
    }
  }

  return measurements;
};

const addSlowdowns = (measurements) => {
  const baselines = new Map();

  for (const measurement of measurements) {
    if (measurement.status === 'failed') continue;
    if (measurement.runtime === '01-baseline') {
      baselines.set(`${measurement.environment}:${measurement.workload}`, measurement);
    }
  }

  for (const measurement of measurements) {
    if (measurement.status === 'failed') continue;
    const baseline = baselines.get(`${measurement.environment}:${measurement.workload}`);
    measurement.slowdown = baseline
      ? measurement.medianMs / baseline.medianMs
      : null;
  }

  return measurements;
};

const round = (value) => (
  typeof value === 'number' ? Number(value.toFixed(3)) : value
);

const formatNumber = (value) => (
  typeof value === 'number' ? round(value).toFixed(3) : 'n/a'
);

const createMeasurementTable = (measurements) => {
  const lines = [
    '| Environment | Workload | Runtime | Median ms | p75 ms | p95 ms | p99 ms | Mean ms | Stddev ms | Slowdown | Status |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |',
  ];

  for (const measurement of measurements) {
    const status = measurement.status || 'passed';
    lines[lines.length] = [
      '|',
      measurement.environment,
      '|',
      measurement.workload,
      '|',
      measurement.runtime,
      '|',
      formatNumber(measurement.medianMs),
      '|',
      formatNumber(measurement.p75Ms),
      '|',
      formatNumber(measurement.p95Ms),
      '|',
      formatNumber(measurement.p99Ms),
      '|',
      formatNumber(measurement.meanMs),
      '|',
      formatNumber(measurement.stddevMs),
      '|',
      measurement.slowdown ? `${measurement.slowdown.toFixed(3)}x` : 'n/a',
      '|',
      status,
      '|',
    ].join(' ');
  }

  return lines.join('\n');
};

const createCorrectnessMatrixTable = (matrix) => {
  const lines = [
    '| Test | baseline | primordials | explicit-contract |',
    '| --- | :---: | :---: | :---: |',
  ];

  for (const row of matrix) {
    lines[lines.length] = [
      '|',
      row.test,
      '|',
      row.baseline,
      '|',
      row.primordials,
      '|',
      row.explicitContract,
      '|',
    ].join(' ');
  }

  return lines.join('\n');
};

const createMarkdown = (report) => [
  '# Benchmark report',
  '',
  `Generated: ${report.metadata.date}`,
  `Node: ${report.metadata.node}`,
  `V8: ${report.metadata.v8}`,
  `libuv: ${report.metadata.uv}`,
  `Platform: ${report.metadata.platform}/${report.metadata.arch}`,
  `OS release: ${report.metadata.osRelease}`,
  `CPU: ${report.metadata.cpu}`,
  `CPU count: ${report.metadata.cpuCount}`,
  `Total memory: ${report.metadata.totalMemory}`,
  `Power mode: ${report.metadata.powerMode}`,
  `Commit: ${report.metadata.commit}`,
  `GitHub SHA: ${report.metadata.githubSha}`,
  `GitHub run: ${report.metadata.githubRunId}`,
  `Runner: ${report.metadata.runnerName}/${report.metadata.runnerOS}/${report.metadata.runnerArch}`,
  `CI: ${report.metadata.ci}`,
  '',
  '## Claims',
  '',
  'Security claim: none.',
  'Robustness claim: selected internals keep working after post-bootstrap prototype pollution.',
  '',
  'This is not a security sandbox. This is a scoped robustness model for Node internals.',
  '',
  '## Verification',
  '',
  `Status: ${report.verification.ok ? 'passed' : 'failed'}`,
  '',
  ...report.verification.contracts.map((contract) => `- ${contract}`),
  '',
  '## Correctness matrix',
  '',
  createCorrectnessMatrixTable(report.verification.matrix),
  '',
  '## Measurements',
  '',
  createMeasurementTable(report.measurements),
  '',
].join('\n');

const writeReport = (report) => {
  const reportsDir = path.join(__dirname, '..', 'reports');
  fs.mkdirSync(reportsDir, { recursive: true });
  fs.writeFileSync(
    path.join(reportsDir, 'latest.json'),
    JSON.stringify(report, null, 2)
  );
  fs.writeFileSync(path.join(reportsDir, 'latest.md'), createMarkdown(report));
};

const printSummary = (measurements) => {
  const table = {};

  for (const measurement of measurements) {
    table[`${measurement.environment}:${measurement.workload}:${measurement.runtime}`] = {
      medianMs: round(measurement.medianMs),
      p95Ms: round(measurement.p95Ms),
      p99Ms: round(measurement.p99Ms),
      slowdown: measurement.slowdown ? `${measurement.slowdown.toFixed(3)}x` : 'n/a',
      status: measurement.status || 'passed',
    };
  }

  console.table(table);
};

const main = async () => {
  const options = readOptions();
  const verification = await verifyProject();

  if (!verification.ok) {
    console.error(JSON.stringify(verification, null, 2));
    process.exitCode = 1;
    return;
  }

  const normalMeasurements = await createNormalMeasurements(options);
  const pollutedMeasurements = await createPollutedMeasurements(options);
  const measurements = addSlowdowns([
    ...normalMeasurements,
    ...pollutedMeasurements,
  ]);

  const report = {
    metadata: getBenchmarkMetadata(options),
    config: options,
    verification,
    measurements,
  };

  writeReport(report);
  printSummary(measurements);
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
