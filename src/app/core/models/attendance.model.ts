export interface Attendance {
  id: number;
  employeeId: number;
  month: string; //Month in `yyyy-MM` format.
  workingDays: number;
  presentDays: number;
  lateDays: number;
  attendancePercentage: number;
}
