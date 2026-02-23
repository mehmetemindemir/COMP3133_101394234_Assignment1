const { gql } = require("apollo-server-express");

const typeDefs = gql`
  type User {
    id: ID!
    username: String!
    email: String!
    created_at: String
    updated_at: String
  }

  type Employee {
    id: ID!
    first_name: String!
    last_name: String!
    email: String!
    gender: String!
    designation: String!
    salary: Float!
    date_of_joining: String!
    department: String!
    employee_photo: String
    created_at: String
    updated_at: String
  }

  type AuthResponse {
    success: Boolean!
    message: String!
    token: String
    user: User
    error: String
  }

  type EmployeeResponse {
    success: Boolean!
    message: String!
    employee: Employee
    error: String
  }

  type EmployeeListResponse {
    success: Boolean!
    message: String!
    employees: [Employee!]!
    error: String
  }

  type DeleteEmployeeResponse {
    success: Boolean!
    message: String!
    deletedId: ID
    error: String
  }

  input SignupInput {
    username: String!
    email: String!
    password: String!
  }

  input AddEmployeeInput {
    first_name: String!
    last_name: String!
    email: String!
    gender: String!
    designation: String!
    salary: Float!
    date_of_joining: String!
    department: String!
    employee_photo: String
  }

  input UpdateEmployeeInput {
    first_name: String
    last_name: String
    email: String
    gender: String
    designation: String
    salary: Float
    date_of_joining: String
    department: String
    employee_photo: String
  }

  type Query {
    hello: String
    login(usernameOrEmail: String!, password: String!): AuthResponse!
    getAllEmployees: EmployeeListResponse!
    getEmployeeById(eid: ID!): EmployeeResponse!
    searchEmployees(
      designation: String
      department: String
    ): EmployeeListResponse!
  }

  type Mutation {
    signup(input: SignupInput!): AuthResponse!
    addEmployee(input: AddEmployeeInput!): EmployeeResponse!
    updateEmployeeById(eid: ID!, input: UpdateEmployeeInput!): EmployeeResponse!
    deleteEmployeeById(eid: ID!): DeleteEmployeeResponse!
  }
`;

module.exports = typeDefs;
