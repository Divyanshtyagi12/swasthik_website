import { Schema, Document } from "mongoose";

import { registerModel } from "@/models/registerModel";

export type UserRole =
  | "customer"
  | "shop_owner"
  | "shop_manager"
  | "shop_staff"
  | "admin";

export interface IUser extends Document {
  firebaseUid: string;
  phoneNumber?: string;
  name?: string;
  email?: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    firebaseUid: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    // Google users have no phone number, so the unique index must be sparse.
    phoneNumber: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },

    name: {
      type: String,
      trim: true,
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
    },

    role: {
      type: String,
      enum: [
        "customer",
        "shop_owner",
        "shop_manager",
        "shop_staff",
        "admin",
      ],
      default: "customer",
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

const User = registerModel<IUser>("User", UserSchema);

export default User;