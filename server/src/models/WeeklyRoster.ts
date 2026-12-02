import mongoose, { type HydratedDocument, Schema } from "mongoose";

export type WeeklyRosterStatus = "DRAFT" | "PUBLISHED";

export interface WeeklyRosterAttrs {
  weekStartDate: Date;
  weekEndDate: Date;
  status: WeeklyRosterStatus;
  createdBy: mongoose.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface WeeklyRosterRecord {
  id: string;
  weekStartDate: Date;
  weekEndDate: Date;
  status: WeeklyRosterStatus;
  createdBy: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

interface WeeklyRosterMethods {
  toRoster(): WeeklyRosterRecord;
}

export type WeeklyRosterDocument = HydratedDocument<WeeklyRosterAttrs, WeeklyRosterMethods>;

type WeeklyRosterModel = mongoose.Model<WeeklyRosterAttrs, object, WeeklyRosterMethods>;

const weeklyRosterSchema = new Schema<WeeklyRosterAttrs, WeeklyRosterModel, WeeklyRosterMethods>(
  {
    weekStartDate: {
      type: Date,
      required: true,
      index: true,
    },
    weekEndDate: {
      type: Date,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED"],
      default: "DRAFT",
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

weeklyRosterSchema.index({ weekStartDate: 1, weekEndDate: 1, status: 1 });

weeklyRosterSchema.methods.toRoster = function toRoster(): WeeklyRosterRecord {
  return {
    id: this._id.toString(),
    weekStartDate: this.weekStartDate,
    weekEndDate: this.weekEndDate,
    status: this.status,
    // `createdBy` is populated by roster listing. If its referenced user was
    // removed, Mongoose returns null; keep the roster serializable in that case.
    createdBy: this.createdBy ? this.createdBy.toString() : null,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const WeeklyRoster = mongoose.model<WeeklyRosterAttrs, WeeklyRosterModel>("WeeklyRoster", weeklyRosterSchema);
