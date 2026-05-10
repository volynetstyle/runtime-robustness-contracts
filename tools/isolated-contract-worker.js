'use strict';

const assert = require('node:assert/strict');

const {
  createBaseline,
  createPrimordials,
  createExplicitContract,
} = require('../src/solutions/index.js');
const { mixedWorkload } = require('../src/workloads.js');
const { withMutations } = require('./contracts.js');

const scenario = process.argv[2];

const runScenario = async () => {
  if (scenario === 'baseline-reduce-fails') {
    withMutations(['Array.prototype.reduce'], () => {
      assert.throws(() => {
        createBaseline().sumNumbers([1, 2, 3]);
      }, /polluted Array\.prototype\.reduce/);
    });
    return;
  }

  if (scenario === 'baseline-queue-fails') {
    withMutations(['Array.prototype.push'], () => {
      const queue = createBaseline().internalQueue();
      assert.throws(() => {
        queue.push('task');
      }, /polluted Array\.prototype\.push/);
    });
    return;
  }

  if (scenario === 'robust-mixed-after-pollution') {
    const primordials = createPrimordials();
    const explicit = createExplicitContract();

    withMutations([
      'Array.prototype.push',
      'Array.prototype.shift',
      'Array.prototype.join',
    ], () => {
      assert.equal(mixedWorkload(primordials, 1000), 'processed\n1000\nsum\n499500');
      assert.equal(mixedWorkload(explicit, 1000), 'processed\n1000\nsum\n499500');
    });
    return;
  }

  if (scenario === 'robust-promise-after-pollution') {
    const primordials = createPrimordials();
    const explicit = createExplicitContract();

    const primordialPromise = withMutations(['Promise.resolve'], () => (
      primordials.resolveValue('ok')
    ));
    const explicitPromise = withMutations(['Promise.resolve'], () => (
      explicit.resolveValue('ok')
    ));

    assert.equal(await primordialPromise, 'ok');
    assert.equal(await explicitPromise, 'ok');
    return;
  }

  if (scenario === 'pre-bootstrap-limitation') {
    let primordials;
    let explicit;

    withMutations(['Array.prototype.join'], () => {
      primordials = createPrimordials();
      explicit = createExplicitContract();
    });

    assert.throws(() => {
      primordials.formatDiagnostic(['a', 'b']);
    }, /polluted Array\.prototype\.join/);
    assert.throws(() => {
      explicit.formatDiagnostic(['a', 'b']);
    }, /polluted Array\.prototype\.join/);
    return;
  }

  throw new Error(`Unknown isolated contract scenario: ${scenario}`);
};

runScenario().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
