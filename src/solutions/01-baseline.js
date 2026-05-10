'use strict';

const createBaseline = () => ({
  id: '01-baseline',
  label: 'unsafe dynamic built-ins',

  sumNumbers(numbers) {
    return numbers.reduce((total, value) => total + value, 0);
  },

  formatDiagnostic(parts) {
    return parts.join('\n');
  },

  internalQueue() {
    const cells = [];

    return {
      push(value) {
        cells.push(value);
      },

      shift() {
        return cells.shift();
      },

      isEmpty() {
        return cells.length === 0;
      },
    };
  },

  resolveValue(value) {
    return Promise.resolve(value);
  },
});

module.exports = {
  createBaseline,
};
