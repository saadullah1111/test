export type EmployeeStatus = 'Active' | 'Inactive' | 'On Leave';

export interface Employee {
  id: number;
  employeeCode: string;
  name: string;
  email: string;
  departmentId: number;
  designation: string;
  joiningDate: string; //ISO date (yyyy-MM-dd).
  status: EmployeeStatus;
  manager: string;
}
