'use strict';

const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..', '..');
const fromRoot = (...parts) => path.join(projectRoot, ...parts);

const zones = [
  {
    id: 'trusted-bootstrap',
    guarantee: 'Capture runtime operations before user code can mutate globals.',
  },
  {
    id: 'diagnostic-path',
    guarantee: 'Keep error and diagnostic paths independent from mutable prototypes.',
  },
  {
    id: 'loader-policy-boundary',
    guarantee: 'Use explicit operations around loader and policy decisions.',
  },
  {
    id: 'hot-internal-path',
    guarantee: 'Avoid generic dynamic method dispatch; require benchmarks.',
  },
];

const forbiddenDynamicCalls = [
  'push',
  'pop',
  'shift',
  'unshift',
  'slice',
  'reduce',
  'map',
  'filter',
  'join',
  'get',
  'set',
  'then',
  'catch',
  'finally',
];

const staticRules = [
  {
    id: 'hot-path-no-mutable-builtins',
    zone: 'hot-internal-path',
    files: [
      fromRoot('src', 'solutions', '03-explicit-contract.js'),
      fromRoot('src', 'scenarios', 'contract-indexed-sum.js'),
      fromRoot('src', 'scenarios', 'contract-ring-fifo.js'),
      fromRoot('src', 'structures', 'ring-worklist.js'),
    ],
    forbiddenDynamicCalls,
  },
];

const mutationSuites = [
  {
    id: 'post-bootstrap-array-and-promise-pollution',
    mutations: [
      'Array.isArray',
      'Array.prototype.reduce',
      'Array.prototype.push',
      'Array.prototype.shift',
      'Array.prototype.pop',
      'Array.prototype.join',
      'Promise.resolve',
    ],
  },
];

module.exports = {
  projectRoot,
  zones,
  forbiddenDynamicCalls,
  staticRules,
  mutationSuites,
};
