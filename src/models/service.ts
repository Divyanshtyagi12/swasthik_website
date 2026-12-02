import { Document, Schema } from "mongoose";

import { registerModel } from "@/models/registerModel";

export interface IService extends Document {
  name: string;
  slug: string;
  description?: string;

  category: string;

  isActive: boolean;

  createdAt: Date;
  updatedAt: Date;
}

const ServiceSchema = new Schema<IService>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      index: true,
      lowercase: true,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
    },

    category: {
      type: String,
      required: true,
      index: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Service = registerModel<IService>("Service", ServiceSchema);

export default Service;