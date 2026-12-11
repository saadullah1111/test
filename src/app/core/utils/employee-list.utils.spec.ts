import { makeEmployee } from '../testing/fixtures';
import {
  DEFAULT_EMPLOYEE_QUERY,
  EmployeeListQuery,
  EmployeeRow,
  applyEmployeeQuery,
  hasActiveFilters,
  matchesScoreRange,
  matchesSearch,
} from './employee-list.utils';

function row(overrides: Partial<EmployeeRow> & { id: number }): EmployeeRow {
  return { ...makeEmployee(overrides), departmentName: 'IT', latestScore: 75, ...overrides };
}

const rows: EmployeeRow[] = [
  row({ id: 101, name: 'Ali Raza', departmentId: 1, status: 'Active', latestScore: 86 }),
  row({ id: 102, name: 'Sara Ahmed', departmentId: 2, status: 'Active', latestScore: 79 }),
  row({ id: 103, name: 'Ahmed Khan', departmentId: 1, status: 'Active', latestScore: 96 }),
  row({ id: 105, name: 'Bilal Hussain', departmentId: 4, status: 'On Leave', latestScore: 64 }),
  row({ id: 107, name: 'Zain Abbas', departmentId: 2, status: 'Inactive', latestScore: null }),
];

const query = (changes: Partial<EmployeeListQuery> = {}): EmployeeListQuery => ({
  ...DEFAULT_EMPLOYEE_QUERY,
  pageSize: 25,
  ...changes,
});

const names = (changes: Partial<EmployeeListQuery>) =>
  applyEmployeeQuery(rows, query(changes)).rows.map((r) => r.name);

describe('employee-list.utils', () => {
  describe('search', () => {
    it('matches name, employee code or id, ignoring case', () => {
      expect(matchesSearch(rows[0], 'ali')).toBe(true);
      expect(matchesSearch(rows[0], 'EMP-101')).toBe(true);
      expect(matchesSearch(rows[0], '101')).toBe(true);
      expect(matchesSearch(rows[0], 'nobody')).toBe(false);
      expect(matchesSearch(rows[0], '   ')).toBe(true);
    });
  });

  describe('score ranges', () => {
    it('uses below 60 / 60–79 / 80 and above with exact boundaries', () => {
      expect(matchesScoreRange(59, 'below60')).toBe(true);
      expect(matchesScoreRange(60, 'below60')).toBe(false);
      expect(matchesScoreRange(60, '60to79')).toBe(true);
      expect(matchesScoreRange(79, '60to79')).toBe(true);
      expect(matchesScoreRange(80, '60to79')).toBe(false);
      expect(matchesScoreRange(80, '80plus')).toBe(true);
    });

    it('excludes employees without a score from every specific range but not from "all"', () => {
      expect(matchesScoreRange(null, 'below60')).toBe(false);
      expect(matchesScoreRange(null, 'all')).toBe(true);
    });
  });

  describe('combined filters', () => {
    it('applies search, department, status and score range together', () => {
      expect(names({ departmentId: 1 })).toEqual(['Ahmed Khan', 'Ali Raza']);
      expect(names({ departmentId: 1, scoreRange: '80plus', search: 'ahmed' })).toEqual([
        'Ahmed Khan',
      ]);
      expect(names({ status: 'On Leave', scoreRange: 'below60' })).toEqual([]);
      expect(names({ status: 'On Leave', scoreRange: '60to79' })).toEqual(['Bilal Hussain']);
    });
  });

  describe('sorting & pagination', () => {
    it('sorts by score descending with missing scores last, without mutating the source rows', () => {
      const before = rows.map((r) => r.id);
      expect(names({ sortBy: 'score', sortDirection: 'desc' })).toEqual([
        'Ahmed Khan',
        'Ali Raza',
        'Sara Ahmed',
        'Bilal Hussain',
        'Zain Abbas',
      ]);
      expect(rows.map((r) => r.id)).toEqual(before);
    });

    it('paginates and reports the visible range', () => {
      const page = applyEmployeeQuery(rows, query({ pageSize: 2, pageIndex: 1 }));
      expect(page.rows.map((r) => r.name)).toEqual(['Bilal Hussain', 'Sara Ahmed']);
      expect(page).toMatchObject({ from: 3, to: 4, pageCount: 3, totalMatches: 5, totalRows: 5 });
    });

    it('falls back to the last page when filters shrink the result set', () => {
      const page = applyEmployeeQuery(rows, query({ pageSize: 2, pageIndex: 2, departmentId: 1 }));
      expect(page.pageIndex).toBe(0);
      expect(page.rows).toHaveLength(2);
    });

    it('reports an empty result without breaking the page range', () => {
      const page = applyEmployeeQuery(rows, query({ search: 'zzz' }));
      expect(page).toMatchObject({ rows: [], totalMatches: 0, from: 0, to: 0, pageCount: 1 });
    });
  });

  it('hasActiveFilters ignores sorting and paging', () => {
    expect(hasActiveFilters(query({ sortBy: 'score', pageIndex: 3 }))).toBe(false);
    expect(hasActiveFilters(query({ scoreRange: '80plus' }))).toBe(true);
  });
});
