import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { requireAdmin } from "@/lib/auth/requireAdmin";
import { connectDB } from "@/lib/mongodb/connection";
import { firstIssue, shopLocationSchema } from "@/lib/shops/shopRules";

import Shop from "@/models/shop";

interface RouteParams {
  params: Promise<{
    shopId: string;
  }>;
}

/*
 * PUT { latitude, longitude }: set or correct any shop's map pin.
 */

export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const { shopId } = await params;

    await connectDB();

    const admin = await requireAdmin();

    if ("error" in admin) {
      return admin.error;
    }

    if (!mongoose.isValidObjectId(shopId)) {
      return jsonError("Shop not found", 404);
    }

    const parsed = shopLocationSchema.safeParse(
      await request.json().catch(() => null)
    );

    if (!parsed.success) {
      return jsonError(firstIssue(parsed.error), 400);
    }

    const shop = await Shop.findByIdAndUpdate(
      shopId,
      {
        $set: {
          "address.latitude": parsed.data.latitude,
          "address.longitude": parsed.data.longitude,
        },
      },
      { returnDocument: "after" }
    ).lean();

    if (!shop) {
      return jsonError("Shop not found", 404);
    }

    return NextResponse.json({ success: true, shop });
  } catch (error) {
    console.error("Admin shop location error:", error);

    return jsonError("Failed to save the map location", 500);
  }
}
