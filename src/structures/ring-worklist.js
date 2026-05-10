'use strict';

// @robustness-zone hot-internal-path

const { createInternalArray } = require('../captured-builtins.js');

const normalizeCapacity = (requestedCapacity) => {
  let capacity = 1;
  while (capacity < requestedCapacity) {
    capacity <<= 1;
  }
  return capacity;
};

const createWorklist = (requestedCapacity = 16) => {
  const capacity = normalizeCapacity(requestedCapacity);
  return {
    cells: createInternalArray(capacity),
    read: 0,
    write: 0,
    mask: capacity - 1,
  };
};

const worklistSize = (worklist) => worklist.write - worklist.read;

const isWorklistEmpty = (worklist) => worklist.read === worklist.write;

const growWorklist = (worklist) => {
  const size = worklistSize(worklist);
  const nextCells = createInternalArray(worklist.cells.length << 1);

  for (let index = 0; index < size; index++) {
    nextCells[index] = worklist.cells[(worklist.read + index) & worklist.mask];
  }

  worklist.cells = nextCells;
  worklist.read = 0;
  worklist.write = size;
  worklist.mask = nextCells.length - 1;
};

const putWork = (worklist, value) => {
  if (worklistSize(worklist) === worklist.cells.length) {
    growWorklist(worklist);
  }

  const write = worklist.write;
  worklist.cells[write & worklist.mask] = value;
  worklist.write = write + 1;
};

const takeWork = (worklist) => {
  const read = worklist.read;
  const slot = read & worklist.mask;
  const value = worklist.cells[slot];

  worklist.cells[slot] = undefined;
  worklist.read = read + 1;

  return value;
};

module.exports = {
  createWorklist,
  putWork,
  takeWork,
  isWorklistEmpty,
  worklistSize,
};
