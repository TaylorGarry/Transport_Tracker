import assert from "node:assert/strict";
import test from "node:test";
import { isLegacyAdminRole, normalizeLegacyRole, ROLES } from "../src/constants/access";

test("normalizes legacy admin and super-admin roles", () => {
  assert.equal(normalizeLegacyRole("admin"), ROLES.TRANSPORT_MANAGER);
  assert.equal(normalizeLegacyRole("ADMIN"), ROLES.TRANSPORT_MANAGER);
  assert.equal(normalizeLegacyRole("superAdmin"), ROLES.SUPER_ADMIN);
  assert.equal(normalizeLegacyRole("Super Admin"), ROLES.SUPER_ADMIN);
  assert.equal(normalizeLegacyRole("Transport Manager"), ROLES.TRANSPORT_MANAGER);
  assert.equal(isLegacyAdminRole("ADMIN"), true);
});

test("rejects unsupported legacy roles", () => {
  assert.equal(normalizeLegacyRole("unknown"), null);
  assert.equal(normalizeLegacyRole(undefined), null);
});
