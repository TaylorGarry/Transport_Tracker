const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const test = require("node:test");
const mongoose = require("mongoose");

const { app } = require("../dist/src/app");
const { connectDatabase } = require("../dist/src/config/database");
const { disconnectTaskManagerDB } = require("../dist/src/config/taskManagerDB");
const { env } = require("../dist/src/config/env");
const { ROLES } = require("../dist/src/constants/access");
const { AuditLog } = require("../dist/src/models/AuditLog");
const { DailyTransportRecord } = require("../dist/src/models/DailyTransportRecord");
const { EmployeeTransportEvent } = require("../dist/src/models/EmployeeTransportEvent");
const { RegisteredDevice } = require("../dist/src/models/RegisteredDevice");
const { RosterAssignment } = require("../dist/src/models/RosterAssignment");
const { TransportQrToken } = require("../dist/src/models/TransportQrToken");
const { TripLocationPoint } = require("../dist/src/models/TripLocationPoint");
const { TripRecord } = require("../dist/src/models/TripRecord");
const { TripTrackingSummary } = require("../dist/src/models/TripTrackingSummary");
const { User } = require("../dist/src/models/User");
const { WeeklyRoster } = require("../dist/src/models/WeeklyRoster");
const { matchGpsTraceWithValhalla, recoverPendingTripRouteFinalizations } = require("../dist/src/services/tripRouteFinalizationService");
const { signAccessToken } = require("../dist/src/utils/token");

const databaseName = new URL(env.mongoUri).pathname.slice(1).split("?")[0];
if (!/^transport_tracker_it_[a-z0-9_]+$/i.test(databaseName)) {
  throw new Error("Trip workflow integration tests require a disposable database named transport_tracker_it_<run>.");
}
if (!/^transport_manager_it_[a-z0-9_]+$/i.test(new URL(env.taskManagerMongoUri).pathname.slice(1).split("?")[0])) {
  throw new Error("Trip workflow integration tests require a disposable TaskManager database named transport_manager_it_<run>.");
}

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const objectId = () => new mongoose.Types.ObjectId();
const fixtureAssignmentIds = [];
const fixtureRosterIds = [];
const fixtureTripIds = [];

const waitForSummary = async (tripId, predicate, description) => {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    const summary = await TripTrackingSummary.findOne({ tripId }).lean();
    if (summary && predicate(summary)) return summary;
    await sleep(100);
  }
  throw new Error(`Timed out waiting for ${description}.`);
};

