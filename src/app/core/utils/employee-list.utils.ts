import { Department, Employee, EmployeeStatus, Performance } from '../models';
import {
  SortDirection,
  SortField,
  getLatestScore,
  groupByEmployeeId,
  sortEmployees,
} from './performance.utils';
import { toArray } from './number.utils';

export type ScoreRange = 'all' | 'below60' | '60to79' | '80plus';

export const SCORE_RANGE_OPTIONS: ReadonlyArray<{ value: ScoreRange; label: string }> = [
  { value: 'all', label: 'Any score' },
  { value: 'below60', label: 'Below 60' },
  { value: '60to79', label: '60 – 79' },
  { value: '80plus', label: '80 and above' },
];

export const PAGE_SIZE_OPTIONS: readonly number[] = [5, 10, 25];

/** A listing row: the API employee plus the values the table needs. */
export interface EmployeeRow extends Employee {
  departmentName: string;
  latestScore: number | null;
}

export interface EmployeeListQuery {
  search: string;
  departmentId: number | null;
  status: EmployeeStatus | null;
  scoreRange: ScoreRange;
  sortBy: SortField;
  sortDirection: SortDirection;
  pageIndex: number;
  pageSize: number;
}

export const DEFAULT_EMPLOYEE_QUERY: EmployeeListQuery = {
  search: '',
  departmentId: null,
  status: null,
  scoreRange: 'all',
  sortBy: 'name',
  sortDirection: 'asc',
  pageIndex: 0,
  pageSize: PAGE_SIZE_OPTIONS[0],
};

export interface EmployeePage {
  rows: EmployeeRow[];
  /** Rows matching the filters, before pagination. */
  totalMatches: number;
  /** All rows before any filter – lets the UI tell "nothing yet" from "nothing matches". */
  totalRows: number;
  pageIndex: number;
  pageCount: number;
  /** 1-based range shown on this page (0 when empty). */
  from: number;
  to: number;
}

export function buildEmployeeRows(
  employees: readonly Employee[] | null | undefined,
  departments: readonly Department[] | null | undefined,
  performance: readonly Performance[] | null | undefined,
): EmployeeRow[] {
  const departmentNames = new Map(toArray(departments).map((d) => [d.id, d.name]));
  const performanceByEmployee = groupByEmployeeId(performance);
  return toArray(employees).map((employee) => ({
    ...employee,
    departmentName: departmentNames.get(employee.departmentId) ?? 'Unassigned',
    latestScore: getLatestScore(performanceByEmployee.get(employee.id)),
  }));
}

export function matchesScoreRange(score: number | null, range: ScoreRange): boolean {
  if (range === 'all') {
    return true;
  }
  // Someone without a valid score cannot be placed in a range.
  if (score === null) {
    return false;
  }
  switch (range) {
    case 'below60':
      return score < 60;
    case '60to79':
      return score >= 60 && score < 80;
    case '80plus':
      return score >= 80;
  }
}

/** Case-insensitive match on name, employee code or numeric id. */
export function matchesSearch(row: EmployeeRow, search: string): boolean {
  const term = search.trim().toLowerCase();
  if (term === '') {
    return true;
  }
  return (
    row.name.toLowerCase().includes(term) ||
    row.employeeCode.toLowerCase().includes(term) ||
    String(row.id).includes(term)
  );
}

/** Filters (all combined with AND), sorts and paginates. Never mutates `rows`. */
export function applyEmployeeQuery(
  rows: readonly EmployeeRow[],
  query: EmployeeListQuery,
): EmployeePage {
  const filtered = rows.filter(
    (row) =>
      matchesSearch(row, query.search) &&
      (query.departmentId === null || row.departmentId === query.departmentId) &&
      (query.status === null || row.status === query.status) &&
      matchesScoreRange(row.latestScore, query.scoreRange),
  );
  const sorted = sortEmployees(filtered, query.sortBy, query.sortDirection);

  const pageSize = Math.max(1, query.pageSize);
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  // A filter can shrink the result set – never stay on a page that no longer exists.
  const pageIndex = Math.min(Math.max(0, query.pageIndex), pageCount - 1);
  const start = pageIndex * pageSize;
  const pageRows = sorted.slice(start, start + pageSize);

  return {
    rows: pageRows,
    totalMatches: sorted.length,
    totalRows: rows.length,
    pageIndex,
    pageCount,
    from: pageRows.length === 0 ? 0 : start + 1,
    to: start + pageRows.length,
  };
}

/** `true` when at least one of the four filters differs from its default. */
export function hasActiveFilters(query: EmployeeListQuery): boolean {
  return (
    query.search.trim() !== '' ||
    query.departmentId !== null ||
    query.status !== null ||
    query.scoreRange !== 'all'
  );
}
