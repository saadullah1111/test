export type TaskStatus = 'Completed' | 'In Progress' | 'Pending';
export type TaskPriority = 'High' | 'Medium' | 'Low';

export interface Task {
  id: number;
  employeeId: number;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string; //ISO date (yyyy-MM-dd).
}
