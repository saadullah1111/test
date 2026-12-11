import { Attendance, Employee, Performance, Task } from '../models';

/** Small builders so each test only spells out the fields it cares about. */
export function makeEmployee(overrides: Partial<Employee> = {}): Employee {
  const id = overrides.id ?? 1;
  return {
    id,
    employeeCode: `EMP-${id}`,
    name: `Employee ${id}`,
    email: `employee${id}@example.com`,
    departmentId: 1,
    designation: 'Developer',
    joiningDate: '2022-01-01',
    status: 'Active',
    manager: 'Manager',
    ...overrides,
  };
}

export function makePerformance(
  employeeId: number,
  month: string,
  score: number,
  overrides: Partial<Performance> = {},
): Performance {
  return {
    id: Number(`${employeeId}${month.replace('-', '')}`),
    employeeId,
    month,
    score,
    tasksCompleted: 10,
    tasksPending: 2,
    lateSubmissions: 1,
    ...overrides,
  };
}

export function makeAttendance(
  employeeId: number,
  month: string,
  attendancePercentage: number,
  overrides: Partial<Attendance> = {},
): Attendance {
  return {
    id: Number(`${employeeId}${month.replace('-', '')}`),
    employeeId,
    month,
    workingDays: 20,
    presentDays: 18,
    lateDays: 1,
    attendancePercentage,
    ...overrides,
  };
}

export function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 1,
    employeeId: 1,
    title: 'Task',
    status: 'Pending',
    priority: 'Medium',
    dueDate: '2026-09-30',
    ...overrides,
  };
}
