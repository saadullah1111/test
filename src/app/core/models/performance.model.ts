/** One monthly performance record exactly as returned by `GET /performance`. */
export interface Performance {
  id: number;
  employeeId: number;
  month: string; //Month in `yyyy-MM` format.
  score: number;
  tasksCompleted: number;
  tasksPending: number;
  lateSubmissions: number;
}
