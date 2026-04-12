const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const User = require("../models/User");
const Employee = require("../models/Employee");

const toErrorResponse = (message, extra = {}) => ({
  success: false,
  message,
  error: extra.error || message,
  ...extra,
});

const isValidEmail = (value = "") =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());

const normalizeDateString = (value) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d;
};

const getJwtToken = (user) =>
  jwt.sign(
    { userId: user._id.toString(), username: user.username, email: user.email },
    process.env.JWT_SECRET || "dev_secret",
    { expiresIn: "7d" },
  );

const formatDuplicateKeyError = (err) => {
  if (!err || err.code !== 11000) return null;
  const field = Object.keys(err.keyPattern || {})[0] || "field";
  return `${field} already exists`;
};

const validateEmployeePayload = (payload, isUpdate = false) => {
  const errors = [];
  const requiredFields = [
    "first_name",
    "last_name",
    "email",
    "gender",
    "designation",
    "salary",
    "date_of_joining",
    "department",
  ];

  if (!isUpdate) {
    requiredFields.forEach((field) => {
      if (
        payload[field] === undefined ||
        payload[field] === null ||
        payload[field] === ""
      ) {
        errors.push(`${field} is required`);
      }
    });
  }

  if (payload.email !== undefined && !isValidEmail(payload.email)) {
    errors.push("Invalid email format");
  }

  if (
    payload.gender !== undefined &&
    !["Male", "Female", "Other"].includes(payload.gender)
  ) {
    errors.push("gender must be Male, Female, or Other");
  }

  if (payload.salary !== undefined && Number(payload.salary) < 1000) {
    errors.push("salary must be >= 1000");
  }

  if (
    payload.date_of_joining !== undefined &&
    !normalizeDateString(payload.date_of_joining)
  ) {
    errors.push("date_of_joining must be a valid date");
  }

  return errors;
};

const sanitizeEmployeeInput = (input) => {
  const payload = { ...input };

  if (payload.email !== undefined)
    payload.email = payload.email.toLowerCase().trim();
  ["first_name", "last_name", "designation", "department"].forEach((key) => {
    if (payload[key] !== undefined && typeof payload[key] === "string") {
      payload[key] = payload[key].trim();
    }
  });
  if (payload.gender !== undefined && typeof payload.gender === "string") {
    payload.gender = payload.gender.trim();
  }
  if (payload.date_of_joining !== undefined) {
    payload.date_of_joining = normalizeDateString(payload.date_of_joining);
  }
  if (payload.employee_photo !== undefined && payload.employee_photo !== null) {
    payload.employee_photo = String(payload.employee_photo).trim();
  }

  return payload;
};

const unauthorizedPayload = (kind, authError) => {
  const error = authError || "Authorization token is required";

  if (kind === "employee") {
    return toErrorResponse("Unauthorized", { error, employee: null });
  }

  if (kind === "employees") {
    return toErrorResponse("Unauthorized", { error, employees: [] });
  }

  if (kind === "delete") {
    return toErrorResponse("Unauthorized", { error, deletedId: null });
  }

  return toErrorResponse("Unauthorized", { error });
};

const ensureAuthenticated = (context, kind) => {
  if (context?.user) return null;
  return unauthorizedPayload(kind, context?.authError);
};