test("authenticated driver trip start, GPS, QR, endTrip, and Valhalla finalization", async (t) => {
  const realFetch = global.fetch;
  global.fetch = (resource, init) => String(resource).startsWith("https://nominatim.openstreetmap.org/")
    ? Promise.resolve(new Response(JSON.stringify({ display_name: "Integration fixture" }), { status: 200, headers: { "content-type": "application/json" } }))
    : realFetch(resource, init);
  await connectDatabase();
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.once("listening", resolve);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const createdUserIds = [];
  const createdDeviceIds = [];
  const originalValhallaBaseUrl = env.valhallaBaseUrl;

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    global.fetch = realFetch;
    env.valhallaBaseUrl = originalValhallaBaseUrl;
    if (fixtureTripIds.length) {
      await Promise.all([
        TripLocationPoint.deleteMany({ tripId: { $in: fixtureTripIds } }),
        TripTrackingSummary.deleteMany({ tripId: { $in: fixtureTripIds } }),
        TripRecord.deleteMany({ _id: { $in: fixtureTripIds } }),
        AuditLog.deleteMany({ entityId: { $in: [...fixtureTripIds, ...fixtureAssignmentIds] } }),
      ]);
    }
    if (fixtureAssignmentIds.length) {
      await Promise.all([
        TransportQrToken.deleteMany({ assignmentId: { $in: fixtureAssignmentIds } }),
        EmployeeTransportEvent.deleteMany({ assignmentId: { $in: fixtureAssignmentIds } }),
        RosterAssignment.deleteMany({ _id: { $in: fixtureAssignmentIds } }),
      ]);
    }
    if (fixtureRosterIds.length) {
      await WeeklyRoster.deleteMany({ _id: { $in: fixtureRosterIds } });
      await DailyTransportRecord.deleteMany({ rosterId: { $in: fixtureRosterIds } });
    }
    if (createdDeviceIds.length) await RegisteredDevice.deleteMany({ deviceId: { $in: createdDeviceIds } });
    if (createdUserIds.length) await User.deleteMany({ _id: { $in: createdUserIds } });
    await mongoose.disconnect();
    await disconnectTaskManagerDB();
  });

  const driver = await User.create({
    name: "Valhalla Integration Driver",
    email: `valhalla-it-${crypto.randomUUID()}@example.test`,
    passwordHash: "integration-only-not-used-for-authentication",
    role: ROLES.DRIVER,
    permissions: [],
    isActive: true,
  });
  createdUserIds.push(driver._id);

  const { publicKey, privateKey } = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const deviceId = `valhalla-it-${crypto.randomUUID()}`;
  createdDeviceIds.push(deviceId);
  await RegisteredDevice.create({
    accountId: String(driver._id),
    accountSource: "transport",
    deviceId,
    publicKey: publicKey.export({ format: "pem", type: "spki" }).toString(),
    status: "active",
    registeredAt: new Date(),
    registrationSource: "self",
    registrationVersion: 1,
  });
  const accessToken = signAccessToken({ userId: String(driver._id), role: ROLES.DRIVER, deviceId, deviceVersion: 1 });

  const request = async (path, body) => {
    const timestamp = String(Date.now());
    const nonce = crypto.randomUUID();
    const message = `POST\n${path}\n${timestamp}\n${nonce}\n${accessToken}`;
    const signature = crypto.sign("sha256", Buffer.from(message), { key: privateKey, dsaEncoding: "ieee-p1363" }).toString("base64url");
    const response = await fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${accessToken}`,
        "content-type": "application/json",
        "x-device-id": deviceId,
        "x-device-timestamp": timestamp,
        "x-device-nonce": nonce,
        "x-device-signature": signature,
      },
      body: JSON.stringify(body),
    });
    return { response, body: await response.json() };
  };

  const makeGroup = async (suffix) => {
    const now = new Date();
    const rosterDate = new Date(now);
    rosterDate.setHours(12, 0, 0, 0);
    const shiftId = objectId();
    const cabId = objectId();
    const routeId = objectId();
    const roster = await WeeklyRoster.create({
      weekStartDate: new Date(rosterDate.getTime() - 3 * 86_400_000),
      weekEndDate: new Date(rosterDate.getTime() + 4 * 86_400_000),
      status: "PUBLISHED",
      createdBy: objectId(),
    });
    fixtureRosterIds.push(roster._id);
    const assignment = await RosterAssignment.create({
      rosterId: roster._id,
      rosterDate,
      employeeId: objectId(),
      driverId: driver._id,
      cabId,
      routeId,
      shiftId,
      pickupLocation: `Audit pickup ${suffix}`,
      shiftStartDateTime: new Date(now.getTime() - 60 * 60_000),
      shiftEndDateTime: new Date(now.getTime() + 8 * 60 * 60_000),
      pickupDateTime: now,
      dropLocation: `Audit drop ${suffix}`,
      dropDateTime: new Date(now.getTime() + 60 * 60_000),
      rosterStatus: "P",
      rosterStatusImported: true,
      transportStatus: "PENDING",
      pickupStatus: "NOT_STARTED",
      dropStatus: "NOT_STARTED",
      pickupOtpStatus: "NOT_REQUIRED",
      dropOtpStatus: "NOT_REQUIRED",
      calledInformed: false,
      status: "ASSIGNED",
    });
    fixtureAssignmentIds.push(assignment._id);
    return { rosterDate, shiftId, cabId, routeId, assignment };
  };

  const first = await makeGroup("success");
  const tripBody = {
    rosterDate: first.rosterDate.toISOString(),
    shiftId: String(first.shiftId),
    cabId: String(first.cabId),
    routeId: String(first.routeId),
    tripType: "PICKUP",
  };
  const started = await request("/api/transport/driver/trips/start", tripBody);
  assert.equal(started.response.status, 201, JSON.stringify(started.body));
  const tripId = started.body.data.trip._id;
  fixtureTripIds.push(new mongoose.Types.ObjectId(tripId));

  const routeSeed = await matchGpsTraceWithValhalla([
    { latitude: 28.6129, longitude: 77.2295, accuracy: 10, recordedAt: new Date(Date.now() - 180_000) },
    { latitude: 28.6215, longitude: 77.2235, accuracy: 12, recordedAt: new Date(Date.now() - 120_000) },
    { latitude: 28.6304, longitude: 77.2177, accuracy: 11, recordedAt: new Date(Date.now() - 60_000) },
  ]);
  const line = routeSeed.segments[0];
  assert.ok(line?.length > 20, "Valhalla must return a road shape for the integration fixture.");
  const gpsBase = Math.max(Date.now() + 2_000, new Date(started.body.data.trip.startTimestamp).getTime() + 2_000);
  const gpsPoints = [0, 3, 6, 9, 12].map((index, sample) => ({
    longitude: line[index][0],
    latitude: line[index][1],
    accuracy: 8,
    recordedAt: new Date(gpsBase + sample * 10_000),
  }));
  const matchCheck = await matchGpsTraceWithValhalla(gpsPoints.map((point) => ({ ...point, recordedAt: point.recordedAt })));
  assert.equal(matchCheck.unmatchedPointCount, 0, "Valhalla route points should produce a complete route fixture.");

  let lastLocation;
  for (let index = 0; index < gpsPoints.length; index += 1) {
    const point = gpsPoints[index];
    const eventId = `it-${crypto.randomUUID()}-${index}`;
    const result = await request("/api/transport/driver/location", {
      ...tripBody,
      latitude: point.latitude,
      longitude: point.longitude,
      accuracy: point.accuracy,
      recordedAt: point.recordedAt.toISOString(),
      eventId,
      platform: "web",
    });
    assert.equal(result.response.status, 200, `GPS sample ${index}: ${JSON.stringify(result.body)}`);
    assert.equal(result.body.data.pointType, index === 0 ? "TRIP_START" : "LOCATION");
    if (index === gpsPoints.length - 1) lastLocation = { point, eventId };
  }
  const duplicateLocation = await request("/api/transport/driver/location", {
    ...tripBody,
    latitude: lastLocation.point.latitude,
    longitude: lastLocation.point.longitude,
    accuracy: lastLocation.point.accuracy,
    recordedAt: lastLocation.point.recordedAt.toISOString(),
    eventId: lastLocation.eventId,
    platform: "web",
  });
  assert.equal(duplicateLocation.response.status, 200);
  assert.equal(duplicateLocation.body.data.duplicate, true);
  assert.equal(await TripLocationPoint.countDocuments({ tripId, pointType: { $in: ["TRIP_START", "LOCATION"] } }), 5);

  const qrToken = crypto.randomBytes(24).toString("base64url");
  const jti = crypto.createHash("sha256").update(qrToken).digest("hex");
  await TransportQrToken.create({
    jti,
    assignmentId: first.assignment._id,
    employeeId: first.assignment.employeeId,
    driverId: driver._id,
    employeeName: "Valhalla Integration Employee",
    stage: "START_PICKUP",
    employeeLocation: { latitude: 28.6129, longitude: 77.2295, accuracy: 8, timestamp: new Date(), locationText: "Integration fixture" },
    expiresAt: new Date(Date.now() + 5 * 60_000),
  });
  const qrBody = { token: qrToken, location: { latitude: lastLocation.point.latitude, longitude: lastLocation.point.longitude, accuracy: 8 } };
  const scanned = await request("/api/transport/driver/qr/scan", qrBody);
  assert.equal(scanned.response.status, 200, JSON.stringify(scanned.body));
  const duplicateScan = await request("/api/transport/driver/qr/scan", qrBody);
  assert.equal(duplicateScan.response.status, 400);
  assert.equal(await TripLocationPoint.countDocuments({ tripId, pointType: "QR_SCAN" }), 1);

  const ended = await request("/api/transport/driver/trips/end", tripBody);
  assert.equal(ended.response.status, 200, JSON.stringify(ended.body));
  assert.equal(ended.body.data.trip.status, "COMPLETED");
  const summary = await waitForSummary(fixtureTripIds[0], (item) => item.trackingStatus === "completed", "successful route finalization");
  assert.equal(summary.routeStatus, "matched");
  assert.equal(summary.routeSource, "valhalla_trace_attributes");
  assert.ok(summary.finalPath?.coordinates?.length >= 2);
  assert.equal(summary.qrMarkers.length, 1);
  const rawDeleteDeadline = Date.now() + 5_000;
  while (Date.now() < rawDeleteDeadline && await TripLocationPoint.countDocuments({ tripId, pointType: { $in: ["TRIP_START", "LOCATION"] } })) await sleep(100);
  assert.equal(await TripLocationPoint.countDocuments({ tripId, pointType: { $in: ["TRIP_START", "LOCATION"] } }), 0, "verified route persistence must precede raw GPS deletion");
  assert.equal(await TripLocationPoint.countDocuments({ tripId, pointType: "QR_SCAN" }), 1);

  const second = await makeGroup("unmatched");
  const secondTripBody = {
    rosterDate: second.rosterDate.toISOString(),
    shiftId: String(second.shiftId),
    cabId: String(second.cabId),
    routeId: String(second.routeId),
    tripType: "PICKUP",
  };
  const secondStarted = await request("/api/transport/driver/trips/start", secondTripBody);
  assert.equal(secondStarted.response.status, 201, JSON.stringify(secondStarted.body));
  const secondTripId = secondStarted.body.data.trip._id;
  fixtureTripIds.push(new mongoose.Types.ObjectId(secondTripId));
  for (const [index, point] of [{ latitude: 0, longitude: 0 }, { latitude: 0.01, longitude: 0.01 }].entries()) {
    const result = await request("/api/transport/driver/location", {
      ...secondTripBody,
      ...point,
      accuracy: 8,
      recordedAt: new Date(Date.now() + index * 10_000).toISOString(),
      eventId: `it-unmatched-${crypto.randomUUID()}-${index}`,
      platform: "web",
    });
    assert.equal(result.response.status, 200, JSON.stringify(result.body));
  }
  const secondQrToken = crypto.randomBytes(24).toString("base64url");
  await TransportQrToken.create({
    jti: crypto.createHash("sha256").update(secondQrToken).digest("hex"),
    assignmentId: second.assignment._id,
    employeeId: second.assignment.employeeId,
    driverId: driver._id,
    employeeName: "Valhalla Integration Employee",
    stage: "START_PICKUP",
    employeeLocation: { latitude: 0, longitude: 0, accuracy: 8, timestamp: new Date(), locationText: "Integration fixture" },
    expiresAt: new Date(Date.now() + 5 * 60_000),
  });
  const secondScanned = await request("/api/transport/driver/qr/scan", {
    token: secondQrToken,
    location: { latitude: 0, longitude: 0, accuracy: 8 },
  });
  assert.equal(secondScanned.response.status, 200, JSON.stringify(secondScanned.body));
  const secondEnded = await request("/api/transport/driver/trips/end", secondTripBody);
  assert.equal(secondEnded.response.status, 200, JSON.stringify(secondEnded.body));
  const incomplete = await waitForSummary(fixtureTripIds[1], (item) => item.trackingStatus === "retry_pending" && item.routeStatus === "failed", "incomplete route finalization");
  assert.ok(incomplete.finalizationError);
  assert.equal(incomplete.qrMarkers.length, 1);
  assert.equal(await TripLocationPoint.countDocuments({ tripId: secondTripId, pointType: { $in: ["TRIP_START", "LOCATION"] } }), 2);
  assert.equal(await TripLocationPoint.countDocuments({ tripId: secondTripId, pointType: "QR_SCAN" }), 1);

  const duplicateEnd = await request("/api/transport/driver/trips/end", secondTripBody);
  assert.equal(duplicateEnd.response.status, 400);

  const third = await makeGroup("retry");
  const thirdTripBody = {
    rosterDate: third.rosterDate.toISOString(),
    shiftId: String(third.shiftId),
    cabId: String(third.cabId),
    routeId: String(third.routeId),
    tripType: "PICKUP",
  };
  const thirdStarted = await request("/api/transport/driver/trips/start", thirdTripBody);
  assert.equal(thirdStarted.response.status, 201, JSON.stringify(thirdStarted.body));
  const thirdTripId = thirdStarted.body.data.trip._id;
  fixtureTripIds.push(new mongoose.Types.ObjectId(thirdTripId));
  const retryBase = Math.max(Date.now() + 2_000, new Date(thirdStarted.body.data.trip.startTimestamp).getTime() + 2_000);
  const retryPoints = gpsPoints.map((point, index) => ({ ...point, recordedAt: new Date(retryBase + index * 10_000) }));
  for (const [index, point] of retryPoints.entries()) {
    const result = await request("/api/transport/driver/location", {
      ...thirdTripBody,
      latitude: point.latitude,
      longitude: point.longitude,
      accuracy: point.accuracy,
      recordedAt: point.recordedAt.toISOString(),
      eventId: `it-retry-${crypto.randomUUID()}-${index}`,
      platform: "web",
    });
    assert.equal(result.response.status, 200, JSON.stringify(result.body));
  }
  const thirdQrToken = crypto.randomBytes(24).toString("base64url");
  await TransportQrToken.create({
    jti: crypto.createHash("sha256").update(thirdQrToken).digest("hex"),
    assignmentId: third.assignment._id,
    employeeId: third.assignment.employeeId,
    driverId: driver._id,
    employeeName: "Valhalla Integration Employee",
    stage: "START_PICKUP",
    employeeLocation: { latitude: retryPoints[0].latitude, longitude: retryPoints[0].longitude, accuracy: 8, timestamp: new Date(), locationText: "Integration fixture" },
    expiresAt: new Date(Date.now() + 5 * 60_000),
  });
  const thirdScanned = await request("/api/transport/driver/qr/scan", {
    token: thirdQrToken,
    location: { latitude: retryPoints[0].latitude, longitude: retryPoints[0].longitude, accuracy: 8 },
  });
  assert.equal(thirdScanned.response.status, 200, JSON.stringify(thirdScanned.body));
  env.valhallaBaseUrl = "http://127.0.0.1:18999";
  const thirdEnded = await request("/api/transport/driver/trips/end", thirdTripBody);
  assert.equal(thirdEnded.response.status, 200, JSON.stringify(thirdEnded.body));
  await waitForSummary(fixtureTripIds[2], (item) => item.trackingStatus === "retry_pending" && item.routeStatus === "failed", "temporary Valhalla failure");
  assert.equal(await TripLocationPoint.countDocuments({ tripId: thirdTripId, pointType: { $in: ["TRIP_START", "LOCATION"] } }), 5);
  assert.equal(await TripLocationPoint.countDocuments({ tripId: thirdTripId, pointType: "QR_SCAN" }), 1);
  env.valhallaBaseUrl = originalValhallaBaseUrl;
  await recoverPendingTripRouteFinalizations();
  const recovered = await waitForSummary(fixtureTripIds[2], (item) => item.trackingStatus === "completed", "retry after Valhalla recovery");
  assert.equal(recovered.routeStatus, "matched");
  const retryRawDeadline = Date.now() + 5_000;
  while (Date.now() < retryRawDeadline && await TripLocationPoint.countDocuments({ tripId: thirdTripId, pointType: { $in: ["TRIP_START", "LOCATION"] } })) await sleep(100);
  assert.equal(await TripLocationPoint.countDocuments({ tripId: thirdTripId, pointType: { $in: ["TRIP_START", "LOCATION"] } }), 0);
  assert.equal(await TripLocationPoint.countDocuments({ tripId: thirdTripId, pointType: "QR_SCAN" }), 1);
  assert.equal(recovered.qrMarkers.length, 1);
});
