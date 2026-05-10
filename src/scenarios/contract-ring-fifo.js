'use strict';

// @robustness-zone hot-internal-path

const {
  createWorklist,
  putWork,
  takeWork,
  isWorklistEmpty,
} = require('../structures/ring-worklist.js');

const drainFifo = (items) => {
  const queue = createWorklist(items.length || 1);

  for (let index = 0; index < items.length; index++) {
    putWork(queue, items[index]);
  }

  let total = 0;
  while (!isWorklistEmpty(queue)) {
    total += takeWork(queue);
  }

  return total;
};

module.exports = {
  id: 'fifo.contract-ring',
  label: 'explicit ring worklist',
  drainFifo,
};
