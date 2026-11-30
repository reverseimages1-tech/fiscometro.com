/** Shifts the decimal point of `n` by `exponent` places using its decimal string form. */
function shiftDecimal(n: number, exponent: number): number {
  const [mantissa = '0', exp = '0'] = String(n).split('e');
  return Number(`${mantissa}e${Number(exp) + exponent}`);
}

/**
 * Rounds to `decimals` places, with halves rounded away from zero
 * ("arrotondamento commerciale": 0,005 → 0,01; −0,005 → −0,01).
 *
 * Works on the decimal representation, so binary floating-point artefacts
 * do not leak into results (1.005 → 1.01, not 1.00).
 */
export function roundHalfUp(value: number, decimals = 2): number {
  if (!Number.isFinite(value)) {
    throw new RangeError(`roundHalfUp: value must be finite, got ${value}`);
  }
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 10) {
    throw new RangeError(`roundHalfUp: decimals must be an integer 0-10, got ${decimals}`);
  }
  const magnitude = shiftDecimal(Math.round(shiftDecimal(Math.abs(value), decimals)), -decimals);
  if (magnitude === 0) return 0;
  return value < 0 ? -magnitude : magnitude;
}
