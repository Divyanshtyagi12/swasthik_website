import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { connectDB } from "@/lib/mongodb/connection";
import { getOwnerShop } from "@/lib/shops/getOwnerShop";
import { firstIssue, shopServiceSchema } from "@/lib/shops/shopRules";

import Service from "@/models/service";
import ShopService from "@/models/shopservice";

/*
 * GET: the master test catalogue, for the owner to pick from.
 */

export async function GET() {
  try {
    await connectDB();

    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Authentication required", 401);
    }

    const catalogue = await Service.find({ isActive: true })
      .sort({ category: 1, name: 1 })
      .lean();

    return NextResponse.json({ success: true, catalogue });
  } catch (error) {
    console.error("Test catalogue error:", error);

    return jsonError("Failed to load the test catalogue", 500);
  }
}

/*
 * POST: add a test from the catalogue to the owner's shop.
 */

export async function POST(request: Request) {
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

    if (shop.status === "suspended") {
      return jsonError("Your shop is suspended", 403);
    }

    const parsed = shopServiceSchema.safeParse(
      await request.json().catch(() => null)
    );

    if (!parsed.success) {
      return jsonError(firstIssue(parsed.error), 400);
    }

    const { serviceId, ...pricing } = parsed.data;

    const service = mongoose.isValidObjectId(serviceId)
      ? await Service.findOne({ _id: serviceId, isActive: true })
      : null;

    if (!service) {
      return jsonError("Test not found", 404);
    }

    try {
      const shopService = await ShopService.create({
        shopId: shop._id,
        serviceId: service._id,
        ...pricing,
        isAvailable: true,
      });

      await shopService.populate({ path: "serviceId", model: Service });

      return NextResponse.json(
        { success: true, shopService },
        { status: 201 }
      );
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        return jsonError("This test is already on your list", 409);
      }

      throw error;
    }
  } catch (error) {
    console.error("Shop test add error:", error);

    return jsonError("Failed to add the test", 500);
  }
}
