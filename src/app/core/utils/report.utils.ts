import {
  AttendanceSummary,
  Attendance,
  MonthlyPerformance,
  Performance,
  ScoreChange,
} from '../models';
import { formatMonthLabel, monthRange, previousMonth } from './month.utils';
import {
  calculateScoreChange,
  getLatestAttendance,
  getMonthlyPerformance,
} from './performance.utils';

export interface SeriesPoint {
  month: string;
  /** `null` for a month with no (valid) record, so charts draw a gap instead of a fake 0. */
  score: number | null;
}

export type MonthComparison =
  | {
      status: 'available';
      currentMonth: string;
      previousMonth: string;
      current: number;
      previous: number;
      change: ScoreChange;
    }
  | { status: 'unavailable'; reason: string };

export interface ReportSummary {
  /** Normalised monthly records, oldest first. */
  monthly: MonthlyPerformance[];
  /** Same months as `monthly` but gap-filled for charting. */
  series: SeriesPoint[];
  latest: MonthlyPerformance | null;
  comparison: MonthComparison;
  attendance: AttendanceSummary | null;
  /** `true` when at least one month has a valid score. */
  hasPerformanceData: boolean;
}

/** Fills missing months between the first and last record with `null` scores. */
export function buildSeries(monthly: readonly MonthlyPerformance[]): SeriesPoint[] {
  if (monthly.length === 0) {
    return [];
  }
  const scoreByMonth = new Map(monthly.map((point) => [point.month, point.score]));
  const months = monthRange(monthly[0].month, monthly[monthly.length - 1].month);
  return months.map((month) => ({ month, score: scoreByMonth.get(month) ?? null }));
}

/**
 * Compares the latest month with the month directly before it. It deliberately does not
 * skip over a gap: comparing March with January would be misleading, so it says why instead.
 */
export function buildMonthComparison(monthly: readonly MonthlyPerformance[]): MonthComparison {
  const latest = monthly.length > 0 ? monthly[monthly.length - 1] : null;
  if (!latest) {
    return { status: 'unavailable', reason: 'There are no performance records yet.' };
  }
  const latestLabel = formatMonthLabel(latest.month);
  if (latest.score === null) {
    return { status: 'unavailable', reason: `No valid score was recorded for ${latestLabel}.` };
  }

  const previousKey = previousMonth(latest.month);
  const previous = monthly.find((point) => point.month === previousKey);
  if (!previousKey || !previous) {
    const label = previousKey ? formatMonthLabel(previousKey) : 'the previous month';
    return { status: 'unavailable', reason: `There is no record for ${label} to compare with.` };
  }
  if (previous.score === null) {
    return {
      status: 'unavailable',
      reason: `No valid score was recorded for ${formatMonthLabel(previous.month)}.`,
    };
  }

  const change = calculateScoreChange(latest.score, previous.score);
  if (!change) {
    return { status: 'unavailable', reason: 'The change could not be calculated.' };
  }
  return {
    status: 'available',
    currentMonth: latest.month,
    previousMonth: previous.month,
    current: latest.score,
    previous: previous.score,
    change,
  };
}

export function buildReportSummary(
  performance: readonly Performance[] | null | undefined,
  attendance: readonly Attendance[] | null | undefined,
): ReportSummary {
  const monthly = getMonthlyPerformance(performance);
  return {
    monthly,
    series: buildSeries(monthly),
    latest: monthly.length > 0 ? monthly[monthly.length - 1] : null,
    comparison: buildMonthComparison(monthly),
    attendance: getLatestAttendance(attendance),
    hasPerformanceData: monthly.some((point) => point.score !== null),
  };
}

export interface AlignedSeries {
  months: string[];
  a: (number | null)[];
  b: (number | null)[];
}

/** Puts two employees' series on one shared month axis for the comparison chart. */
export function alignSeries(a: readonly SeriesPoint[], b: readonly SeriesPoint[]): AlignedSeries {
  const all = [...a, ...b].map((point) => point.month).sort();
  if (all.length === 0) {
    return { months: [], a: [], b: [] };
  }
  const months = monthRange(all[0], all[all.length - 1]);
  const lookup = (series: readonly SeriesPoint[]) =>
    new Map(series.map((point) => [point.month, point.score]));
  const aScores = lookup(a);
  const bScores = lookup(b);
  return {
    months,
    a: months.map((month) => aScores.get(month) ?? null),
    b: months.map((month) => bScores.get(month) ?? null),
  };
}
