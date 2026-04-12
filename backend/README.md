# COMP3133 Assignment 1 - GraphQL API

## Endpoint

- `POST http://localhost:4000/graphql`

### 1. Signup (Mutation)

```graphql
mutation {
  signup(
    input: { username: "matt", email: "matt@example.com", password: "test123" }
  ) {
    success
    message
    token
    error
    user {
      id
      username
      email
      created_at
      updated_at
    }
  }
}
```

### 2. Login (Query)

Login using `username` or `email`.

```graphql
query {
  login(usernameOrEmail: "matt", password: "test123") {
    success
    message
    token
    error
    user {
      id
      username
      email
    }
  }
}
```

```graphql
query {
  login(usernameOrEmail: "matt@example.com", password: "test123") {
    success
    message
    token
    error
    user {
      id
      username
      email
    }
  }
}
```

### 3. Get All Employees (Query)

```graphql
query {
  getAllEmployees {
    success
    message
    error
    employees {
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
  }
}
```

### 4. Add New Employee (Mutation)

```graphql
mutation {
  addEmployee(
    input: {
      first_name: "matt"
      last_name: "demir"
      email: "matt@email.com"
      gender: "Female"
      designation: "Developer"
      salary: 5500
      date_of_joining: "2024-01-10"
      department: "Engineering"
      employee_photo: ""
    }
  ) {
    success
    message
    error
    employee {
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
  }
}
```

### 5. Search Employee by `eid` (Query)

Replace the `eid` value with a real MongoDB ObjectId.

```graphql
query {
  getEmployeeById(eid: "id here") {
    success
    message
    error
    employee {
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
  }
}
```

### 6. Update Employee by `eid` (Mutation)

You can send only the fields you want to update.

```graphql
mutation {
  updateEmployeeById(
    eid: "id here"
    input: {
      designation: "Senior Developer"
      salary: 7000
      department: "Platform Engineering"
    }
  ) {
    success
    message
    error
    employee {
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
      updated_at
    }
  }
}
```

### 7. Delete Employee by `eid` (Mutation)

```graphql
mutation {
  deleteEmployeeById(eid: "id here") {
    success
    message
    deletedId
    error
  }
}
```

### 8. Search Employee by Designation or Department (Query)

Search by `designation`:

```graphql
query {
  searchEmployees(designation: "developer") {
    success
    message
    error
    employees {
      id
      first_name
      last_name
      designation
      department
      email
    }
  }
}
```

Search by `department`:

```graphql
query {
  searchEmployees(department: "engineering") {
    success
    message
    error
    employees {
      id
      first_name
      last_name
      designation
      department
      email
    }
  }
}
```

Search by designation, department

```graphql
query {
  searchEmployees(designation: "developer", department: "hr") {
    success
    message
    error
    employees {
      id
      first_name
      last_name
      designation
      department
      email
    }
  }
}
```
