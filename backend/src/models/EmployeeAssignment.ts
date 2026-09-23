import mongoose, { Schema, type HydratedDocument } from "mongoose";

export interface EmployeeAssignmentAttrs {
  employee: mongoose.Types.ObjectId;
  route: mongoose.Types.ObjectId;
  cab: mongoose.Types.ObjectId;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface EmployeeAssignmentRecord {
  id: string;
  employee: string;
  route: string;
  cab: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

interface EmployeeAssignmentMethods {
  toAssignment(): EmployeeAssignmentRecord;
}

export type EmployeeAssignmentDocument = HydratedDocument<EmployeeAssignmentAttrs, EmployeeAssignmentMethods>;

type EmployeeAssignmentModel = mongoose.Model<EmployeeAssignmentAttrs, object, EmployeeAssignmentMethods>;

const employeeAssignmentSchema = new Schema<EmployeeAssignmentAttrs, EmployeeAssignmentModel, EmployeeAssignmentMethods>(
  {
    employee: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
      unique: true,
      index: true,
    },
    route: {
      type: Schema.Types.ObjectId,
      ref: "TransportRoute",
      required: true,
      index: true,
    },
    cab: {
      type: Schema.Types.ObjectId,
      ref: "Cab",
      required: true,
      index: true,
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

employeeAssignmentSchema.methods.toAssignment = function toAssignment(): EmployeeAssignmentRecord {
  return {
    id: this._id.toString(),
    employee: this.employee.toString(),
    route: this.route.toString(),
    cab: this.cab.toString(),
    isActive: this.isActive,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const EmployeeAssignment = mongoose.model<EmployeeAssignmentAttrs, EmployeeAssignmentModel>(
  "EmployeeAssignment",
  employeeAssignmentSchema,
);
