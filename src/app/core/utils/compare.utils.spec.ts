import { makeAttendance, makePerformance } from '../testing/fixtures';
import { buildComparisonRows, decideWinner } from './compare.utils';
import { buildReportSummary } from './report.utils';

describe('compare.utils', () => {
  describe('decideWinner', () => {
    it('picks the higher value when higher is better', () => {
      expect(decideWinner(90, 80, 'higher')).toBe('a');
      expect(decideWinner(80, 90, 'higher')).toBe('b');
    });

    it('picks the lower value when lower is better (pending tasks, late submissions)', () => {
      expect(decideWinner(2, 5, 'lower')).toBe('a');
      expect(decideWinner(5, 2, 'lower')).toBe('b');
    });

    it('reports a tie for equal values', () => {
      expect(decideWinner(3, 3, 'lower')).toBe('tie');
    });

    it('never treats missing data as zero', () => {
      // If null were 0, "lower is better" would wrongly crown the employee without data.
      expect(decideWinner(null, 4, 'lower')).toBe('unknown');
      expect(decideWinner(4, null, 'higher')).toBe('unknown');
      expect(decideWinner(null, null, 'higher')).toBe('unknown');
    });
  });

  describe('buildComparisonRows', () => {
    const strong = buildReportSummary(
      [
        makePerformance(1, '2026-08', 80, {
          tasksCompleted: 40,
          tasksPending: 2,
          lateSubmissions: 0,
        }),
        makePerformance(1, '2026-09', 90, {
          tasksCompleted: 45,
          tasksPending: 2,
          lateSubmissions: 0,
        }),
      ],
      [makeAttendance(1, '2026-09', 98)],
    );
    const weak = buildReportSummary(
      [
        makePerformance(2, '2026-08', 80, {
          tasksCompleted: 30,
          tasksPending: 8,
          lateSubmissions: 4,
        }),
        makePerformance(2, '2026-09', 70, {
          tasksCompleted: 25,
          tasksPending: 9,
          lateSubmissions: 5,
        }),
      ],
      [makeAttendance(2, '2026-09', 80)],
    );

    it('highlights the better side for every metric, honouring "lower is better"', () => {
      const winners = Object.fromEntries(
        buildComparisonRows(strong, weak).map((r) => [r.key, r.winner]),
      );
      expect(winners).toEqual({
        score: 'a',
        attendance: 'a',
        completed: 'a',
        pending: 'a', // 2 pending beats 9 pending
        late: 'a', // 0 late beats 5 late
        trend: 'a', // +10 beats -10
      });
    });

    it('does not crown anyone for a metric with missing data', () => {
      const noData = buildReportSummary([], []);
      const rows = buildComparisonRows(strong, noData);
      expect(rows.every((r) => r.winner === 'unknown')).toBe(true);
      expect(rows.find((r) => r.key === 'pending')?.b).toBeNull();
    });
  });
});
