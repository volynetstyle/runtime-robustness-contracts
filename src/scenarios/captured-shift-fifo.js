'use strict';

const {
  ArrayPush,
  ArrayShift,
} = require('../captured-builtins.js');

const drainFifo = (items) => {
  const queue = [];

  for (let index = 0; index < items.length; index++) {
    ArrayPush(queue, items[index]);
  }

  let total = 0;
  while (queue.length > 0) {
    total += ArrayShift(queue);
  }

  return total;
};

module.exports = {
  id: 'fifo.captured-shift',
  label: 'captured Array push/shift',
  drainFifo,
};