const resolvers = {
  User: {
    id: (parent) => parent.id || parent._id?.toString() || null,
  },

  Employee: {
    id: (parent) => parent.id || parent._id?.toString() || null,
  },

  Query: {
    hello: () => "GraphQL is working!",

    login: async (_, { usernameOrEmail, password }) => {
      try {
        if (!usernameOrEmail?.trim() || !password) {
          return toErrorResponse("Login failed", {
            error: "usernameOrEmail and password are required",
            token: null,
            user: null,
          });
        }

        const lookup = usernameOrEmail.includes("@")
          ? { email: usernameOrEmail.toLowerCase().trim() }
          : { username: usernameOrEmail.trim() };

        const user = await User.findOne(lookup).select("+password");
        if (!user) {
          return toErrorResponse("Login failed", {
            error: "Invalid credentials",
            token: null,
            user: null,
          });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
          return toErrorResponse("Login failed", {
            error: "Invalid credentials",
            token: null,
            user: null,
          });
        }

        const token = getJwtToken(user);
        const safeUser = user.toObject();
        delete safeUser.password;

        return {
          success: true,
          message: "Login successful",
          token,
          user: safeUser,
          error: null,
        };
      } catch (err) {
        return toErrorResponse("Login failed", {
          error: err.message,
          token: null,
          user: null,
        });
      }
    },

    getAllEmployees: async (_, __, context) => {
      try {
        const authFailure = ensureAuthenticated(context, "employees");
        if (authFailure) return authFailure;

        const employees = await Employee.find().sort({ created_at: -1 });
        return {
          success: true,
          message: "Employees fetched successfully",
          employees,
          error: null,
        };
      } catch (err) {
        return toErrorResponse("Failed to fetch employees", {
          error: err.message,
          employees: [],
        });
      }
    },

    getEmployeeById: async (_, { eid }, context) => {
      try {
        const authFailure = ensureAuthenticated(context, "employee");
        if (authFailure) return authFailure;

        if (!mongoose.Types.ObjectId.isValid(eid)) {
          return toErrorResponse("Failed to fetch employee", {
            error: "Invalid employee id",
            employee: null,
          });
        }

        const employee = await Employee.findById(eid);
        if (!employee) {
          return toErrorResponse("Failed to fetch employee", {
            error: "Employee not found",
            employee: null,
          });
        }

        return {
          success: true,
          message: "Employee fetched successfully",
          employee,
          error: null,
        };
      } catch (err) {
        return toErrorResponse("Failed to fetch employee", {
          error: err.message,
          employee: null,
        });
      }
    },

    searchEmployees: async (_, { designation, department }, context) => {
      try {
        const authFailure = ensureAuthenticated(context, "employees");
        if (authFailure) return authFailure;

        if (!designation && !department) {
          return toErrorResponse("Search failed", {
            error: "Provide designation or department",
            employees: [],
          });
        }

        const filters = [];
        if (designation?.trim()) {
          filters.push({
            designation: { $regex: designation.trim(), $options: "i" },
          });
        }
        if (department?.trim()) {
          filters.push({
            department: { $regex: department.trim(), $options: "i" },
          });
        }

        const employees = await Employee.find({ $or: filters }).sort({
          created_at: -1,
        });

        return {
          success: true,
          message: "Employee search completed",
          employees,
          error: null,
        };
      } catch (err) {
        return toErrorResponse("Search failed", {
          error: err.message,
          employees: [],
        });
      }
    },
  },

  Mutation: {
    signup: async (_, { input }) => {
      try {
        const { username, email, password } = input;

        if (!username?.trim() || !email?.trim() || !password) {
          return toErrorResponse("Signup failed", {
            error: "username, email and password are required",
            token: null,
            user: null,
          });
        }

        if (!isValidEmail(email)) {
          return toErrorResponse("Signup failed", {
            error: "Invalid email format",
            token: null,
            user: null,
          });
        }

        if (password.length < 6) {
          return toErrorResponse("Signup failed", {
            error: "Password must be at least 6 characters",
            token: null,
            user: null,
          });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
          username: username.trim(),
          email: email.toLowerCase().trim(),
          password: hashedPassword,
        });

        return {
          success: true,
          message: "Signup successful",
          token: null,
          user,
          error: null,
        };
      } catch (err) {
        return toErrorResponse("Signup failed", {
          error: formatDuplicateKeyError(err) || err.message,
          token: null,
          user: null,
        });
      }
    },

    addEmployee: async (_, { input }, context) => {
      try {
        const authFailure = ensureAuthenticated(context, "employee");
        if (authFailure) return authFailure;

        const validationErrors = validateEmployeePayload(input);
        if (validationErrors.length) {
          return toErrorResponse("Failed to add employee", {
            error: validationErrors.join(", "),
            employee: null,
          });
        }

        const payload = sanitizeEmployeeInput(input);
        const employee = await Employee.create(payload);

        return {
          success: true,
          message: "Employee added successfully",
          employee,
          error: null,
        };
      } catch (err) {
        return toErrorResponse("Failed to add employee", {
          error: formatDuplicateKeyError(err) || err.message,
          employee: null,
        });
      }
    },

    updateEmployeeById: async (_, { eid, input }, context) => {
      try {
        const authFailure = ensureAuthenticated(context, "employee");
        if (authFailure) return authFailure;

        if (!mongoose.Types.ObjectId.isValid(eid)) {
          return toErrorResponse("Failed to update employee", {
            error: "Invalid employee id",
            employee: null,
          });
        }

        if (!input || Object.keys(input).length === 0) {
          return toErrorResponse("Failed to update employee", {
            error: "At least one field is required for update",
            employee: null,
          });
        }

        const validationErrors = validateEmployeePayload(input, true);
        if (validationErrors.length) {
          return toErrorResponse("Failed to update employee", {
            error: validationErrors.join(", "),
            employee: null,
          });
        }

        const payload = sanitizeEmployeeInput(input);
        const employee = await Employee.findByIdAndUpdate(eid, payload, {
          new: true,
          runValidators: true,
        });

        if (!employee) {
          return toErrorResponse("Failed to update employee", {
            error: "Employee not found",
            employee: null,
          });
        }

        return {
          success: true,
          message: "Employee updated successfully",
          employee,
          error: null,
        };
      } catch (err) {
        return toErrorResponse("Failed to update employee", {
          error: formatDuplicateKeyError(err) || err.message,
          employee: null,
        });
      }
    },

    deleteEmployeeById: async (_, { eid }, context) => {
      try {
        const authFailure = ensureAuthenticated(context, "delete");
        if (authFailure) return authFailure;

        if (!mongoose.Types.ObjectId.isValid(eid)) {
          return toErrorResponse("Failed to delete employee", {
            error: "Invalid employee id",
            deletedId: null,
          });
        }

        const deleted = await Employee.findByIdAndDelete(eid);
        if (!deleted) {
          return toErrorResponse("Failed to delete employee", {
            error: "Employee not found",
            deletedId: null,
          });
        }

        return {
          success: true,
          message: "Employee deleted successfully",
          deletedId: eid,
          error: null,
        };
      } catch (err) {
        return toErrorResponse("Failed to delete employee", {
          error: err.message,
          deletedId: null,
        });
      }
    },
  },
};

module.exports = resolvers;
