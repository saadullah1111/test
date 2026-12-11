import { Employee } from './employee.model';


export interface MonthlyPerformance {
  month: string;
  score: number | null;
  tasksCompleted: number | null;
  tasksPending: number | null;
  lateSubmissions: number | null;
}

export interface AttendanceSummary {
  month: string;
  workingDays: number | null;
  presentDays: number | null;
  lateDays: number | null;
  percentage: number | null;
}

export interface EmployeeScore {
  employee: Employee;
  score: number;
}

export interface EmployeeAttendance {
  employee: Employee;
  percentage: number;
}

export interface DepartmentCount {
  departmentId: number | null;
  departmentName: string;
  count: number;
  activeCount: number;
}

export interface ScoreChange {
  difference: number;
  percentChange: number | null;
}

export interface TaskSummary {
  completed: number;
  pending: number;
  inProgress: number;
  total: number;
}
