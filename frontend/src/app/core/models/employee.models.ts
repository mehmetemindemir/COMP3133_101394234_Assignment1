export interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  gender: 'Male' | 'Female' | 'Other';
  designation: string;
  salary: number;
  date_of_joining: string;
  department: string;
  employee_photo?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface EmployeePayload {
  success: boolean;
  message: string;
  employee?: Employee | null;
  error?: string | null;
}

export interface EmployeeListPayload {
  success: boolean;
  message: string;
  employees: Employee[];
  error?: string | null;
}

export interface DeleteEmployeePayload {
  success: boolean;
  message: string;
  deletedId?: string | null;
  error?: string | null;
}

export interface EmployeeFormValue {
  first_name: string;
  last_name: string;
  email: string;
  gender: string;
  designation: string;
  salary: number;
  date_of_joining: string;
  department: string;
  employee_photo: string;
}
