import db from '../../../../db.json';
import { Attendance, Department, Employee, Performance, Task } from '../models';
import { makeAttendance, makeEmployee, makePerformance, makeTask } from '../testing/fixtures';
import {
  calculateAverageLatestScore,
  calculateScoreChange,
  findTopPerformer,
  getLatestRecord,
  getLatestScore,
  getLowAttendanceEmployees,
  getLowPerformers,
  getMonthlyPerformance,
  groupByDepartment,
  normalizeScore,
  sortEmployees,
  summarizeTasks,
} from './performance.utils';

describe('performance.utils', () => {
  describe('normalizeScore', () => {
    it('accepts scores in (0, 100]', () => {
      expect(normalizeScore(1)).toBe(1);
      expect(normalizeScore(100)).toBe(100);
      expect(normalizeScore('85')).toBe(85);
    });

    it('rejects 0, negatives, >100 and non-numeric values', () => {
      for (const bad of [0, -5, 101, NaN, Infinity, null, undefined, '', 'abc', {}]) {
        expect(normalizeScore(bad)).toBeNull();
      }
    });
  });

  describe('getLatestRecord', () => {
    it('picks the greatest month regardless of array order', () => {
      const records = [
        makePerformance(1, '2026-09', 80),
        makePerformance(1, '2026-07', 70),
        makePerformance(1, '2026-08', 75),
      ];
      expect(getLatestRecord(records)?.month).toBe('2026-09');
    });

    it('ignores malformed months and copes with null input', () => {
      const records = [makePerformance(1, '2026-07', 70), makePerformance(1, 'garbage', 99)];
      expect(getLatestRecord(records)?.month).toBe('2026-07');
      expect(getLatestRecord(null)).toBeNull();
      expect(getLatestRecord([])).toBeNull();
    });
  });

  describe('getMonthlyPerformance', () => {
    it('sorts ascending, de-duplicates months and does not mutate the input', () => {
      const input = [
        makePerformance(1, '2026-09', 90),
        makePerformance(1, '2026-07', 70),
        makePerformance(1, '2026-07', 72),
      ];
      const snapshot = structuredClone(input);

      const result = getMonthlyPerformance(input);

      expect(result.map((r) => [r.month, r.score])).toEqual([
        ['2026-07', 72],
        ['2026-09', 90],
      ]);
      expect(input).toEqual(snapshot);
    });

    it('turns a placeholder record (score 0) into "not recorded" instead of zeros', () => {
      const [point] = getMonthlyPerformance([
        makePerformance(1, '2026-09', 0, {
          tasksCompleted: 0,
          tasksPending: 0,
          lateSubmissions: 0,
        }),
      ]);
      expect(point).toEqual({
        month: '2026-09',
        score: null,
        tasksCompleted: null,
        tasksPending: null,
        lateSubmissions: null,
      });
    });
  });

  describe('findTopPerformer (challenge 1)', () => {
    it('uses the latest record, not the best-ever score', () => {
      const employees = [
        makeEmployee({ id: 1, name: 'Alpha' }),
        makeEmployee({ id: 2, name: 'Beta' }),
      ];
      const performance = [
        makePerformance(1, '2026-07', 99),
        makePerformance(1, '2026-09', 70),
        makePerformance(2, '2026-09', 80),
      ];
      expect(findTopPerformer(employees, performance)?.employee.name).toBe('Beta');
    });

    it('breaks ties alphabetically so the result is deterministic', () => {
      const employees = [
        makeEmployee({ id: 1, name: 'Zed' }),
        makeEmployee({ id: 2, name: 'Amy' }),
      ];
      const performance = [makePerformance(1, '2026-09', 90), makePerformance(2, '2026-09', 90)];
      expect(findTopPerformer(employees, performance)?.employee.name).toBe('Amy');
    });

    it('returns null when nobody has a valid score', () => {
      const employees = [makeEmployee({ id: 1 })];
      expect(findTopPerformer(employees, [makePerformance(1, '2026-09', 0)])).toBeNull();
      expect(findTopPerformer(employees, null)).toBeNull();
      expect(findTopPerformer(null, null)).toBeNull();
    });
  });

  describe('calculateAverageLatestScore (challenge 2)', () => {
    it('averages latest scores and excludes employees without a valid score', () => {
      const employees = [makeEmployee({ id: 1 }), makeEmployee({ id: 2 }), makeEmployee({ id: 3 })];
      const performance = [
        makePerformance(1, '2026-09', 80),
        makePerformance(2, '2026-09', 90),
        makePerformance(3, '2026-09', 0), // placeholder – must not drag the average down
      ];
      expect(calculateAverageLatestScore(employees, performance)).toBe(85);
    });

    it('returns null instead of NaN when there is nothing to average', () => {
      expect(calculateAverageLatestScore([], [])).toBeNull();
      expect(calculateAverageLatestScore([makeEmployee()], undefined)).toBeNull();
    });
  });

  describe('getLowPerformers (challenge 3)', () => {
    it('returns scores strictly below the threshold, lowest first, skipping missing scores', () => {
      const employees = [1, 2, 3, 4].map((id) => makeEmployee({ id }));
      const performance = [
        makePerformance(1, '2026-09', 59),
        makePerformance(2, '2026-09', 60), // boundary – not below 60
        makePerformance(3, '2026-09', 40),
        makePerformance(4, '2026-09', 0), // no valid score
      ];
      expect(getLowPerformers(employees, performance).map((r) => r.employee.id)).toEqual([3, 1]);
    });
  });

  describe('getLowAttendanceEmployees (challenge 4)', () => {
    it('returns employees strictly below the threshold using their latest month', () => {
      const employees = [1, 2, 3].map((id) => makeEmployee({ id }));
      const attendance = [
        makeAttendance(1, '2026-08', 50), // old month, superseded below
        makeAttendance(1, '2026-09', 90),
        makeAttendance(2, '2026-09', 75), // boundary – not below 75
        makeAttendance(3, '2026-09', 60),
      ];
      expect(getLowAttendanceEmployees(employees, attendance).map((r) => r.employee.id)).toEqual([
        3,
      ]);
    });

    it('derives the percentage from days when the stored one is unusable, and skips unknowns', () => {
      const employees = [1, 2].map((id) => makeEmployee({ id }));
      const attendance = [
        makeAttendance(1, '2026-09', NaN, { workingDays: 20, presentDays: 10 }),
        makeAttendance(2, '2026-09', NaN, { workingDays: 0, presentDays: 0 }),
      ];
      const result = getLowAttendanceEmployees(employees, attendance);
      expect(result).toHaveLength(1);
      expect(result[0].percentage).toBe(50);
    });
  });

  describe('groupByDepartment (challenge 5)', () => {
    const departments: Department[] = [
      { id: 1, name: 'IT', head: 'A' },
      { id: 2, name: 'HR', head: 'B' },
      { id: 3, name: 'Empty', head: 'C' },
    ];

    it('counts employees per department, keeps empty ones and tracks active staff', () => {
      const employees = [
        makeEmployee({ id: 1, departmentId: 1 }),
        makeEmployee({ id: 2, departmentId: 1, status: 'Inactive' }),
        makeEmployee({ id: 3, departmentId: 2, status: 'On Leave' }),
      ];
      const result = groupByDepartment(employees, departments);
      expect(result.map((d) => [d.departmentName, d.count, d.activeCount])).toEqual([
        ['IT', 2, 1],
        ['HR', 1, 0],
        ['Empty', 0, 0],
      ]);
    });

    it('puts employees of an unknown department under "Unassigned"', () => {
      const result = groupByDepartment([makeEmployee({ id: 1, departmentId: 99 })], departments);
      expect(result.at(-1)).toMatchObject({
        departmentName: 'Unassigned',
        departmentId: null,
        count: 1,
      });
    });
  });

  describe('sortEmployees (challenge 6)', () => {
    const rows = [
      { name: 'Charlie', latestScore: 70 },
      { name: 'Alice', latestScore: null },
      { name: 'Bob', latestScore: 90 },
      { name: 'Dave', latestScore: 70 },
    ];

    it('does not mutate the original array', () => {
      const original = [...rows];
      sortEmployees(rows, 'name', 'desc');
      sortEmployees(rows, 'score', 'asc');
      expect(rows).toEqual(original);
    });

    it('sorts by name in both directions', () => {
      expect(sortEmployees(rows, 'name', 'asc').map((r) => r.name)).toEqual([
        'Alice',
        'Bob',
        'Charlie',
        'Dave',
      ]);
      expect(sortEmployees(rows, 'name', 'desc').map((r) => r.name)).toEqual([
        'Dave',
        'Charlie',
        'Bob',
        'Alice',
      ]);
    });

    it('sorts by score, uses name for ties and always puts missing scores last', () => {
      expect(sortEmployees(rows, 'score', 'desc').map((r) => r.name)).toEqual([
        'Bob',
        'Charlie',
        'Dave',
        'Alice',
      ]);
      expect(sortEmployees(rows, 'score', 'asc').map((r) => r.name)).toEqual([
        'Charlie',
        'Dave',
        'Bob',
        'Alice',
      ]);
    });

    it('returns an empty array for null input', () => {
      expect(sortEmployees(null, 'name', 'asc')).toEqual([]);
    });
  });

  describe('calculateScoreChange (challenge 7)', () => {
    it('returns the difference and percentage change', () => {
      expect(calculateScoreChange(86, 91)).toEqual({ difference: -5, percentChange: -5.49 });
      expect(calculateScoreChange(110, 100)).toEqual({ difference: 10, percentChange: 10 });
      expect(calculateScoreChange(80, 80)).toEqual({ difference: 0, percentChange: 0 });
    });

    it('handles a previous score of zero without dividing by zero', () => {
      expect(calculateScoreChange(50, 0)).toEqual({ difference: 50, percentChange: null });
    });

    it('returns null when either score is missing or not a number', () => {
      expect(calculateScoreChange(null, 80)).toBeNull();
      expect(calculateScoreChange(80, undefined)).toBeNull();
      expect(calculateScoreChange(NaN, 80)).toBeNull();
    });
  });

  describe('summarizeTasks (challenge 8)', () => {
    it('counts completed, pending and in-progress tasks', () => {
      const tasks: Task[] = [
        makeTask({ id: 1, status: 'Completed' }),
        makeTask({ id: 2, status: 'Completed' }),
        makeTask({ id: 3, status: 'Pending' }),
        makeTask({ id: 4, status: 'In Progress' }),
      ];
      expect(summarizeTasks(tasks)).toEqual({ completed: 2, pending: 1, inProgress: 1, total: 4 });
    });

    it('is defensive about null lists and unexpected statuses', () => {
      expect(summarizeTasks(null)).toEqual({ completed: 0, pending: 0, inProgress: 0, total: 0 });
      const odd = [
        { ...makeTask(), status: 'Archived' as Task['status'] },
        null as unknown as Task,
      ];
      expect(summarizeTasks(odd)).toEqual({ completed: 0, pending: 0, inProgress: 0, total: 1 });
    });
  });

  describe('with the supplied db.json (challenge 9: real-world data)', () => {
    const employees = db.employees as Employee[];
    const departments = db.departments as Department[];
    const performance = db.performance as Performance[];
    const attendance = db.attendance as Attendance[];

    it('treats the zero-score record of the inactive employee as "no valid score"', () => {
      expect(getLatestScore(performance.filter((p) => p.employeeId === 107))).toBeNull();
    });

    it('finds Ahmed Khan as top performer and a 84.11 average', () => {
      expect(findTopPerformer(employees, performance)?.employee.name).toBe('Ahmed Khan');
      expect(calculateAverageLatestScore(employees, performance)).toBe(84.11);
    });

    it('lists low attendance and department counts', () => {
      expect(getLowAttendanceEmployees(employees, attendance).map((r) => r.employee.id)).toEqual([
        107, 105,
      ]);
      expect(
        groupByDepartment(employees, departments).map((d) => [d.departmentName, d.count]),
      ).toEqual([
        ['IT', 4],
        ['Human Resources', 2],
        ['Finance', 2],
        ['Sales', 2],
      ]);
    });
  });
});
