'use strict';

const createSequence = (length, modulo) => {
  const values = new Array(length);
  let total = 0;

  for (let index = 0; index < length; index++) {
    const value = (index % modulo) + 1;
    values[index] = value;
    total += value;
  }

  return {
    values: Object.freeze(values),
    total,
  };
};

const sumFixture = createSequence(128, 17);
const fifoFixture = createSequence(128, 13);

const sumInput = sumFixture.values;
const sumExpected = sumFixture.total;

const fifoInput = fifoFixture.values;
const fifoExpected = fifoFixture.total;

module.exports = {
  sumInput,
  sumExpected,
  fifoInput,
  fifoExpected,
};
