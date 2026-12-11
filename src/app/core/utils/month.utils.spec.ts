import { formatMonthLabel, isValidMonth, monthRange, previousMonth } from './month.utils';

describe('month.utils', () => {
  it('validates yyyy-MM strings', () => {
    expect(isValidMonth('2026-09')).toBe(true);
    for (const bad of ['2026-13', '2026-9', '26-09', '', null, undefined, 202609]) {
      expect(isValidMonth(bad)).toBe(false);
    }
  });

  it('finds the previous month across a year boundary', () => {
    expect(previousMonth('2026-09')).toBe('2026-08');
    expect(previousMonth('2026-01')).toBe('2025-12');
    expect(previousMonth('nope')).toBeNull();
  });

  it('builds an inclusive month range', () => {
    expect(monthRange('2025-11', '2026-02')).toEqual(['2025-11', '2025-12', '2026-01', '2026-02']);
    expect(monthRange('2026-03', '2026-01')).toEqual([]);
  });

  it('formats a readable label and leaves unparseable values alone', () => {
    expect(formatMonthLabel('2026-07')).toBe('Jul 2026');
    expect(formatMonthLabel('oops')).toBe('oops');
  });
});
