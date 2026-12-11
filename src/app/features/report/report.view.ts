import { Employee, Task, TaskSummary } from '../../core/models';
import { EmployeeReportData } from '../../core/services/report.service';
import { formatMonthLabel } from '../../core/utils/month.utils';
import { summarizeTasks } from '../../core/utils/performance.utils';
import { ReportSummary, buildReportSummary } from '../../core/utils/report.utils';

export interface ReportView {
  employee: Employee;
  summary: ReportSummary;
  chartLabels: string[];
  chartValues: (number | null)[];
  /** Messages explaining why some figures are absent – shown instead of misleading zeros. */
  notices: string[];
  attendanceMessage: string | null;
}

export function buildReportView(data: EmployeeReportData): ReportView {
  const { employee, performance, attendance } = data;
  const summary = buildReportSummary(performance, attendance);

  const notices: string[] = [];
  if (employee.status === 'Inactive') {
    notices.push(`${employee.name} is inactive, so the most recent figures may be incomplete.`);
  } else if (employee.status === 'On Leave') {
    notices.push(`${employee.name} is currently on leave.`);
  }
  if (!summary.hasPerformanceData) {
    notices.push('No performance data has been recorded for this employee yet.');
  } else if (summary.latest && summary.latest.score === null) {
    notices.push(
      `No valid score was recorded for ${formatMonthLabel(summary.latest.month)}, so that month is shown as not available.`,
    );
  }

  let attendanceMessage: string | null = null;
  if (summary.attendance === null) {
    attendanceMessage = 'No attendance record is available.';
  } else if (summary.attendance.percentage === null) {
    attendanceMessage = 'The attendance percentage could not be determined.';
  }

  return {
    employee,
    summary,
    chartLabels: summary.series.map((point) => formatMonthLabel(point.month)),
    chartValues: summary.series.map((point) => point.score),
    notices,
    attendanceMessage,
  };
}

export interface TasksView {
  summary: TaskSummary;
  /** Earliest due date first; tasks without a usable date go last. */
  tasks: Task[];
}

export function buildTasksView(tasks: Task[]): TasksView {
  const sorted = [...tasks].sort((a, b) =>
    String(a.dueDate ?? '9999').localeCompare(String(b.dueDate ?? '9999')),
  );
  return { summary: summarizeTasks(tasks), tasks: sorted };
}
