'use strict';

module.exports = {
  sum: [
    require('./generic-dynamic-sum.js'),
    require('./captured-reduce-sum.js'),
    require('./contract-indexed-sum.js'),
  ],
  fifo: [
    require('./generic-shift-fifo.js'),
    require('./captured-shift-fifo.js'),
    require('./contract-ring-fifo.js'),
  ],
};
