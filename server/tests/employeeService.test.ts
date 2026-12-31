import assert from "node:assert/strict";
import test from "node:test";
import { PERMISSIONS, ROLES } from "../src/constants/access";
import { requirePermission } from "../src/middlewares/auth";
import { ApiError } from "../src/utils/apiError";
import {
  ensureTaskManagerEmployee,
  getTaskManagerEmployeeByIdentifiers,
  getTaskManagerEmployeesByIds,
} from "../src/services/employeeService";

const taskManagerModelModule = require("../src/models/TaskManagerUser") as {
  getTaskManagerUserModel: () => unknown;
};

const withTaskManagerUsers = async (
  users: Array<Record<string, unknown>>,
  callback: () => Promise<void>,
) => {
  const originalGetModel = taskManagerModelModule.getTaskManagerUserModel;
  taskManagerModelModule.getTaskManagerUserModel = (() => ({
    find(filter: Record<string, any>) {
      return {
        select() {
          return this;
        },
        async lean() {
          const allowedTypes = filter.accountType.$in as string[];
          const ids = filter._id.$in as string[];
          return users.filter(
            (user) =>
              ids.includes(String(user._id)) &&
              allowedTypes.includes(String(user.accountType)),
          );
        },
      };
    },
  })) as any;

  try {
    await callback();
  } finally {
    taskManagerModelModule.getTaskManagerUserModel = originalGetModel;
  }
};

test("TaskManager employee lookup returns only allowlisted profile fields", async () => {
  const id = "507f1f77bcf86cd799439011";
  await withTaskManagerUsers(
    [{
      _id: id,
      accountType: "employee",
      isActive: true,
      empId: "EMP001",
      username: "jdoe",
      realName: "John Doe",
      password: "must-not-be-returned",
      passwordHash: "must-not-be-returned",
      employmentType: "experienced",
      emergencyContactNumber: "5550000000",
      docsStatus: "Pending",
      reportingManager: "must-not-be-returned",
      accountDetails: { aadhaarNumber: "must-not-be-returned" },
      bloodGroup: "B+",
    }],
    async () => {
      const employees = await getTaskManagerEmployeesByIds([id]);
      const employee = employees.get(id);

      assert.equal(employee?.name, "John Doe");
      assert.equal(employee?.employeeId, "EMP001");
      assert.equal(employee?.email, undefined);
      assert.equal(employee?.bloodGroup, "B+");
      assert.equal("password" in (employee ?? {}), false);
      assert.equal("passwordHash" in (employee ?? {}), false);
      // employmentType is explicitly included in TASK_MANAGER_EMPLOYEE_PROJECTION
      // and the transport employee DTO; this lookup is an allowlist, not an omission.
      assert.equal(employee?.employmentType, "experienced");
      assert.equal(employee?.emergencyContactNumber, "5550000000");
      assert.equal(employee?.docsStatus, "Pending");
      assert.equal("reportingManager" in (employee ?? {}), false);
      assert.equal("accountDetails" in (employee ?? {}), false);
    },
  );
});

test("TaskManager employee validation rejects inactive employees", async () => {
  const id = "507f1f77bcf86cd799439011";
  await withTaskManagerUsers(
    [{ _id: id, accountType: "employee", isActive: false, username: "jdoe" }],
    async () => {
      await assert.rejects(
        () => ensureTaskManagerEmployee(id),
        (error: unknown) => error instanceof ApiError && error.code === "EMPLOYEE_INACTIVE",
      );
    },
  );
});

test("TaskManager employee validation rejects IDs that are not ObjectIds", async () => {
  await assert.rejects(
    () => ensureTaskManagerEmployee("not-an-object-id"),
    (error: unknown) => error instanceof ApiError && error.code === "INVALID_EMPLOYEE_ID",
  );
});

test("TaskManager employee lookup supports email as an identity fallback", async () => {
  const originalGetModel = taskManagerModelModule.getTaskManagerUserModel;
  const user = {
    _id: "507f1f77bcf86cd799439011",
    accountType: "employee",
    isActive: true,
    personalEmailId: "john@example.com",
    realName: "John Doe",
  };
  taskManagerModelModule.getTaskManagerUserModel = (() => ({
    find(filter: Record<string, any>) {
      return {
        select() {
          return this;
        },
        async lean() {
          const matchesIdentifier = (filter.$or as Array<Record<string, { $in: RegExp[] }>>).some(
            (condition) => {
              const field = Object.keys(condition)[0];
              return condition[field].$in.some((pattern) =>
                pattern.test(String(user[field as keyof typeof user] ?? "")),
              );
            },
          );
          return matchesIdentifier ? [user] : [];
        },
      };
    },
  })) as any;

  try {
    const employee = await getTaskManagerEmployeeByIdentifiers(["john@example.com"]);
    assert.equal(employee.id, user._id);
    assert.equal(employee.personalEmailId, user.personalEmailId);
  } finally {
    taskManagerModelModule.getTaskManagerUserModel = originalGetModel;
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
