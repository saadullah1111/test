import {
  Attendance,
  AttendanceSummary,
  Department,
  DepartmentCount,
  Employee,
  EmployeeAttendance,
  EmployeeScore,
  MonthlyPerformance,
  Performance,
  ScoreChange,
  Task,
  TaskSummary,
} from '../models';
import { isValidMonth } from './month.utils';
import { roundTo, toArray, toCount, toFiniteNumber } from './number.utils';

/*
 * Business rules (also listed in the README):
 *  - A score is valid when it is a finite number in the range (0, 100]. A score of 0 is a
 *    placeholder for "no activity recorded", not a real result.
 *  - A record without a valid score is a placeholder: all of its metrics become `null`
 *    ("not recorded") rather than 0.
 *  - "Latest record" means the record with the greatest `yyyy-MM` month.
 */

// ───────────────────────── scores ─────────────────────────

export const LOW_SCORE_THRESHOLD = 60;
export const LOW_ATTENDANCE_THRESHOLD = 75;

/** Returns the score when it is valid, otherwise `null`. */
export function normalizeScore(value: unknown): number | null {
  const score = toFiniteNumber(value);
  return score !== null && score > 0 && score <= 100 ? score : null;
}

export function isValidScore(value: unknown): value is number {
  return typeof value === 'number' && normalizeScore(value) !== null;
}

// ───────────────────── records per employee ─────────────────────

export function groupByEmployeeId<T extends { employeeId: number }>(
  records: readonly T[] | null | undefined,
): Map<number, T[]> {
  const groups = new Map<number, T[]>();
  for (const record of toArray(records)) {
    const employeeId = toFiniteNumber(record.employeeId);
    if (employeeId === null) {
      continue;
    }
    const bucket = groups.get(employeeId);
    if (bucket) {
      bucket.push(record);
    } else {
      groups.set(employeeId, [record]);
    }
  }
  return groups;
}

/** The record with the greatest month. For duplicate months the later one in the array wins. */
export function getLatestRecord<T extends { month: string }>(
  records: readonly T[] | null | undefined,
): T | null {
  let latest: T | null = null;
  for (const record of toArray(records)) {
    if (!isValidMonth(record.month)) {
      continue;
    }
    if (latest === null || record.month >= latest.month) {
      latest = record;
    }
  }
  return latest;
}

export function normalizePerformance(record: Performance): MonthlyPerformance {
  const score = normalizeScore(record.score);
  if (score === null) {
    return {
      month: record.month,
      score: null,
      tasksCompleted: null,
      tasksPending: null,
      lateSubmissions: null,
    };
  }
  return {
    month: record.month,
    score,
    tasksCompleted: toCount(record.tasksCompleted),
    tasksPending: toCount(record.tasksPending),
    lateSubmissions: toCount(record.lateSubmissions),
  };
}

/**
 * One normalised entry per month in ascending order. Records with a malformed month are
 * dropped; duplicates keep the last one. The input array is never mutated.
 */
export function getMonthlyPerformance(
  records: readonly Performance[] | null | undefined,
): MonthlyPerformance[] {
  const byMonth = new Map<string, Performance>();
  for (const record of toArray(records)) {
    if (isValidMonth(record.month)) {
      byMonth.set(record.month, record);
    }
  }
  return [...byMonth.values()]
    .map(normalizePerformance)
    .sort((a, b) => a.month.localeCompare(b.month));
}

/** Score of the latest record, or `null` when there is none or it is not valid. */
export function getLatestScore(records: readonly Performance[] | null | undefined): number | null {
  const latest = getLatestRecord(records);
  return latest ? normalizeScore(latest.score) : null;
}

// ───────────────── challenge 1–3: score based queries ─────────────────

/** Employees that have a valid latest score, paired with that score. */
export function getEmployeeLatestScores(
  employees: readonly Employee[] | null | undefined,
  performance: readonly Performance[] | null | undefined,
): EmployeeScore[] {
  const byEmployee = groupByEmployeeId(performance);
  const scores: EmployeeScore[] = [];
  for (const employee of toArray(employees)) {
    const score = getLatestScore(byEmployee.get(employee.id));
    if (score !== null) {
      scores.push({ employee, score });
    }
  }
  return scores;
}

/** 1. Highest latest score. Ties are broken alphabetically so the result is deterministic. */
export function findTopPerformer(
  employees: readonly Employee[] | null | undefined,
  performance: readonly Performance[] | null | undefined,
): EmployeeScore | null {
  const scores = getEmployeeLatestScores(employees, performance);
  if (scores.length === 0) {
    return null;
  }
  return scores.reduce((best, current) => {
    if (current.score !== best.score) {
      return current.score > best.score ? current : best;
    }
    return compareByName(current.employee, best.employee) < 0 ? current : best;
  });
}

/** 2. Mean of the latest valid scores, ignoring employees without one. `null` when none. */
export function calculateAverageLatestScore(
  employees: readonly Employee[] | null | undefined,
  performance: readonly Performance[] | null | undefined,
): number | null {
  const scores = getEmployeeLatestScores(employees, performance);
  if (scores.length === 0) {
    return null;
  }
  const total = scores.reduce((sum, item) => sum + item.score, 0);
  return roundTo(total / scores.length, 2);
}

/** 3. Employees whose latest valid score is below the threshold, lowest first. */
export function getLowPerformers(
  employees: readonly Employee[] | null | undefined,
  performance: readonly Performance[] | null | undefined,
  threshold = LOW_SCORE_THRESHOLD,
): EmployeeScore[] {
  return getEmployeeLatestScores(employees, performance)
    .filter((item) => item.score < threshold)
    .sort((a, b) => a.score - b.score || compareByName(a.employee, b.employee));
}

