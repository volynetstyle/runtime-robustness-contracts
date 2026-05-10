'use strict';

// @robustness-zone hot-internal-path

const {
  ArrayIsArray,
  NativeTypeError,
  PromiseResolve,
} = require('../captured-builtins.js');

const sumNumbers = (numbers) => {
  if (!ArrayIsArray(numbers)) {
    throw new NativeTypeError('contract-indexed-sum expects an Array');
  }

  let total = 0;
  for (let index = 0; index < numbers.length; index++) {
    total += numbers[index];
  }

  return PromiseResolve({ total });
};

module.exports = {
  id: 'sum.contract-indexed',
  label: 'explicit contract indexed loop',
  sumNumbers,
};
