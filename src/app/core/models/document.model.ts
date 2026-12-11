export interface EmployeeDocument {
  id: number;
  employeeId: number;
  fileName: string;
  fileSize: number; //Size in bytes.
  mimeType: string;
  uploadedAt: string; // ISO 8601 timestamp.
}

export type NewEmployeeDocument = Omit<EmployeeDocument, 'id'>;
