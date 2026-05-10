'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const { forbiddenDynamicCalls, mutationSuites } = require('../src/contracts/policy.js');
const { checkSource } = require('./static-check.js');
const {
  createWorklist,
  putWork,
  takeWork,
} = require('../src/structures/ring-worklist.js');
const {
  createBaseline,
  createPrimordials,
  createExplicitContract,
} = require('../src/solutions/index.js');
const {
  mixedWorkload,
  queueWorkload,
} = require('../src/workloads.js');

const poisoned = (name) => function poisonedOperation() {
  throw new Error(`polluted ${name}`);
};

const replaceProperty = (mutation) => {
  const parts = mutation.split('.');
  let target = globalThis;

  for (let index = 0; index < parts.length - 1; index++) {
    target = target[parts[index]];
  }

  const key = parts[parts.length - 1];
  const descriptor = Object.getOwnPropertyDescriptor(target, key);

  Object.defineProperty(target, key, {
    value: poisoned(mutation),
    configurable: true,
    writable: true,
  });

  return () => {
    if (descriptor) {
      Object.defineProperty(target, key, descriptor);
      return;
    }

    delete target[key];
  };
};

const withMutations = (mutations, fn) => {
  const restore = [];

  for (let index = 0; index < mutations.length; index++) {
    restore[index] = replaceProperty(mutations[index]);
  }

  try {
    return fn();
  } finally {
    for (let index = restore.length - 1; index >= 0; index--) {
      restore[index]();
    }
  }
};

const assertQueue = (runtime) => {
  const queue = runtime.internalQueue();

  queue.push('a');
  queue.push('b');
  queue.push('c');

  assert.equal(queue.shift(), 'a');
  assert.equal(queue.shift(), 'b');
  assert.equal(queue.shift(), 'c');
  assert.equal(queue.isEmpty(), true);
};

const assertRuntimeCorrectness = (runtime) => {
  assert.equal(runtime.sumNumbers([1, 2, 3, 4]), 10);
  assert.equal(runtime.formatDiagnostic(['sum', '10', 'done']), 'sum\n10\ndone');
  assert.equal(mixedWorkload(runtime, 1000), 'processed\n1000\nsum\n499500');
  assert.equal(queueWorkload(runtime, 16), 120);
  assertQueue(runtime);
};

const assertResolveValue = async (runtime) => {
  assert.equal(await runtime.resolveValue('resolved'), 'resolved');
};

const assertNoGlobalMutation = () => {
  assert.equal(globalThis.Array, Array);
  assert.equal(globalThis.Promise, Promise);
};

const literalPrototypesShifted = () => {
  const literal = [];
  return Object.getPrototypeOf(literal) !== Array.prototype;
};

const runStaticPolicyFixtureTests = () => {
  const badSource = [
    '// @robustness-zone diagnostics',
    'function bad(parts) {',
    "  return parts.join('\\n');",
    '}',
  ].join('\n');

  const goodSource = [
    '// @robustness-zone diagnostics',
    'function good(parts, ArrayJoin) {',
    "  return ArrayJoin(parts, '\\n');",
    '}',
  ].join('\n');

  const ignoredSource = [
    '// @robustness-zone diagnostics',
    'function allowed(customLogger) {',
    '  // robustness-ignore-next-line: receiver is not a built-in container',
    "  return customLogger.get('x');",
    '}',
  ].join('\n');

  const badFindings = checkSource(badSource, {
    rule: 'fixture',
    zone: 'diagnostics',
    file: 'bad-fixture.js',
    forbiddenDynamicCalls,
  });
  const goodFindings = checkSource(goodSource, {
    rule: 'fixture',
    zone: 'diagnostics',
    file: 'good-fixture.js',
    forbiddenDynamicCalls,
  });
  const ignoredFindings = checkSource(ignoredSource, {
    rule: 'fixture',
    zone: 'diagnostics',
    file: 'ignored-fixture.js',
    forbiddenDynamicCalls,
  });

  assert.equal(badFindings.length, 1);
  assert.equal(badFindings[0].method, 'join');
  assert.equal(goodFindings.length, 0);
  assert.equal(ignoredFindings.length, 0);
};

const runNormalCorrectness = async () => {
  const factories = [createBaseline, createPrimordials, createExplicitContract];

  for (const createRuntime of factories) {
    const runtime = createRuntime();
    assertRuntimeCorrectness(runtime);
    await assertResolveValue(runtime);
    assertNoGlobalMutation();
  }
};

