import { makeAttendance, makePerformance } from '../testing/fixtures';
import { alignSeries, buildMonthComparison, buildReportSummary, buildSeries } from './report.utils';
import { getMonthlyPerformance } from './performance.utils';

const monthly = (...entries: [string, number][]) =>
  getMonthlyPerformance(entries.map(([month, score]) => makePerformance(1, month, score)));

describe('report.utils', () => {
  describe('buildMonthComparison', () => {
    it('compares the latest month with the month directly before it', () => {
      const result = buildMonthComparison(monthly(['2026-08', 91], ['2026-09', 86]));
      expect(result).toMatchObject({
        status: 'available',
        current: 86,
        previous: 91,
        change: { difference: -5, percentChange: -5.49 },
      });
    });

    it('does not compare across a missing month', () => {
      const result = buildMonthComparison(monthly(['2026-07', 70], ['2026-09', 80]));
      expect(result.status).toBe('unavailable');
    });

    it('is unavailable when the latest month has no valid score', () => {
      const result = buildMonthComparison(monthly(['2026-08', 70], ['2026-09', 0]));
      expect(result).toMatchObject({ status: 'unavailable' });
    });

    it('is unavailable with no data or a single month', () => {
      expect(buildMonthComparison([]).status).toBe('unavailable');
      expect(buildMonthComparison(monthly(['2026-09', 80])).status).toBe('unavailable');
    });
  });

  describe('buildSeries', () => {
    it('fills missing months with null so charts show a gap, not a zero', () => {
      const series = buildSeries(monthly(['2026-07', 70], ['2026-09', 80]));
      expect(series).toEqual([
        { month: '2026-07', score: 70 },
        { month: '2026-08', score: null },
        { month: '2026-09', score: 80 },
      ]);
    });
  });

  describe('buildReportSummary', () => {
    it('survives completely missing data', () => {
      const summary = buildReportSummary(undefined, null);
      expect(summary.monthly).toEqual([]);
      expect(summary.latest).toBeNull();
      expect(summary.attendance).toBeNull();
      expect(summary.hasPerformanceData).toBe(false);
    });

    it('uses the latest attendance record', () => {
      const summary = buildReportSummary(
        [makePerformance(1, '2026-09', 80)],
        [makeAttendance(1, '2026-08', 70), makeAttendance(1, '2026-09', 95)],
      );
      expect(summary.attendance?.percentage).toBe(95);
      expect(summary.hasPerformanceData).toBe(true);
    });
  });

  describe('alignSeries', () => {
    it('puts two employees on one continuous month axis', () => {
      const a = buildSeries(monthly(['2026-07', 70], ['2026-08', 75]));
      const b = buildSeries(monthly(['2026-08', 60], ['2026-09', 65]));
      expect(alignSeries(a, b)).toEqual({
        months: ['2026-07', '2026-08', '2026-09'],
        a: [70, 75, null],
        b: [null, 60, 65],
      });
    });
  });
});
