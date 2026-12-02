import mongoose, { Document, Schema } from "mongoose";

import { registerModel } from "@/models/registerModel";

import { SHOP_DOCUMENT_TYPES, ShopDocumentType } from "@/types/shop";

export { SHOP_DOCUMENT_TYPES };
export type { ShopDocumentType };

export interface IShopDocument extends Document {
  shopId: mongoose.Types.ObjectId;

  type: ShopDocumentType;

  fileName: string;
  mimeType: string;
  size: number;

  data: Buffer;

  createdAt: Date;
  updatedAt: Date;
}

const ShopDocumentSchema = new Schema<IShopDocument>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },

    type: {
      type: String,
      enum: SHOP_DOCUMENT_TYPES,
      required: true,
    },

    fileName: {
      type: String,
      required: true,
      trim: true,
    },

    mimeType: {
      type: String,
      required: true,
    },

    size: {
      type: Number,
      required: true,
    },

    // Not loaded unless asked for with .select("+data"), so listing
    // documents doesn't pull every file out of the database.
    data: {
      type: Buffer,
      required: true,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

const ShopDocument = registerModel<IShopDocument>("ShopDocument", ShopDocumentSchema);

export default ShopDocument;
