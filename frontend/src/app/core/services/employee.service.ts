import { inject, Injectable } from '@angular/core';
import { Apollo, gql } from 'apollo-angular';
import { map, Observable } from 'rxjs';

import {
  DeleteEmployeePayload,
  Employee,
  EmployeeFormValue,
  EmployeeListPayload,
  EmployeePayload
} from '../models/employee.models';

const EMPLOYEE_FIELDS = gql`
  fragment EmployeeFields on Employee {
    id
    first_name
    last_name
    email
    gender
    designation
    salary
    date_of_joining
    department
    employee_photo
    created_at
    updated_at
  }
`;

const GET_ALL_EMPLOYEES_QUERY = gql`
  query GetAllEmployees {
    getAllEmployees {
      success
      message
      error
      employees {
        ...EmployeeFields
      }
    }
  }
  ${EMPLOYEE_FIELDS}
`;

const SEARCH_EMPLOYEES_QUERY = gql`
  query SearchEmployees($designation: String, $department: String) {
    searchEmployees(designation: $designation, department: $department) {
      success
      message
      error
      employees {
        ...EmployeeFields
      }
    }
  }
  ${EMPLOYEE_FIELDS}
`;

const GET_EMPLOYEE_BY_ID_QUERY = gql`
  query GetEmployeeById($eid: ID!) {
    getEmployeeById(eid: $eid) {
      success
      message
      error
      employee {
        ...EmployeeFields
      }
    }
  }
  ${EMPLOYEE_FIELDS}
`;

const ADD_EMPLOYEE_MUTATION = gql`
  mutation AddEmployee($input: AddEmployeeInput!) {
    addEmployee(input: $input) {
      success
      message
      error
      employee {
        ...EmployeeFields
      }
    }
  }
  ${EMPLOYEE_FIELDS}
`;

const UPDATE_EMPLOYEE_MUTATION = gql`
  mutation UpdateEmployeeById($eid: ID!, $input: UpdateEmployeeInput!) {
    updateEmployeeById(eid: $eid, input: $input) {
      success
      message
      error
      employee {
        ...EmployeeFields
      }
    }
  }
  ${EMPLOYEE_FIELDS}
`;

const DELETE_EMPLOYEE_MUTATION = gql`
  mutation DeleteEmployeeById($eid: ID!) {
    deleteEmployeeById(eid: $eid) {
      success
      message
      error
      deletedId
    }
  }
`;

@Injectable({
  providedIn: 'root'
})
export class EmployeeService {
  private readonly apollo = inject(Apollo);

  getEmployees(filters?: { designation?: string; department?: string }): Observable<Employee[]> {
    const designation = filters?.designation?.trim() || undefined;
    const department = filters?.department?.trim() || undefined;
    const shouldSearch = Boolean(designation || department);

    return this.apollo
      .query<{ getAllEmployees: EmployeeListPayload; searchEmployees: EmployeeListPayload }>({
        query: shouldSearch ? SEARCH_EMPLOYEES_QUERY : GET_ALL_EMPLOYEES_QUERY,
        variables: shouldSearch ? { designation, department } : undefined,
        fetchPolicy: 'no-cache'
      })
      .pipe(
        map(({ data }) => {
          const payload = shouldSearch ? data?.searchEmployees : data?.getAllEmployees;

          if (!payload || !payload.success) {
            throw new Error(payload?.error || payload?.message || 'Unable to fetch employees');
          }

          return payload.employees;
        })
      );
  }

  getEmployeeById(eid: string): Observable<Employee> {
    return this.apollo
      .query<{ getEmployeeById: EmployeePayload }>({
        query: GET_EMPLOYEE_BY_ID_QUERY,
        variables: { eid },
        fetchPolicy: 'no-cache'
      })
      .pipe(
        map(({ data }) => {
          const payload = data?.getEmployeeById;

          if (!payload || !payload.success || !payload.employee) {
            throw new Error(payload?.error || payload?.message || 'Unable to fetch employee');
          }

          return payload.employee;
        })
      );
  }

  addEmployee(input: EmployeeFormValue): Observable<Employee> {
    return this.apollo
      .mutate<{ addEmployee: EmployeePayload }>({
        mutation: ADD_EMPLOYEE_MUTATION,
        variables: { input }
      })
      .pipe(
        map(({ data }) => {
          const payload = data?.addEmployee;

          if (!payload?.success || !payload.employee) {
            throw new Error(payload?.error || payload?.message || 'Unable to add employee');
          }

          return payload.employee;
        })
      );
  }

  updateEmployee(eid: string, input: EmployeeFormValue): Observable<Employee> {
    return this.apollo
      .mutate<{ updateEmployeeById: EmployeePayload }>({
        mutation: UPDATE_EMPLOYEE_MUTATION,
        variables: { eid, input }
      })
      .pipe(
        map(({ data }) => {
          const payload = data?.updateEmployeeById;

          if (!payload?.success || !payload.employee) {
            throw new Error(payload?.error || payload?.message || 'Unable to update employee');
          }

          return payload.employee;
        })
      );
  }

  deleteEmployee(eid: string): Observable<string> {
    return this.apollo
      .mutate<{ deleteEmployeeById: DeleteEmployeePayload }>({
        mutation: DELETE_EMPLOYEE_MUTATION,
        variables: { eid }
      })
      .pipe(
        map(({ data }) => {
          const payload = data?.deleteEmployeeById;

          if (!payload?.success || !payload.deletedId) {
            throw new Error(payload?.error || payload?.message || 'Unable to delete employee');
          }

          return payload.deletedId;
        })
      );
  }
}
