'use strict';

const drainFifo = (items) => {
  const queue = [];

  for (let index = 0; index < items.length; index++) {
    queue.push(items[index]);
  }

  let total = 0;
  while (queue.length > 0) {
    total += queue.shift();
  }

  return total;
};

module.exports = {
  id: 'fifo.generic-shift',
  label: 'generic Array push/shift',
  drainFifo,
};
