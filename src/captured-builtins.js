'use strict';

const NativeArray = Array;
const NativePromise = Promise;
const NativeTypeError = TypeError;

const uncurryThis = (fn) => Function.prototype.call.bind(fn);

const ArrayIsArray = NativeArray.isArray;
const ArrayReduce = uncurryThis(NativeArray.prototype.reduce);
const ArrayPush = uncurryThis(NativeArray.prototype.push);
const ArrayShift = uncurryThis(NativeArray.prototype.shift);

const PromiseResolve = NativePromise.resolve.bind(NativePromise);

const createInternalArray = (length) => new NativeArray(length);

module.exports = {
  NativeTypeError,
  ArrayIsArray,
  ArrayReduce,
  ArrayPush,
  ArrayShift,
  PromiseResolve,
  createInternalArray,
};
