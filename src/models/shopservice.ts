import mongoose, { Document, Schema } from "mongoose";

import { registerModel } from "@/models/registerModel";

export interface IShopService extends Document {
  shopId: mongoose.Types.ObjectId;
  serviceId: mongoose.Types.ObjectId;

  price: number;
  durationMinutes: number;

  description?: string;

  isAvailable: boolean;

  discountPercentage?: number;

  createdAt: Date;
  updatedAt: Date;
}

const ShopServiceSchema = new Schema<IShopService>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },

    serviceId: {
      type: Schema.Types.ObjectId,
      ref: "Service",
      required: true,
      index: true,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    durationMinutes: {
      type: Number,
      required: true,
      min: 1,
    },

    description: {
      type: String,
      trim: true,
    },

    isAvailable: {
      type: Boolean,
      default: true,
    },

    discountPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

ShopServiceSchema.index(
  {
    shopId: 1,
    serviceId: 1,
  },
  {
    unique: true,
  }
);

const ShopService = registerModel<IShopService>("ShopService", ShopServiceSchema);

export default ShopService;