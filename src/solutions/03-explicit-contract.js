'use strict';

const {
  createWorklist,
  putWork,
  takeWork,
  isWorklistEmpty,
} = require('../structures/ring-worklist.js');

const createExplicitContract = () => {
  const ArrayIsArray = Array.isArray;
  const ArrayPrototypeJoin = Function.prototype.call.bind(Array.prototype.join);
  const PromiseResolve = Promise.resolve.bind(Promise);

  return {
    id: '03-explicit-contract',
    label: 'explicit internal contracts',

    // @robustness-zone hot-internal-path
    sumNumbers(numbers) {
      if (!ArrayIsArray(numbers)) {
        throw new TypeError('sumNumbers expects an Array');
      }

      let total = 0;
      for (let index = 0; index < numbers.length; index++) {
        total += numbers[index];
      }

      return total;
    },

    // @robustness-zone diagnostic-path
    formatDiagnostic(parts) {
      return ArrayPrototypeJoin(parts, '\n');
    },

    // @robustness-zone hot-internal-path
    internalQueue() {
      const worklist = createWorklist(16);

      return {
        push(value) {
          putWork(worklist, value);
        },

        shift() {
          return takeWork(worklist);
        },

        isEmpty() {
          return isWorklistEmpty(worklist);
        },
      };
    },

    resolveValue(value) {
      return PromiseResolve(value);
    },
  };
};

module.exports = {
  createExplicitContract,
};
