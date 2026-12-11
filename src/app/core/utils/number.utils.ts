/** Arrays from the API may be `null`, `undefined` or contain junk – always get a clean array. */
export function toArray<T>(value: readonly T[] | null | undefined): T[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is T => item !== null && typeof item === 'object');
}

/** Finite number from a number or numeric string; everything else becomes `null`. */
export function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/** A non-negative count (tasks, days…) or `null` when missing / invalid. */
export function toCount(value: unknown): number | null {
  const parsed = toFiniteNumber(value);
  return parsed !== null && parsed >= 0 ? parsed : null;
}

export function roundTo(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}
