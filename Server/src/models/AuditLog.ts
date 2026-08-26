import mongoose, { Schema } from "mongoose";
import { ROLE_VALUES, type Role } from "../constants/access";

export interface AuditLogAttrs {
  actorId?: mongoose.Types.ObjectId;
  actorRole?: Role;
  action: string;
  entity: string;
  entityId?: string;
  oldValue?: unknown;
  newValue?: unknown;
  ip?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const auditLogSchema = new Schema<AuditLogAttrs>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    actorRole: { type: String, enum: ROLE_VALUES, index: true },
    action: { type: String, required: true, trim: true, index: true },
    entity: { type: String, required: true, trim: true, index: true },
    entityId: { type: String, trim: true, index: true },
    oldValue: Schema.Types.Mixed,
    newValue: Schema.Types.Mixed,
    ip: { type: String, trim: true },
  },
  { timestamps: true, versionKey: false },
);

auditLogSchema.index({ entity: 1, entityId: 1, createdAt: -1 });

export const AuditLog = mongoose.model<AuditLogAttrs>("AuditLog", auditLogSchema);
