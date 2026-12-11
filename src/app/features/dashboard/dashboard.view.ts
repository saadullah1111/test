import { DepartmentCount, EmployeeAttendance, EmployeeScore } from '../../core/models';
import { WorkforceData } from '../../core/state/workforce.store';
import {
  calculateAverageLatestScore,
  findTopPerformer,
  getLowAttendanceEmployees,
  getLowPerformers,
  groupByDepartment,
} from '../../core/utils/performance.utils';

export interface DepartmentRow extends DepartmentCount {
  /** Bar width, 0–100, relative to the largest department. */
  barPercent: number;
}

export interface DashboardView {
  totalEmployees: number;
  activeEmployees: number;
  onLeaveEmployees: number;
  inactiveEmployees: number;
  /** Employees that feed the performance figures below (everyone except inactive staff). */
  assessedEmployees: number;
  averageScore: number | null;
  topPerformer: EmployeeScore | null;
  departments: DepartmentRow[];
  lowPerformers: EmployeeScore[];
  lowAttendance: EmployeeAttendance[];
}

/**
 * All dashboard numbers are derived from API data here, never in the template.
 *
 * Status handling: "active" counts only `Active` staff. Performance figures (average, top
 * performer, watch lists) cover everyone except `Inactive` employees – people on leave are
 * still assessed, people who have left the workforce are not. Department counts include
 * every employee, with the active count shown separately.
 */
export function buildDashboardView(data: WorkforceData): DashboardView {
  const { employees, departments, performance, attendance } = data;
  const assessed = employees.filter((employee) => employee.status !== 'Inactive');

  const departmentCounts = groupByDepartment(employees, departments);
  const largest = Math.max(1, ...departmentCounts.map((department) => department.count));

  return {
    totalEmployees: employees.length,
    activeEmployees: employees.filter((employee) => employee.status === 'Active').length,
    onLeaveEmployees: employees.filter((employee) => employee.status === 'On Leave').length,
    inactiveEmployees: employees.filter((employee) => employee.status === 'Inactive').length,
    assessedEmployees: assessed.length,
    averageScore: calculateAverageLatestScore(assessed, performance),
    topPerformer: findTopPerformer(assessed, performance),
    departments: departmentCounts.map((department) => ({
      ...department,
      barPercent: (department.count / largest) * 100,
    })),
    lowPerformers: getLowPerformers(assessed, performance),
    lowAttendance: getLowAttendanceEmployees(assessed, attendance),
  };
}
