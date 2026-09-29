import assert from "node:assert/strict";
import test from "node:test";
import { Cab } from "../src/models/Cab";
import { Employee } from "../src/models/Employee";
import { EmployeeAssignment } from "../src/models/EmployeeAssignment";
import { TransportRoute } from "../src/models/TransportRoute";
import { ApiError } from "../src/utils/apiError";
import {
  buildCabFilter,
  createCab,
} from "../src/services/cabService";
import {
  buildRouteFilter,
  createRoute,
} from "../src/services/routeService";
import {
  createAssignment,
} from "../src/services/assignmentService";
import { bulkRosterAssignmentSchema } from "../src/validators/rosterAssignmentSchemas";

const createThenable = <T>(value: T) => {
  const chain: any = {
    populate() {
      return chain;
    },
    sort() {
      return chain;
    },
    where() {
      return chain;
    },
    then(resolve: (value: T) => unknown) {
      return resolve(value);
    },
  };
  return chain;
};

const createCabDoc = (overrides: Record<string, unknown> = {}) =>
  ({
    _id: "cab-1",
    cabNumber: "CAB-101",
    registrationNumber: "REG-101",
    capacity: 4,
    isActive: true,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-02T00:00:00.000Z"),
    toCab() {
      return {
        id: String(this._id),
        cabNumber: String(this.cabNumber),
        registrationNumber: String(this.registrationNumber),
        capacity: Number(this.capacity),
        isActive: Boolean(this.isActive),
        createdAt: this.createdAt as Date | undefined,
        updatedAt: this.updatedAt as Date | undefined,
      };
    },
    save: async () => undefined,
    ...overrides,
  }) as any;

const createRouteDoc = (overrides: Record<string, unknown> = {}) =>
  ({
    _id: "route-1",
    routeName: "Route A",
    routeCode: "RA-01",
    pickupLocations: ["Stop 1", "Stop 2"],
    dropLocation: "Campus",
    isActive: true,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-02T00:00:00.000Z"),
    toTransportRoute() {
      return {
        id: String(this._id),
        routeName: String(this.routeName),
        routeCode: String(this.routeCode),
        pickupLocations: this.pickupLocations as string[],
        dropLocation: String(this.dropLocation),
        isActive: Boolean(this.isActive),
        createdAt: this.createdAt as Date | undefined,
        updatedAt: this.updatedAt as Date | undefined,
      };
    },
    save: async () => undefined,
    ...overrides,
  }) as any;

