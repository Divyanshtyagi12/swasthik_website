import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { hasCoordinates } from "@/lib/geo/distance";
import { connectDB } from "@/lib/mongodb/connection";
import { getOwnerShop } from "@/lib/shops/getOwnerShop";
import {
  firstIssue,
  shopDetailsSchema,
  SUBMITTABLE_STATUSES,
} from "@/lib/shops/shopRules";

import Shop from "@/models/shop";
import ShopDocument from "@/models/shopDocument";
import ShopService from "@/models/shopservice";

export async function POST() {
  try {
    await connectDB();

    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Authentication required", 401);
    }

    const shop = await getOwnerShop(user._id).lean();

    if (!shop) {
      return jsonError("You haven't started an application", 404);
    }

    if (!SUBMITTABLE_STATUSES.includes(shop.status)) {
      return jsonError("This application has already been submitted", 409);
    }

    /*
     * Check the application is complete.
     */

    const details = shopDetailsSchema.safeParse(shop);

    if (!details.success) {
      return jsonError(firstIssue(details.error), 400);
    }

    // Customers see how far away the centre is, so a pin is required.
    if (!hasCoordinates(shop.address)) {
      return jsonError("Set your centre's map location", 400);
    }

    const [documentCount, serviceCount] = await Promise.all([
      ShopDocument.countDocuments({ shopId: shop._id }),
      ShopService.countDocuments({ shopId: shop._id, isAvailable: true }),
    ]);

    if (documentCount === 0) {
      return jsonError("Upload at least one verification document", 400);
    }

    if (serviceCount === 0) {
      return jsonError("Add at least one test with its price", 400);
    }

    /*
     * The status is checked in the update itself, so submitting
     * twice at once only moves it to pending once.
     */

    const submitted = await Shop.findOneAndUpdate(
      { _id: shop._id, status: { $in: SUBMITTABLE_STATUSES } },
      {
        $set: { status: "pending", submittedAt: new Date() },
        $unset: { reviewNote: 1 },
      },
      { returnDocument: "after" }
    );

    if (!submitted) {
      return jsonError("This application has already been submitted", 409);
    }

    return NextResponse.json({ success: true, shop: submitted });
  } catch (error) {
    console.error("Partner shop submit error:", error);

    return jsonError("Failed to submit your application", 500);
  }
}
