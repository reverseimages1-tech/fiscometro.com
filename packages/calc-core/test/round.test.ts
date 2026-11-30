import { describe, expect, it } from 'vitest';
import { roundHalfUp } from '../src';

describe('roundHalfUp', () => {
  it.each([
    [1.005, 1.01],
    [2.675, 2.68],
    [1.004, 1],
    [1234.5678, 1234.57],
    [24.3878, 24.39], // 19,99 € + IVA 22%
    [22.000000000000004, 22], // 100 * 0.22 in floating point
    [0.1 + 0.2, 0.3],
    [-1.005, -1.01],
    [-0.001, 0],
    [1e-7, 0],
    [0, 0],
  ])('roundHalfUp(%d) = %d', (input, expected) => {
    expect(roundHalfUp(input)).toBe(expected);
  });

  it('never returns negative zero', () => {
    expect(Object.is(roundHalfUp(-0.004), 0)).toBe(true);
    expect(Object.is(roundHalfUp(-0), 0)).toBe(true);
  });

  it('supports other precisions', () => {
    expect(roundHalfUp(0.5, 0)).toBe(1);
    expect(roundHalfUp(-0.5, 0)).toBe(-1);
    expect(roundHalfUp(1.23456, 4)).toBe(1.2346);
    expect(roundHalfUp(1e21, 2)).toBe(1e21);
  });

  it('rejects invalid input', () => {
    expect(() => roundHalfUp(Number.NaN)).toThrow(RangeError);
    expect(() => roundHalfUp(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => roundHalfUp(1, -1)).toThrow(RangeError);
    expect(() => roundHalfUp(1, 1.5)).toThrow(RangeError);
  });
});
