import mongoose from "mongoose";

import Shop from "@/models/shop";

/*
 * A user has at most one application. The seeded demo owner has several
 * shops, so this returns the oldest rather than relying on a unique index.
 */

export function getOwnerShop(ownerId: mongoose.Types.ObjectId) {
  return Shop.findOne({ ownerId }).sort({ createdAt: 1 });
}
