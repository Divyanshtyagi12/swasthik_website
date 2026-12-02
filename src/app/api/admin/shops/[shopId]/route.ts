import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { requireAdmin } from "@/lib/auth/requireAdmin";
import { connectDB } from "@/lib/mongodb/connection";

import Service from "@/models/service";
import Shop from "@/models/shop";
import ShopDocument from "@/models/shopDocument";
import ShopService from "@/models/shopservice";
import User from "@/models/user";

interface RouteParams {
  params: Promise<{
    shopId: string;
  }>;
}

export async function GET(request: Request, { params }: RouteParams) {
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

    const shop = await Shop.findById(shopId)
      .populate({
        path: "ownerId",
        model: User,
        select: "name email phoneNumber role createdAt",
      })
      .lean();

    if (!shop) {
      return jsonError("Shop not found", 404);
    }

    const [services, documents] = await Promise.all([
      ShopService.find({ shopId: shop._id })
        .populate({ path: "serviceId", model: Service })
        .sort({ createdAt: 1 })
        .lean(),

      ShopDocument.find({ shopId: shop._id }).sort({ createdAt: 1 }).lean(),
    ]);

    return NextResponse.json({ success: true, shop, services, documents });
  } catch (error) {
    console.error("Admin shop detail error:", error);

    return jsonError("Failed to load the shop", 500);
  }
}