const runBaselineNegativeTests = () => {
  withMutations(['Array.prototype.reduce'], () => {
    const runtime = createBaseline();
    assert.throws(() => runtime.sumNumbers([1, 2, 3]), /polluted Array\.prototype\.reduce/);
  });

  withMutations(['Array.prototype.push'], () => {
    const runtime = createBaseline();
    const queue = runtime.internalQueue();
    assert.throws(() => queue.push('task'), /polluted Array\.prototype\.push/);
  });

  withMutations(['Array.prototype.join'], () => {
    const runtime = createBaseline();
    assert.throws(() => runtime.formatDiagnostic(['a', 'b']), /polluted Array\.prototype\.join/);
  });

  withMutations(['Promise.resolve'], () => {
    const runtime = createBaseline();
    assert.throws(() => runtime.resolveValue('x'), /polluted Promise\.resolve/);
  });
};

const runRobustnessTests = async () => {
  const robustFactories = [createPrimordials, createExplicitContract];
  const syncMutations = mutationSuites[0].mutations.filter((mutation) => (
    mutation !== 'Promise.resolve'
  ));

  for (const createRuntime of robustFactories) {
    const runtime = createRuntime();

    withMutations(syncMutations, () => {
      assertRuntimeCorrectness(runtime);
    });

    const resolveRuntime = createRuntime();
    const promise = withMutations(['Promise.resolve'], () => (
      resolveRuntime.resolveValue('resolved')
    ));
    assert.equal(await promise, 'resolved');
  }
};

const runTrustedBootstrapBoundaryTests = () => {
  let baseline;
  let primordials;
  let explicit;

  withMutations(['Array.prototype.join'], () => {
    baseline = createBaseline();
    primordials = createPrimordials();
    explicit = createExplicitContract();
  });

  assert.equal(baseline.formatDiagnostic(['a', 'b']), 'a\nb');
  assert.throws(() => {
    primordials.formatDiagnostic(['a', 'b']);
  }, /polluted Array\.prototype\.join/);
  assert.throws(() => {
    explicit.formatDiagnostic(['a', 'b']);
  }, /polluted Array\.prototype\.join/);
};

const runExposedInternalObjectNonGoalTest = () => {
  const worklist = createWorklist(4);
  putWork(worklist, 'internal');

  worklist.cells[0] = 'mutated-by-exposed-userland';

  assert.equal(takeWork(worklist), 'mutated-by-exposed-userland');
};

const runIsolatedPollutionTests = () => {
  const worker = path.join(__dirname, 'isolated-contract-worker.js');
  const scenarios = [
    'baseline-reduce-fails',
    'baseline-queue-fails',
    'robust-mixed-after-pollution',
    'robust-promise-after-pollution',
    'pre-bootstrap-limitation',
  ];

  for (const scenario of scenarios) {
    const result = spawnSync(process.execPath, [worker, scenario], {
      encoding: 'utf8',
      windowsHide: true,
    });

    assert.equal(
      result.status,
      0,
      `isolated contract worker failed for ${scenario}\n${result.stderr}${result.stdout}`
    );
  }
};

