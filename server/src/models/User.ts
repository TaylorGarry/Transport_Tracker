import bcrypt from "bcryptjs";
import mongoose, { type HydratedDocument, Schema } from "mongoose";
import { PERMISSION_VALUES, ROLE_VALUES, type Permission, type Role } from "../constants/access";

export interface UserAttrs {
  employeeId?: string;
  cabId?: mongoose.Types.ObjectId;
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  role: Role;
  permissions: Permission[];
  isActive: boolean;
  lastLoginAt?: Date;
  resetPasswordTokenHash?: string;
  resetPasswordExpiresAt?: Date;
  passwordChangedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface AuthUser {
  id: string;
  employeeId?: string;
  vehicleNumber?: string;
  cabId?: string;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  permissions: Permission[];
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
  source?: "legacy" | "taskManager";
}

interface UserMethods {
  comparePassword(password: string): Promise<boolean>;
  toAuthUser(): AuthUser;
}

export type UserDocument = HydratedDocument<UserAttrs, UserMethods>;

type UserModel = mongoose.Model<UserAttrs, object, UserMethods>;

const userSchema = new Schema<UserAttrs, UserModel, UserMethods>(
  {
    employeeId: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
    },
    cabId: { type: Schema.Types.ObjectId, ref: "Cab", index: true },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ROLE_VALUES,
      required: true,
      index: true,
    },
    permissions: {
      type: [String],
      enum: PERMISSION_VALUES,
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastLoginAt: Date,
    resetPasswordTokenHash: {
      type: String,
      select: false,
    },
    resetPasswordExpiresAt: {
      type: Date,
      select: false,
    },
    passwordChangedAt: Date,
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

userSchema.index({ name: "text", email: "text", employeeId: "text" });

userSchema.methods.comparePassword = function comparePassword(password: string): Promise<boolean> {
  return bcrypt.compare(password, this.passwordHash);
};

userSchema.methods.toAuthUser = function toAuthUser(): AuthUser {
  return {
    id: this._id.toString(),
    employeeId: this.employeeId,
    cabId: this.cabId?.toString(),
    name: this.name,
    email: this.email,
    phone: this.phone,
    role: this.role,
    permissions: this.permissions,
    isActive: this.isActive,
    lastLoginAt: this.lastLoginAt,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const User = mongoose.model<UserAttrs, UserModel>("User", userSchema);
