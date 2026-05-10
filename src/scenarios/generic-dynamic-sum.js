'use strict';

const add = (left, right) => left + right;

const sumNumbers = (numbers) => {
  const total = numbers.reduce(add, 0);
  return Promise.resolve({ total });
};

module.exports = {
  id: 'sum.generic-dynamic',
  label: 'generic dynamic Array#reduce',
  sumNumbers,
};