const createCorrectnessMatrix = async () => {
  const baseline = createBaseline();
  const primordials = createPrimordials();
  const explicit = createExplicitContract();

  const passes = (fn) => {
    try {
      fn();
      return 'pass';
    } catch {
      return 'fail';
    }
  };

  const rows = [];

  rows[rows.length] = {
    test: 'normal correctness',
    baseline: passes(() => assertRuntimeCorrectness(baseline)),
    primordials: passes(() => assertRuntimeCorrectness(primordials)),
    explicitContract: passes(() => assertRuntimeCorrectness(explicit)),
  };

  rows[rows.length] = {
    test: 'after Array.prototype.push pollution',
    baseline: passes(() => withMutations(['Array.prototype.push'], () => {
      const runtime = createBaseline();
      const queue = runtime.internalQueue();
      queue.push('x');
    })),
    primordials: passes(() => {
      const runtime = createPrimordials();
      withMutations(['Array.prototype.push'], () => {
        assertQueue(runtime);
      });
    }),
    explicitContract: passes(() => {
      const runtime = createExplicitContract();
      withMutations(['Array.prototype.push'], () => {
        assertQueue(runtime);
      });
    }),
  };

  rows[rows.length] = {
    test: 'after Array.prototype.join pollution',
    baseline: passes(() => withMutations(['Array.prototype.join'], () => {
      createBaseline().formatDiagnostic(['a', 'b']);
    })),
    primordials: passes(() => {
      const runtime = createPrimordials();
      withMutations(['Array.prototype.join'], () => {
        assert.equal(runtime.formatDiagnostic(['a', 'b']), 'a\nb');
      });
    }),
    explicitContract: passes(() => {
      const runtime = createExplicitContract();
      withMutations(['Array.prototype.join'], () => {
        assert.equal(runtime.formatDiagnostic(['a', 'b']), 'a\nb');
      });
    }),
  };

  rows[rows.length] = {
    test: 'internal queue FIFO after pollution',
    baseline: passes(() => withMutations(['Array.prototype.push', 'Array.prototype.shift'], () => {
      assertQueue(createBaseline());
    })),
    primordials: passes(() => {
      const runtime = createPrimordials();
      withMutations(['Array.prototype.push', 'Array.prototype.shift'], () => {
        assertQueue(runtime);
      });
    }),
    explicitContract: passes(() => {
      const runtime = createExplicitContract();
      withMutations(['Array.prototype.push', 'Array.prototype.shift'], () => {
        assertQueue(runtime);
      });
    }),
  };

  rows[rows.length] = {
    test: 'after Promise.resolve pollution',
    baseline: passes(() => withMutations(['Promise.resolve'], () => {
      createBaseline().resolveValue('x');
    })),
    primordials: passes(() => {
      const runtime = createPrimordials();
      const promise = withMutations(['Promise.resolve'], () => (
        runtime.resolveValue('x')
      ));
      assert.equal(typeof promise.then, 'function');
    }),
    explicitContract: passes(() => {
      const runtime = createExplicitContract();
      const promise = withMutations(['Promise.resolve'], () => (
        runtime.resolveValue('x')
      ));
      assert.equal(typeof promise.then, 'function');
    }),
  };

  rows[rows.length] = {
    test: 'mixed workload after pollution',
    baseline: passes(() => withMutations(['Array.prototype.push', 'Array.prototype.shift', 'Array.prototype.join'], () => {
      mixedWorkload(createBaseline(), 1000);
    })),
    primordials: passes(() => {
      const runtime = createPrimordials();
      withMutations(['Array.prototype.push', 'Array.prototype.shift', 'Array.prototype.join'], () => {
        assert.equal(mixedWorkload(runtime, 1000), 'processed\n1000\nsum\n499500');
      });
    }),
    explicitContract: passes(() => {
      const runtime = createExplicitContract();
      withMutations(['Array.prototype.push', 'Array.prototype.shift', 'Array.prototype.join'], () => {
        assert.equal(mixedWorkload(runtime, 1000), 'processed\n1000\nsum\n499500');
      });
    }),
  };

  rows[rows.length] = {
    test: 'instanceof returned values',
    baseline: passes(() => assert.equal([1] instanceof Array, true)),
    primordials: passes(() => assert.equal([1] instanceof Array, true)),
    explicitContract: passes(() => assert.equal([1] instanceof Array, true)),
  };

  rows[rows.length] = {
    test: 'no globalThis mutation',
    baseline: passes(assertNoGlobalMutation),
    primordials: passes(assertNoGlobalMutation),
    explicitContract: passes(assertNoGlobalMutation),
  };

  rows[rows.length] = {
    test: 'literal prototypes shifted',
    baseline: literalPrototypesShifted() ? 'pass' : 'fail',
    primordials: literalPrototypesShifted() ? 'pass' : 'fail',
    explicitContract: literalPrototypesShifted() ? 'pass' : 'fail',
  };

  rows[rows.length] = {
    test: 'pre-bootstrap pollution protected',
    baseline: 'outside-model',
    primordials: 'outside-model',
    explicitContract: 'outside-model',
  };

  rows[rows.length] = {
    test: 'exposed internal object protected',
    baseline: 'outside-model',
    primordials: 'outside-model',
    explicitContract: 'outside-model',
  };

  return rows;
};

const runContracts = async () => {
  const passed = [];

  await runNormalCorrectness();
  passed[passed.length] = 'normal correctness matches baseline observable results';

  runBaselineNegativeTests();
  passed[passed.length] = 'unsafe baseline fails after relevant prototype pollution';

  await runRobustnessTests();
  passed[passed.length] = 'primordials and explicit-contract survive post-bootstrap pollution';

  runTrustedBootstrapBoundaryTests();
  passed[passed.length] = 'pre-bootstrap pollution is outside the trusted bootstrap model';

  runExposedInternalObjectNonGoalTest();
  passed[passed.length] = 'deliberately exposed internal objects remain outside the robustness model';

  runIsolatedPollutionTests();
  passed[passed.length] = 'pollution-sensitive checks also pass in isolated child processes';

  runStaticPolicyFixtureTests();
  passed[passed.length] = 'static policy rejects forbidden calls and accepts approved escape hatch';

  const matrix = await createCorrectnessMatrix();

  return {
    passed,
    matrix,
    securityClaim: 'none',
    robustnessClaim: 'selected internals keep working after post-bootstrap prototype pollution',
  };
};

module.exports = {
  runContracts,
  withMutations,
};
