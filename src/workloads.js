'use strict';

const { sumInput, sumExpected } = require('./fixtures.js');

const expectedQueueSum = (iterations) => ((iterations - 1) * iterations) / 2;

const queueWorkload = (runtime, iterations) => {
  const queue = runtime.internalQueue();

  for (let index = 0; index < iterations; index++) {
    queue.push(index);
  }

  let total = 0;
  while (!queue.isEmpty()) {
    total += queue.shift();
  }

  return total;
};

const simpleJoinWorkload = (runtime, iterations) => {
  let result = '';

  for (let index = 0; index < iterations; index++) {
    result = runtime.formatDiagnostic(['a', 'b', 'c']);
  }

  return result;
};

const mixedWorkload = (runtime, iterations) => {
  const total = queueWorkload(runtime, iterations);

  return runtime.formatDiagnostic([
    'processed',
    String(iterations),
    'sum',
    String(total),
  ]);
};

const promiseResolutionWorkload = async (runtime, iterations) => {
  let value = 0;

  for (let index = 0; index < iterations; index++) {
    value = await runtime.resolveValue(index);
  }

  return value;
};

const sumNumbersWorkload = (runtime, iterations, numbers) => {
  let total = 0;

  for (let index = 0; index < iterations; index++) {
    total += runtime.sumNumbers(numbers);
  }

  return total;
};

const workloadDefinitions = [
  {
    id: 'sum-numbers',
    label: 'sumNumbers',
    run(runtime, iterations) {
      return sumNumbersWorkload(runtime, iterations, sumInput);
    },
    expected: (iterations) => sumExpected * iterations,
  },
  {
    id: 'queue',
    label: 'internal queue push/shift',
    run: queueWorkload,
    expected: expectedQueueSum,
  },
  {
    id: 'simple-join',
    label: 'diagnostic join',
    run: simpleJoinWorkload,
    expected: () => 'a\nb\nc',
  },
  {
    id: 'mixed',
    label: 'queue plus diagnostic formatting',
    run: mixedWorkload,
    expected: (iterations) => `processed\n${iterations}\nsum\n${expectedQueueSum(iterations)}`,
  },
  {
    id: 'promise',
    label: 'promise resolution path',
    run: promiseResolutionWorkload,
    expected: (iterations) => iterations - 1,
  },
];

module.exports = {
  expectedQueueSum,
  queueWorkload,
  simpleJoinWorkload,
  mixedWorkload,
  promiseResolutionWorkload,
  sumNumbersWorkload,
  workloadDefinitions,
};
