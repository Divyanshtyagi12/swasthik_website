import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { requireAdmin } from "@/lib/auth/requireAdmin";
import { connectDB } from "@/lib/mongodb/connection";

import Shop, { SHOP_STATUSES, ShopStatus } from "@/models/shop";
import User from "@/models/user";

/*
 * GET ?status=pending: shops in one status, plus a count for every
 * status so the dashboard tabs can show them.
 */

export async function GET(request: Request) {
  try {
    await connectDB();

    const admin = await requireAdmin();

    if ("error" in admin) {
      return admin.error;
    }

    const requested = new URL(request.url).searchParams.get("status");

    const status: ShopStatus = SHOP_STATUSES.includes(requested as ShopStatus)
      ? (requested as ShopStatus)
      : "pending";

    const [shops, counts] = await Promise.all([
      Shop.find({ status })
        // Oldest applications first, so none wait forever.
        .sort({ submittedAt: 1, createdAt: 1 })
        .populate({
          path: "ownerId",
          model: User,
          select: "name email phoneNumber",
        })
        .lean(),

      Shop.aggregate<{ _id: ShopStatus; count: number }>([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
    ]);

    return NextResponse.json({
      success: true,
      status,
      shops,
      counts: Object.fromEntries(
        counts.map(({ _id, count }) => [_id, count])
      ),
    });
  } catch (error) {
    console.error("Admin shop list error:", error);

    return jsonError("Failed to load shops", 500);
  }
}
