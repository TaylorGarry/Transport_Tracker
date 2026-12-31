import assert from "node:assert/strict";
import test from "node:test";
import bcrypt from "bcryptjs";
import { ROLES } from "../src/constants/access";
import { Cab } from "../src/models/Cab";
import { User } from "../src/models/User";
import { ApiError } from "../src/utils/apiError";
import {
  createDriver,
  deleteDriver,
  getDriverById,
  listDrivers,
  updateDriver,
  updateDriverStatus,
} from "../src/services/driverService";

const createDriverDoc = (overrides: Record<string, unknown> = {}) =>
  ({
    _id: "507f1f77bcf86cd799439012",
    vehicleNumber: "VH-01-AB-1234",
    name: "Driver One",
    email: "driver@example.com",
    phone: "9999999999",
    role: ROLES.DRIVER,
    permissions: [],
    isActive: true,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-02T00:00:00.000Z"),
    passwordHash: "hash",
    passwordChangedAt: undefined,
    toAuthUser() {
      return {
        id: String(this._id),
        vehicleNumber: this.vehicleNumber as string,
        name: this.name as string,
        email: this.email as string,
        phone: this.phone as string | undefined,
        role: this.role as typeof ROLES.DRIVER,
        permissions: this.permissions as [],
        isActive: Boolean(this.isActive),
        createdAt: this.createdAt as Date | undefined,
        updatedAt: this.updatedAt as Date | undefined,
      };
    },
    save: async () => undefined,
    ...overrides,
  }) as any;

const restore = (key: keyof typeof User, value: unknown) => {
  (User as any)[key] = value;
};
const restoreCab = (key: keyof typeof Cab, value: unknown) => {
  (Cab as any)[key] = value;
};

test("listDrivers returns paginated drivers", { concurrency: false }, async () => {
  const originalFind = User.find;
  const originalCountDocuments = User.countDocuments;
  const originalCabFind = Cab.find;
  const originalCabFindById = Cab.findById;

  const doc = createDriverDoc({ cabId: undefined });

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

  restoreCab("find", () => ({
    select() {
      return this;
    },
    lean: async () => [],
  }));

  restoreCab("findById", () => ({
    select() {
      return this;
    },
    lean: async () => null,
  }));

  try {
    const result = await listDrivers({
      search: "driver",
      status: "active",
      page: 1,
      limit: 10,
    });

    assert.equal(result.items.length, 1);
    assert.equal(result.items[0].name, "Driver One");
    assert.equal(result.pagination.total, 1);
  } finally {
    restore("find", originalFind);
    restore("countDocuments", originalCountDocuments);
    restoreCab("find", originalCabFind);
    restoreCab("findById", originalCabFindById);
  }
});

test("createDriver hashes password and sets driver role", { concurrency: false }, async () => {
  const originalCreate = User.create;
  const originalFindOne = Cab.findOne;
  restoreCab("findOne", async () => ({
    _id: "507f1f77bcf86cd799439013",
    cabNumber: "VH-01-AB-1234",
    isActive: true,
  }));
  restore("create", async (payload: any) =>
    createDriverDoc({
      ...payload,
      passwordHash: await bcrypt.hash(payload.passwordHash ?? "Password1", 12),
    }),
  );

  try {
    const driver = await createDriver({
      cabId: "507f1f77bcf86cd799439013",
      name: "Driver One",
      email: "driver@example.com",
      phone: "9999999999",
      password: "Password1",
      confirmPassword: "Password1",
      isActive: true,
    });

    assert.equal(driver.role, ROLES.DRIVER);
    assert.equal(driver.email, "driver@example.com");
  } finally {
    restore("create", originalCreate);
    restoreCab("findOne", originalFindOne);
  }
});

test("getDriverById rejects non-driver users", { concurrency: false }, async () => {
  const originalFindById = User.findById;
  restore("findById", () => ({
    select: async () =>
      createDriverDoc({
        role: ROLES.EMPLOYEE,
      }),
  }));

  try {
    await assert.rejects(
      () => getDriverById("507f1f77bcf86cd799439012"),
      (error: unknown) => error instanceof ApiError && error.code === "INVALID_ROLE",
    );
  } finally {
    restore("findById", originalFindById);
  }
});

test("updateDriverStatus toggles active state", { concurrency: false }, async () => {
  const originalFindById = User.findById;
  const doc = createDriverDoc({ isActive: false });
  restore("findById", () => ({
    select: async () => doc,
  }));

  try {
    const driver = await updateDriverStatus("507f1f77bcf86cd799439012", true);
    assert.equal(driver.isActive, true);
  } finally {
    restore("findById", originalFindById);
  }
});

test("updateDriver keeps driver role intact", { concurrency: false }, async () => {
  const originalFindById = User.findById;
  const doc = createDriverDoc();
  restore("findById", () => ({
    select: async () => doc,
  }));

  try {
    const driver = await updateDriver("507f1f77bcf86cd799439012", {
      name: "Driver Updated",
      password: "Password2",
      confirmPassword: "Password2",
    });

    assert.equal(driver.name, "Driver Updated");
    assert.equal(driver.role, ROLES.DRIVER);
  } finally {
    restore("findById", originalFindById);
  }
});

test("deleteDriver removes the record", { concurrency: false }, async () => {
  const originalFindById = User.findById;
  let deleted = false;
  restore("findById", () => ({
    select: async () => ({
      ...createDriverDoc(),
      deleteOne: async () => {
        deleted = true;
      },
    }),
  }));

  try {
    await deleteDriver("507f1f77bcf86cd799439012");
    assert.equal(deleted, true);
  } finally {
    restore("findById", originalFindById);
  }
});
