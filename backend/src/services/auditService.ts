import { AuditLog } from "../models/AuditLog";
import type { AuthUser } from "../models/User";

export const logAudit = async (input: {
  actor?: Pick<AuthUser, "id" | "role">;
  action: string;
  entity: string;
  entityId?: string;
  oldValue?: unknown;
  newValue?: unknown;
  ip?: string;
}) => {
  await AuditLog.create({
    actorId: input.actor?.id,
    actorRole: input.actor?.role,
    action: input.action,
    entity: input.entity,
    entityId: input.entityId,
    oldValue: input.oldValue,
    newValue: input.newValue,
    ip: input.ip,
  });
};

export const listAuditLogs = async (query: { entity?: string; entityId?: string; page: number; limit: number }) => {
  const filter: Record<string, unknown> = {};
  if (query.entity) filter.entity = query.entity;
  if (query.entityId) filter.entityId = query.entityId;
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    AuditLog.find(filter).populate("actorId").sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    AuditLog.countDocuments(filter),
  ]);
  return { items, pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) } };
};
