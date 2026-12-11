import { Employee } from '../../core/models';
import { WorkforceData } from '../../core/state/workforce.store';
import { ComparisonRow, buildComparisonRows } from '../../core/utils/compare.utils';
import { formatMonthLabel } from '../../core/utils/month.utils';
import { groupByEmployeeId } from '../../core/utils/performance.utils';
import { ReportSummary, alignSeries, buildReportSummary } from '../../core/utils/report.utils';

export interface CompareSide {
  employee: Employee;
  summary: ReportSummary;
}

export interface DisplayRow extends ComparisonRow {
  displayA: string;
  displayB: string;
}

export interface CompareView {
  a: CompareSide;
  b: CompareSide;
  rows: DisplayRow[];
  chartLabels: string[];
  chartA: (number | null)[];
  chartB: (number | null)[];
}

/** Formats a metric for display. Missing data is an em dash, never "0". */
export function formatMetric(row: ComparisonRow, value: number | null): string {
  if (value === null) {
    return '—';
  }
  const text = Math.abs(value).toLocaleString('en', { maximumFractionDigits: 2 });
  if (row.key === 'trend') {
    const sign = value > 0 ? '+' : value < 0 ? '−' : '';
    return `${sign}${text}${row.unit}`;
  }
  return `${value < 0 ? '−' : ''}${text}${row.unit}`;
}

/**
 * Builds the comparison for two employees from the already-loaded workforce data, so
 * choosing employees triggers no extra HTTP requests. Returns `null` unless both employees
 * exist and are different people.
 */
export function buildCompareView(
  data: WorkforceData,
  employeeAId: number | null,
  employeeBId: number | null,
): CompareView | null {
  if (employeeAId === null || employeeBId === null || employeeAId === employeeBId) {
    return null;
  }
  const employeeA = data.employees.find((employee) => employee.id === employeeAId);
  const employeeB = data.employees.find((employee) => employee.id === employeeBId);
  if (!employeeA || !employeeB) {
    return null;
  }

  const performance = groupByEmployeeId(data.performance);
  const attendance = groupByEmployeeId(data.attendance);
  const sideOf = (employee: Employee): CompareSide => ({
    employee,
    summary: buildReportSummary(performance.get(employee.id), attendance.get(employee.id)),
  });
  const a = sideOf(employeeA);
  const b = sideOf(employeeB);

  const aligned = alignSeries(a.summary.series, b.summary.series);
  return {
    a,
    b,
    rows: buildComparisonRows(a.summary, b.summary).map((row) => ({
      ...row,
      displayA: formatMetric(row, row.a),
      displayB: formatMetric(row, row.b),
    })),
    chartLabels: aligned.months.map(formatMonthLabel),
    chartA: aligned.a,
    chartB: aligned.b,
  };
}
