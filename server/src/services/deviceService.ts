import { env } from "../config/env";
import { DeviceRegistrationHistory } from "../models/DeviceRegistrationHistory";
import { RegisteredDevice } from "../models/RegisteredDevice";
import { User } from "../models/User";
import { getTaskManagerUserModel } from "../models/TaskManagerUser";
import { ApiError } from "../utils/apiError";
import { createReplacementCode, hashReplacementCode } from "../utils/deviceReplacementCode";

type DeviceQuery = { search?: string; status?: string; deviceType?: string; page?: number; limit?: number };

const attachAccount = async (device: Record<string, any>) => {
  let account: Record<string, any> | null = null;
  if (device.accountSource === "taskmanager") {
    const model = getTaskManagerUserModel();
    account = await model.findById(device.accountId).select("empId realName username pseudoName personalEmailId").lean() as Record<string, any> | null;
    if (account) account = { ...account, id: String(account._id), employeeId: account.empId, name: account.realName || account.username || account.pseudoName || "Employee", email: account.personalEmailId };
  } else {
    const user = await User.findById(device.accountId).select("employeeId name email role").lean();
    account = user ? { ...user, id: String(user._id), employeeId: user.employeeId, name: user.name, email: user.email } : null;
  }
  return { ...device, account };
};

export const listDevices = async (query: DeviceQuery) => {
  const page = Math.max(1, Number(query.page ?? 1)); const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));
  const filter: Record<string, unknown> = {};
  if (query.status) filter.status = query.status;
  if (query.deviceType) filter.deviceType = query.deviceType;
  const all = await RegisteredDevice.find(filter).sort({ registeredAt: -1 }).lean();
  const rows: Record<string, any>[] = await Promise.all(all.map((row) => attachAccount(row as Record<string, any>)));
  const search = query.search?.trim().toLowerCase();
  const filtered = search ? rows.filter((row) => [row.employeeId, row.account?.name, row.account?.email, row.account?.employeeId].some((value) => String(value ?? "").toLowerCase().includes(search))) : rows;
  return { items: filtered.slice((page - 1) * limit, page * limit), pagination: { page, limit, total: filtered.length, pages: Math.ceil(filtered.length / limit) } };
};

export const deviceStats = async () => {
  const [total, active, revoked, replaced] = await Promise.all(["total", "active", "revoked", "replaced"].map((status) => status === "total" ? RegisteredDevice.countDocuments() : RegisteredDevice.countDocuments({ status })));
  return { total, active, revoked, replaced };
};

export const getDevice = async (id: string) => {
  const device = await RegisteredDevice.findById(id).lean();
  if (!device) throw new ApiError(404, "Registered device not found.", "DEVICE_NOT_FOUND");
  const history = await DeviceRegistrationHistory.find({ accountId: device.accountId, accountSource: device.accountSource }).sort({ createdAt: -1 }).lean();
  return { device: await attachAccount(device as Record<string, any>), history };
};

export const getDeviceHistory = async (id: string) => {
  const device = await RegisteredDevice.findById(id).select("accountId accountSource").lean();
  if (!device) throw new ApiError(404, "Registered device not found.", "DEVICE_NOT_FOUND");
  return DeviceRegistrationHistory.find({ accountId: device.accountId, accountSource: device.accountSource }).sort({ createdAt: -1 }).lean();
};

export const replaceDevice = async (id: string, reason: string, actor: { id: string; name: string }) => {
  const target = await RegisteredDevice.findById(id);
  if (!target) throw new ApiError(404, "Registered device not found.", "DEVICE_NOT_FOUND");
  const otherActive = await RegisteredDevice.findOne({ accountId: target.accountId, accountSource: target.accountSource, status: "active", _id: { $ne: target._id } }).select("_id").lean();
  if (otherActive) throw new ApiError(409, "This account already has a different active device. Authorize replacement from its current device row.", "ACTIVE_DEVICE_EXISTS");
  const device = await RegisteredDevice.findOneAndUpdate({ _id: id, status: { $in: ["active", "revoked", "replaced"] } }, { $set: { status: "replaced", replacedAt: new Date(), replacedBy: actor.id } }, { new: true });
  if (!device) throw new ApiError(404, "Registered device not found or already replaced.", "DEVICE_NOT_FOUND");
  const expiresAt = new Date(Date.now() + 10 * 60_000);
  let replacementCode = "";
  for (let attempt = 0; attempt < 5; attempt++) {
    replacementCode = createReplacementCode();
    try {
      await DeviceRegistrationHistory.create({ accountId: device.accountId, accountSource: device.accountSource, employeeId: device.employeeId, action: "replacement_approved", previousDevice: device.toObject(), actorId: actor.id, actorName: actor.name, reason, authorizationExpiresAt: expiresAt, authorizationHash: hashReplacementCode(replacementCode, device.accountSource, device.accountId, env.jwtSecret) });
      break;
    } catch (error) {
      if ((error as { code?: number }).code !== 11000 || attempt === 4) throw error;
    }
  }
  return { replacementCode, expiresAt, deviceId: String(device._id) };
};

export const revokeDevice = async (id: string, reason: string, actor: { id: string; name: string }) => {
  const device = await RegisteredDevice.findOneAndUpdate({ _id: id, status: "active" }, { $set: { status: "revoked" } }, { new: true });
  if (!device) throw new ApiError(404, "Active registered device not found.", "DEVICE_NOT_FOUND");
  await DeviceRegistrationHistory.create({ accountId: device.accountId, accountSource: device.accountSource, employeeId: device.employeeId, action: "revoked", previousDevice: device.toObject(), actorId: actor.id, actorName: actor.name, reason });
};