const createEmployeeDoc = (overrides: Record<string, unknown> = {}) =>
  ({
    _id: "emp-1",
    employeeId: "EMP001",
    pseudoName: "JDOE01",
    name: "John Doe",
    email: "john@example.com",
    phone: "9999999999",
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

const createAssignmentDoc = (overrides: Record<string, unknown> = {}) =>
  ({
    _id: "assignment-1",
    employee: createEmployeeDoc(),
    route: createRouteDoc(),
    cab: createCabDoc(),
    isActive: true,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-02T00:00:00.000Z"),
    save: async () => undefined,
    deleteOne: async () => undefined,
    populate() {
      return this;
    },
    ...overrides,
  }) as any;

const restore = (target: object, key: string, value: unknown) => {
  (target as any)[key] = value;
};

test("buildCabFilter applies search and status filters", () => {
  const filter = buildCabFilter({
    search: "CAB(101)",
    status: "active",
    page: 1,
    limit: 20,
  });

  assert.equal(filter.isActive, true);
  assert.ok(Array.isArray(filter.$or));
  const searchClause = (filter.$or as Array<Record<string, unknown>>)[0];
  assert.ok(searchClause.cabNumber instanceof RegExp);
  assert.equal((searchClause.cabNumber as RegExp).source, "CAB\\(101\\)");
});

test("createCab trims fields and returns the record", async () => {
  const originalCreate = Cab.create;
  restore(Cab, "create", async () => createCabDoc());

  try {
    const cab = await createCab({
      cabNumber: " CAB-101 ",
      registrationNumber: " REG-101 ",
      capacity: 4,
      isActive: true,
    });

    assert.equal(cab.cabNumber, "CAB-101");
    assert.equal(cab.registrationNumber, "REG-101");
    assert.equal(cab.capacity, 4);
  } finally {
    restore(Cab, "create", originalCreate);
  }
});

test("createCab rejects duplicate cab numbers", async () => {
  const originalCreate = Cab.create;
  restore(Cab, "create", async () => {
    throw { code: 11000, keyValue: { cabNumber: "CAB-101" } };
  });

  try {
    await assert.rejects(
      () =>
        createCab({
          cabNumber: "CAB-101",
          registrationNumber: "REG-101",
          capacity: 4,
          isActive: true,
        }),
      (error: unknown) => error instanceof ApiError && error.code === "CAB_NUMBER_ALREADY_EXISTS",
    );
  } finally {
    restore(Cab, "create", originalCreate);
  }
});

test("buildRouteFilter applies search and status filters", () => {
  const filter = buildRouteFilter({
    search: "Route A",
    status: "inactive",
    page: 1,
    limit: 20,
  });

  assert.equal(filter.isActive, false);
  assert.ok(Array.isArray(filter.$or));
});

test("createRoute trims and stores pickup locations", async () => {
  const originalCreate = TransportRoute.create;
  restore(TransportRoute, "create", async () => createRouteDoc());

  try {
    const route = await createRoute({
      routeName: " Route A ",
      routeCode: " RA-01 ",
      pickupLocations: [" Stop 1 ", " Stop 2 "],
      dropLocation: " Campus ",
      isActive: true,
    });

    assert.equal(route.routeName, "Route A");
    assert.deepEqual(route.pickupLocations, ["Stop 1", "Stop 2"]);
  } finally {
    restore(TransportRoute, "create", originalCreate);
  }
});

test("createAssignment blocks cab capacity overflow", async () => {
  const originalEmployeeFindById = Employee.findById;
  const originalRouteFindById = TransportRoute.findById;
  const originalCabFindById = Cab.findById;
  const originalAssignmentFind = EmployeeAssignment.find;
  const originalAssignmentCreate = EmployeeAssignment.create;

  restore(Employee, "findById", async () => createEmployeeDoc());
  restore(TransportRoute, "findById", async () => createRouteDoc());
  restore(Cab, "findById", async () => createCabDoc({ capacity: 1 }));
  restore(EmployeeAssignment, "find", () => createThenable([createAssignmentDoc()]));
  restore(EmployeeAssignment, "create", async () => createAssignmentDoc());

  try {
    await assert.rejects(
      () =>
        createAssignment({
          employeeId: "emp-1",
          routeId: "route-1",
          cabId: "cab-1",
          isActive: true,
        }),
      (error: unknown) => error instanceof ApiError && error.code === "CAB_CAPACITY_EXCEEDED",
    );
  } finally {
    restore(Employee, "findById", originalEmployeeFindById);
    restore(TransportRoute, "findById", originalRouteFindById);
    restore(Cab, "findById", originalCabFindById);
    restore(EmployeeAssignment, "find", originalAssignmentFind);
    restore(EmployeeAssignment, "create", originalAssignmentCreate);
  }
});

test("createAssignment rejects duplicate employee assignments", async () => {
  const originalEmployeeFindById = Employee.findById;
  const originalRouteFindById = TransportRoute.findById;
  const originalCabFindById = Cab.findById;
  const originalAssignmentFind = EmployeeAssignment.find;
  const originalAssignmentCreate = EmployeeAssignment.create;
  const originalAssignmentFindById = EmployeeAssignment.findById;

  restore(Employee, "findById", async () => createEmployeeDoc());
  restore(TransportRoute, "findById", async () => createRouteDoc());
  restore(Cab, "findById", async () => createCabDoc({ capacity: 4 }));
  restore(EmployeeAssignment, "find", () => createThenable([]));
  restore(EmployeeAssignment, "create", async () => {
    throw { code: 11000, keyValue: { employee: "emp-1" } };
  });
  restore(EmployeeAssignment, "findById", async () => createAssignmentDoc());

  try {
    await assert.rejects(
      () =>
        createAssignment({
          employeeId: "emp-1",
          routeId: "route-1",
          cabId: "cab-1",
          isActive: true,
        }),
      (error: unknown) => error instanceof ApiError && error.code === "EMPLOYEE_ALREADY_ASSIGNED",
    );
  } finally {
    restore(Employee, "findById", originalEmployeeFindById);
    restore(TransportRoute, "findById", originalRouteFindById);
    restore(Cab, "findById", originalCabFindById);
    restore(EmployeeAssignment, "find", originalAssignmentFind);
    restore(EmployeeAssignment, "create", originalAssignmentCreate);
    restore(EmployeeAssignment, "findById", originalAssignmentFindById);
  }
});

test("bulk roster assignment schema accepts per-employee pickup locations", () => {
  const parsed = bulkRosterAssignmentSchema.parse({
    rosterId: "roster-1",
    rosterDate: "2026-01-01",
    employeeAssignments: [
      { employeeId: " emp-1 ", pickupLocation: " Stop 1 " },
      { employeeId: " emp-2 ", pickupLocation: " Stop 2 " },
    ],
    driverId: "driver-1",
    cabId: "cab-1",
    routeId: "route-1",
    shiftId: "shift-1",
    pickupDateTime: "2026-01-01T08:00:00.000Z",
    dropLocation: " Campus ",
    dropDateTime: "2026-01-01T09:00:00.000Z",
    status: "ASSIGNED",
  });

  assert.equal(parsed.employeeAssignments?.[0]?.employeeId, "emp-1");
  assert.equal(parsed.employeeAssignments?.[0]?.pickupLocation, "Stop 1");
  assert.equal(parsed.employeeAssignments?.[1]?.pickupLocation, "Stop 2");
  assert.equal(parsed.pickupLocation, undefined);
});
