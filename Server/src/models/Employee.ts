import mongoose, { type HydratedDocument, Schema } from "mongoose";

export interface EmployeeAttrs {
  employeeId: string;
  pseudoName: string;
  name: string;
  email: string;
  phone?: string;
  department?: string;
  designation?: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface EmployeeRecord {
  id: string;
  employeeId: string;
  pseudoName: string;
  name: string;
  email: string;
  phone?: string;
  department?: string;
  designation?: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

interface EmployeeMethods {
  toEmployee(): EmployeeRecord;
}

export type EmployeeDocument = HydratedDocument<EmployeeAttrs, EmployeeMethods>;

type EmployeeModel = mongoose.Model<EmployeeAttrs, object, EmployeeMethods>;

const employeeSchema = new Schema<EmployeeAttrs, EmployeeModel, EmployeeMethods>(
  {
    employeeId: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      index: true,
    },
    pseudoName: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      index: true,
    },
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
      trim: true,
      lowercase: true,
      index: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    department: {
      type: String,
      trim: true,
    },
    designation: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

employeeSchema.index({
  employeeId: "text",
  pseudoName: "text",
  name: "text",
  email: "text",
  phone: "text",
  department: "text",
  designation: "text",
});

employeeSchema.methods.toEmployee = function toEmployee(): EmployeeRecord {
  return {
    id: this._id.toString(),
    employeeId: this.employeeId,
    pseudoName: this.pseudoName,
    name: this.name,
    email: this.email,
    phone: this.phone,
    department: this.department,
    designation: this.designation,
    isActive: this.isActive,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const Employee = mongoose.model<EmployeeAttrs, EmployeeModel>("Employee", employeeSchema);
