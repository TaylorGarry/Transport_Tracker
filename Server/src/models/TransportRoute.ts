import mongoose, { type HydratedDocument, Schema } from "mongoose";

export interface TransportRouteAttrs {
  routeName: string;
  routeCode: string;
  pickupLocations: string[];
  dropLocation: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface TransportRouteRecord {
  id: string;
  routeName: string;
  routeCode: string;
  pickupLocations: string[];
  dropLocation: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

interface TransportRouteMethods {
  toTransportRoute(): TransportRouteRecord;
}

export type TransportRouteDocument = HydratedDocument<TransportRouteAttrs, TransportRouteMethods>;

type TransportRouteModel = mongoose.Model<TransportRouteAttrs, object, TransportRouteMethods>;

const transportRouteSchema = new Schema<TransportRouteAttrs, TransportRouteModel, TransportRouteMethods>(
  {
    routeName: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      index: true,
    },
    routeCode: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      index: true,
    },
    pickupLocations: {
      type: [String],
      default: [],
    },
    dropLocation: {
      type: String,
      required: true,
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

transportRouteSchema.index({
  routeName: "text",
  routeCode: "text",
  pickupLocations: "text",
  dropLocation: "text",
});

transportRouteSchema.methods.toTransportRoute = function toTransportRoute(): TransportRouteRecord {
  return {
    id: this._id.toString(),
    routeName: this.routeName,
    routeCode: this.routeCode,
    pickupLocations: this.pickupLocations,
    dropLocation: this.dropLocation,
    isActive: this.isActive,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export const TransportRoute = mongoose.model<TransportRouteAttrs, TransportRouteModel>(
  "TransportRoute",
  transportRouteSchema,
);
