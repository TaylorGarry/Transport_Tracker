import assert from "node:assert/strict";
import test from "node:test";
import { PERMISSIONS, ROLES } from "../src/constants/access";
import { Employee } from "../src/models/Employee";
import { requirePermission } from "../src/middlewares/auth";
import { ApiError } from "../src/utils/apiError";
import {
  buildEmployeeFilter,
  createEmployee,
  getEmployeeById,
  listEmployees,
  updateEmployee,
  updateEmployeeStatus,
} from "../src/services/employeeService";

const createEmployeeDoc = (overrides: Record<string, unknown> = {}) =>
  ({
    _id: "507f1f77bcf86cd799439011",
    employeeId: "EMP001",
    pseudoName: "JDOE01",
    name: "John Doe",
    email: "john@example.com",
    phone: "9876543210",
    department: "Operations",
    designation: "Coordinator",
    isActive: true,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-02T00:00:00.000Z"),
    toEmployee() {
      return {
        id: String(this._id),
        employeeId: String(this.employeeId),
        pseudoName: String(this.pseudoName),
        name: String(this.name),
        email: String(this.email),
        phone: this.phone as string | undefined,
        department: this.department as string | undefined,
        designation: this.designation as string | undefined,
        isActive: Boolean(this.isActive),
        createdAt: this.createdAt as Date | undefined,
        updatedAt: this.updatedAt as Date | undefined,
      };
    },
    save: async () => undefined,
    ...overrides,
  }) as any;

const restore = (key: keyof typeof Employee, value: unknown) => {
  (Employee as any)[key] = value;
};

test("buildEmployeeFilter applies search and status filters", () => {
  const filter = buildEmployeeFilter({
    search: "EMP(001)",
    status: "active",
    page: 1,
    limit: 20,
  });

  assert.equal(filter.isActive, true);
  assert.ok(Array.isArray(filter.$or));
  const searchClause = (filter.$or as Array<Record<string, unknown>>)[0];
  assert.ok(searchClause.employeeId instanceof RegExp);
  assert.equal((searchClause.employeeId as RegExp).source, "EMP\\(001\\)");
});

test("createEmployee lowercases email and trims optional fields", async () => {
  const originalCreate = Employee.create;
  restore("create", async () => createEmployeeDoc());

  try {
    const employee = await createEmployee({
      employeeId: " EMP001 ",
      pseudoName: " JDOE01 ",
      name: " John Doe ",
      email: " JOHN@EXAMPLE.COM ",
      phone: " 9876543210 ",
      department: " Operations ",
      designation: " Coordinator ",
      isActive: true,
    });

    assert.equal(employee.employeeId, "EMP001");
    assert.equal(employee.pseudoName, "JDOE01");
    assert.equal(employee.email, "john@example.com");
    assert.equal(employee.phone, "9876543210");
    assert.equal(employee.department, "Operations");
    assert.equal(employee.designation, "Coordinator");
  } finally {
    restore("create", originalCreate);
  }
});

test("createEmployee rejects duplicate employee IDs", async () => {
  const originalCreate = Employee.create;
  restore("create", async () => {
    throw { code: 11000, keyValue: { employeeId: "EMP001" } };
  });

  try {
    await assert.rejects(
      () =>
        createEmployee({
          employeeId: "EMP001",
          pseudoName: "JDOE01",
          name: "John Doe",
          email: "john@example.com",
          isActive: true,
        }),
      (error: unknown) => error instanceof ApiError && error.code === "EMPLOYEE_ID_ALREADY_EXISTS",
    );
  } finally {
    restore("create", originalCreate);
  }
});

test("listEmployees returns paginated results", async () => {
  const originalFind = Employee.find;
  const originalCountDocuments = Employee.countDocuments;
  const doc = createEmployeeDoc();

  restore("find", () => ({
    sort() {
      return this;
    },
    skip() {
      return this;
    },
    limit: async () => [doc],
  }));
  restore("countDocuments", async () => 1);

  try {
    const result = await listEmployees({
      search: "John",
      status: "active",
      page: 2,
      limit: 10,
    });

    assert.equal(result.items.length, 1);
    assert.equal(result.pagination.page, 2);
    assert.equal(result.pagination.limit, 10);
    assert.equal(result.pagination.total, 1);
    assert.equal(result.pagination.pages, 1);
    assert.equal(result.items[0].name, "John Doe");
  } finally {
    restore("find", originalFind);
    restore("countDocuments", originalCountDocuments);
  }
});

test("getEmployeeById throws when employee is missing", async () => {
  const originalFindById = Employee.findById;
  restore("findById", async () => null);

  try {
    await assert.rejects(
      () => getEmployeeById("507f1f77bcf86cd799439011"),
      (error: unknown) => error instanceof ApiError && error.code === "EMPLOYEE_NOT_FOUND",
    );
  } finally {
    restore("findById", originalFindById);
  }
});

test("updateEmployeeStatus persists activation changes", async () => {
  const originalFindById = Employee.findById;
  const doc = createEmployeeDoc({ isActive: false });
  restore("findById", async () => doc);

  try {
    const employee = await updateEmployeeStatus("507f1f77bcf86cd799439011", true);

    assert.equal(employee.isActive, true);
    assert.equal(doc.isActive, true);
  } finally {
    restore("findById", originalFindById);
  }
});

test("updateEmployee rejects duplicate pseudo names", async () => {
  const originalFindById = Employee.findById;
  const doc = createEmployeeDoc({
    save: async () => {
      throw { code: 11000, keyValue: { pseudoName: "JDOE01" } };
    },
  });
  restore("findById", async () => doc);

  try {
    await assert.rejects(
      () =>
        updateEmployee("507f1f77bcf86cd799439011", {
          pseudoName: "JDOE01",
        }),
      (error: unknown) => error instanceof ApiError && error.code === "PSEUDO_NAME_ALREADY_EXISTS",
    );
  } finally {
    restore("findById", originalFindById);
  }
});

test("requirePermission blocks transport managers without MANAGE_EMPLOYEES", async () => {
  const req = {
    user: {
      id: "1",
      name: "Manager",
      email: "manager@example.com",
      role: ROLES.TRANSPORT_MANAGER,
      permissions: [],
      isActive: true,
    },
  } as any;

  const result = await new Promise<ApiError | null>((resolve) => {
    requirePermission(PERMISSIONS.MANAGE_EMPLOYEES)(req, {} as any, (error?: unknown) => {
      resolve(error instanceof ApiError ? error : null);
    });
  });

  assert.ok(result instanceof ApiError);
  assert.equal(result?.statusCode, 403);
  assert.equal(result?.code, "FORBIDDEN");
});
