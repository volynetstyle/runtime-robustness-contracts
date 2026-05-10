'use strict';

const {
  ArrayReduce,
  PromiseResolve,
} = require('../captured-builtins.js');

const add = (left, right) => left + right;

const sumNumbers = (numbers) => {
  const total = ArrayReduce(numbers, add, 0);
  return PromiseResolve({ total });
};

module.exports = {
  id: 'sum.captured-reduce',
  label: 'captured Array#reduce',
  sumNumbers,
};