// ───────────────────────── attendance ─────────────────────────

/**
 * Trustworthy attendance summary. The stored percentage is used when it is sensible,
 * otherwise it is derived from present / working days. `null` percentage = unknown.
 */
export function normalizeAttendance(record: Attendance): AttendanceSummary {
  const workingDays = toCount(record.workingDays);
  const presentDays = toCount(record.presentDays);
  const stored = toFiniteNumber(record.attendancePercentage);

  let percentage: number | null = null;
  if (stored !== null && stored >= 0 && stored <= 100) {
    percentage = stored;
  } else if (
    workingDays !== null &&
    workingDays > 0 &&
    presentDays !== null &&
    presentDays <= workingDays
  ) {
    percentage = roundTo((presentDays / workingDays) * 100, 2);
  }

  return {
    month: record.month,
    workingDays,
    presentDays,
    lateDays: toCount(record.lateDays),
    percentage,
  };
}

export function getLatestAttendance(
  records: readonly Attendance[] | null | undefined,
): AttendanceSummary | null {
  const latest = getLatestRecord(records);
  return latest ? normalizeAttendance(latest) : null;
}

/** 4. Employees whose latest known attendance is below the threshold, lowest first. */
export function getLowAttendanceEmployees(
  employees: readonly Employee[] | null | undefined,
  attendance: readonly Attendance[] | null | undefined,
  threshold = LOW_ATTENDANCE_THRESHOLD,
): EmployeeAttendance[] {
  const byEmployee = groupByEmployeeId(attendance);
  const result: EmployeeAttendance[] = [];
  for (const employee of toArray(employees)) {
    const percentage = getLatestAttendance(byEmployee.get(employee.id))?.percentage ?? null;
    if (percentage !== null && percentage < threshold) {
      result.push({ employee, percentage });
    }
  }
  return result.sort(
    (a, b) => a.percentage - b.percentage || compareByName(a.employee, b.employee),
  );
}

// ───────────────────────── grouping & sorting ─────────────────────────

/**
 * 5. Employee count per department. Every known department is listed (even with 0 people);
 * employees pointing to an unknown department are grouped under "Unassigned".
 */
export function groupByDepartment(
  employees: readonly Employee[] | null | undefined,
  departments: readonly Department[] | null | undefined,
): DepartmentCount[] {
  const groups = new Map<number, DepartmentCount>();
  for (const department of toArray(departments)) {
    groups.set(department.id, {
      departmentId: department.id,
      departmentName: department.name,
      count: 0,
      activeCount: 0,
    });
  }

  const unassigned: DepartmentCount = {
    departmentId: null,
    departmentName: 'Unassigned',
    count: 0,
    activeCount: 0,
  };

  for (const employee of toArray(employees)) {
    const group = groups.get(employee.departmentId) ?? unassigned;
    group.count += 1;
    if (employee.status === 'Active') {
      group.activeCount += 1;
    }
  }

  const result = [...groups.values()];
  if (unassigned.count > 0) {
    result.push(unassigned);
  }
  return result;
}

export type SortField = 'name' | 'score';
export type SortDirection = 'asc' | 'desc';

interface Sortable {
  name: string;
  latestScore: number | null;
}

/**
 * 6. Sort by name or latest score without mutating the input array.
 * Employees without a score always sink to the bottom, whatever the direction.
 * Equal scores fall back to name (A–Z) so the order is stable and predictable.
 */
export function sortEmployees<T extends Sortable>(
  items: readonly T[] | null | undefined,
  field: SortField,
  direction: SortDirection,
): T[] {
  const sign = direction === 'asc' ? 1 : -1;
  return [...toArray(items)].sort((a, b) => {
    if (field === 'name') {
      return compareByName(a, b) * sign;
    }
    if (a.latestScore === null && b.latestScore === null) {
      return compareByName(a, b);
    }
    if (a.latestScore === null) {
      return 1;
    }
    if (b.latestScore === null) {
      return -1;
    }
    const difference = a.latestScore - b.latestScore;
    return difference !== 0 ? difference * sign : compareByName(a, b);
  });
}

function compareByName(a: { name: string }, b: { name: string }): number {
  return String(a.name ?? '').localeCompare(String(b.name ?? ''), undefined, {
    sensitivity: 'base',
  });
}

// ───────────────────────── changes & tasks ─────────────────────────

/**
 * 7. Month-over-month change. Returns `null` when either side is missing.
 * A previous score of 0 gives a difference but no percentage (division by zero is undefined).
 */
export function calculateScoreChange(
  current: number | null | undefined,
  previous: number | null | undefined,
): ScoreChange | null {
  const currentScore = toFiniteNumber(current);
  const previousScore = toFiniteNumber(previous);
  if (currentScore === null || previousScore === null) {
    return null;
  }
  const difference = currentScore - previousScore;
  return {
    difference: roundTo(difference, 2),
    percentChange: previousScore === 0 ? null : roundTo((difference / previousScore) * 100, 2),
  };
}

/**
 * 8. Task totals for one employee. Anything that is not exactly one of the three known
 * statuses still counts towards `total` but not towards a bucket.
 */
export function summarizeTasks(tasks: readonly Task[] | null | undefined): TaskSummary {
  const summary: TaskSummary = { completed: 0, pending: 0, inProgress: 0, total: 0 };
  for (const task of toArray(tasks)) {
    summary.total += 1;
    switch (
      String(task.status ?? '')
        .trim()
        .toLowerCase()
    ) {
      case 'completed':
        summary.completed += 1;
        break;
      case 'pending':
        summary.pending += 1;
        break;
      case 'in progress':
        summary.inProgress += 1;
        break;
    }
  }
  return summary;
}
