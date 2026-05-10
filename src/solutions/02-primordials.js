'use strict';

const createPrimordials = () => {
  const ArrayPrototypeReduce = Function.prototype.call.bind(Array.prototype.reduce);
  const ArrayPrototypePush = Function.prototype.call.bind(Array.prototype.push);
  const ArrayPrototypeShift = Function.prototype.call.bind(Array.prototype.shift);
  const ArrayPrototypeJoin = Function.prototype.call.bind(Array.prototype.join);
  const PromiseResolve = Promise.resolve.bind(Promise);

  return {
    id: '02-primordials',
    label: 'captured primordial operations',

    sumNumbers(numbers) {
      return ArrayPrototypeReduce(numbers, (total, value) => total + value, 0);
    },

    formatDiagnostic(parts) {
      return ArrayPrototypeJoin(parts, '\n');
    },

    internalQueue() {
      const cells = [];

      return {
        push(value) {
          ArrayPrototypePush(cells, value);
        },

        shift() {
          return ArrayPrototypeShift(cells);
        },

        isEmpty() {
          return cells.length === 0;
        },
      };
    },

    resolveValue(value) {
      return PromiseResolve(value);
    },
  };
};

module.exports = {
  createPrimordials,
};
