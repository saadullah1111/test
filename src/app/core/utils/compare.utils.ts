import { ReportSummary } from './report.utils';

export type BetterWhen = 'higher' | 'lower';
/** `unknown` means at least one side has no data, so no one is highlighted. */
export type MetricWinner = 'a' | 'b' | 'tie' | 'unknown';

export interface ComparisonRow {
  key: string;
  label: string;
  unit: '' | '%' | ' pts';
  betterWhen: BetterWhen;
  a: number | null;
  b: number | null;
  winner: MetricWinner;
}

/**
 * Decides which side is better for one metric. Missing data is never coerced to 0:
 * if either value is `null` the result is `unknown`.
 */
export function decideWinner(
  a: number | null,
  b: number | null,
  betterWhen: BetterWhen,
): MetricWinner {
  if (a === null || b === null) {
    return 'unknown';
  }
  if (a === b) {
    return 'tie';
  }
  const aIsHigher = a > b;
  return aIsHigher === (betterWhen === 'higher') ? 'a' : 'b';
}

export function buildComparisonRows(a: ReportSummary, b: ReportSummary): ComparisonRow[] {
  const definitions: Omit<ComparisonRow, 'winner'>[] = [
    row('score', 'Latest score', '', 'higher', a.latest?.score, b.latest?.score),
    row(
      'attendance',
      'Attendance',
      '%',
      'higher',
      a.attendance?.percentage,
      b.attendance?.percentage,
    ),
    row(
      'completed',
      'Tasks completed',
      '',
      'higher',
      a.latest?.tasksCompleted,
      b.latest?.tasksCompleted,
    ),
    row('pending', 'Tasks pending', '', 'lower', a.latest?.tasksPending, b.latest?.tasksPending),
    row(
      'late',
      'Late submissions',
      '',
      'lower',
      a.latest?.lateSubmissions,
      b.latest?.lateSubmissions,
    ),
    row('trend', 'Change vs previous month', ' pts', 'higher', changeOf(a), changeOf(b)),
  ];
  return definitions.map((definition) => ({
    ...definition,
    winner: decideWinner(definition.a, definition.b, definition.betterWhen),
  }));
}

function changeOf(summary: ReportSummary): number | null {
  return summary.comparison.status === 'available' ? summary.comparison.change.difference : null;
}

function row(
  key: string,
  label: string,
  unit: ComparisonRow['unit'],
  betterWhen: BetterWhen,
  a: number | null | undefined,
  b: number | null | undefined,
): Omit<ComparisonRow, 'winner'> {
  return { key, label, unit, betterWhen, a: a ?? null, b: b ?? null };
}
