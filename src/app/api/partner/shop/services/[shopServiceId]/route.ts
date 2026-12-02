import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { connectDB } from "@/lib/mongodb/connection";
import { getOwnerShop } from "@/lib/shops/getOwnerShop";
import { firstIssue, shopServiceUpdateSchema } from "@/lib/shops/shopRules";

import Service from "@/models/service";
import ShopService from "@/models/shopservice";

interface RouteParams {
  params: Promise<{
    shopServiceId: string;
  }>;
}

async function loadOwnerShop(shopServiceId: string) {
  await connectDB();

  const user = await getCurrentUser();

  if (!user) {
    return { error: jsonError("Authentication required", 401) };
  }

  const shop = await getOwnerShop(user._id).lean();

  if (!shop || !mongoose.isValidObjectId(shopServiceId)) {
    return { error: jsonError("Test not found", 404) };
  }

  if (shop.status === "suspended") {
    return { error: jsonError("Your shop is suspended", 403) };
  }

  return { shop };
}

/*
 * PATCH: change a test's price, duration, discount or availability.
 * On an approved shop this is live for customers straight away.
 */

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const { shopServiceId } = await params;

    const loaded = await loadOwnerShop(shopServiceId);

    if ("error" in loaded) {
      return loaded.error;
    }

    const { shop } = loaded;

    const parsed = shopServiceUpdateSchema.safeParse(
      await request.json().catch(() => null)
    );

    if (!parsed.success) {
      return jsonError(firstIssue(parsed.error), 400);
    }

    const shopService = await ShopService.findOneAndUpdate(
      { _id: shopServiceId, shopId: shop._id },
      { $set: parsed.data },
      { returnDocument: "after", runValidators: true }
    ).populate({ path: "serviceId", model: Service });

    if (!shopService) {
      return jsonError("Test not found", 404);
    }

    return NextResponse.json({ success: true, shopService });
  } catch (error) {
    console.error("Shop test update error:", error);

    return jsonError("Failed to update the test", 500);
  }
}

/*
 * DELETE: only before the shop has gone live. After that,
 * owners turn a test off instead, so past bookings still make sense.
 */

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const { shopServiceId } = await params;

    const loaded = await loadOwnerShop(shopServiceId);

    if ("error" in loaded) {
      return loaded.error;
    }

    const { shop } = loaded;

    if (shop.status === "approved") {
      return jsonError(
        "Live tests can't be removed. Mark the test unavailable instead.",
        409
      );
    }

    const result = await ShopService.deleteOne({
      _id: shopServiceId,
      shopId: shop._id,
    });

    if (result.deletedCount === 0) {
      return jsonError("Test not found", 404);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Shop test delete error:", error);

    return jsonError("Failed to remove the test", 500);
  }
}
