import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { hasCoordinates } from "@/lib/geo/distance";
import { connectDB } from "@/lib/mongodb/connection";
import { getOwnerShop } from "@/lib/shops/getOwnerShop";
import {
  firstIssue,
  OWNER_EDITABLE_STATUSES,
  shopLocationSchema,
} from "@/lib/shops/shopRules";

import Shop from "@/models/shop";

/*
 * PUT { latitude, longitude }: set the centre's map pin.
 *
 * Like the other details, it can only be changed before submitting,
 * so a verified centre can't move itself closer to customers. A shop
 * that went live without a pin may add one once; after that an admin
 * changes it.
 */

export async function PUT(request: Request) {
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

    const editable = OWNER_EDITABLE_STATUSES.includes(shop.status);

    if (!editable && hasCoordinates(shop.address)) {
      return jsonError(
        "Your map location is locked. Contact Swasthik support to change it.",
        409
      );
    }

    const parsed = shopLocationSchema.safeParse(
      await request.json().catch(() => null)
    );

    if (!parsed.success) {
      return jsonError(firstIssue(parsed.error), 400);
    }

    const updated = await Shop.findOneAndUpdate(
      editable
        ? { _id: shop._id, status: { $in: OWNER_EDITABLE_STATUSES } }
        : // Only while it still has no pin, so this can't be repeated.
          { _id: shop._id, "address.latitude": { $exists: false } },
      {
        $set: {
          "address.latitude": parsed.data.latitude,
          "address.longitude": parsed.data.longitude,
        },
      },
      { returnDocument: "after" }
    );

    if (!updated) {
      return jsonError(
        "Your map location can't be changed now. Refresh the page.",
        409
      );
    }

    return NextResponse.json({ success: true, shop: updated });
  } catch (error) {
    console.error("Partner shop location error:", error);

    return jsonError("Failed to save your map location", 500);
  }
}
