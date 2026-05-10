'use strict';

const { createBaseline } = require('./01-baseline.js');
const { createPrimordials } = require('./02-primordials.js');
const { createExplicitContract } = require('./03-explicit-contract.js');

const solutionFactories = [
  createBaseline,
  createPrimordials,
  createExplicitContract,
];

module.exports = {
  createExplicitContract,
  createBaseline,
  createPrimordials,
  solutionFactories,
};
