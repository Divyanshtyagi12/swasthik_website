import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { connectDB } from "@/lib/mongodb/connection";
import { getOwnerShop } from "@/lib/shops/getOwnerShop";
import {
  firstIssue,
  makeShopSlug,
  OWNER_EDITABLE_STATUSES,
  shopDetailsSchema,
} from "@/lib/shops/shopRules";

import Appointment from "@/models/Appointment";
import Service from "@/models/service";
import Shop from "@/models/shop";
import ShopDocument from "@/models/shopDocument";
import ShopService from "@/models/shopservice";

/*
 * GET: the logged-in user's shop application, or null if they
 * haven't started one.
 */

export async function GET() {
  try {
    await connectDB();

    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Authentication required", 401);
    }

    const shop = await getOwnerShop(user._id).lean();

    if (!shop) {
      return NextResponse.json({ success: true, shop: null });
    }

    // Appointment dates are stored as midnight UTC of the booked day.
    const today = new Date(
      `${new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })}T00:00:00Z`
    );

    const [services, documents, pendingBookings] = await Promise.all([
      ShopService.find({ shopId: shop._id })
        .populate({ path: "serviceId", model: Service })
        .sort({ createdAt: 1 })
        .lean(),

      ShopDocument.find({ shopId: shop._id }).sort({ createdAt: 1 }).lean(),

      Appointment.countDocuments({
        shopId: shop._id,
        status: "pending",
        appointmentDate: { $gte: today },
      }),
    ]);

    return NextResponse.json({
      success: true,
      shop,
      services,
      documents,
      pendingBookings,
    });
  } catch (error) {
    console.error("Partner shop fetch error:", error);

    return jsonError("Failed to load your shop", 500);
  }
}

/*
 * POST: start a new application as a draft.
 */

export async function POST(request: Request) {
  try {
    await connectDB();

    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Authentication required", 401);
    }

    const parsed = shopDetailsSchema.safeParse(
      await request.json().catch(() => null)
    );

    if (!parsed.success) {
      return jsonError(firstIssue(parsed.error), 400);
    }

    if (await getOwnerShop(user._id)) {
      return jsonError("You have already started an application", 409);
    }

    const shop = await Shop.create({
      ...parsed.data,
      slug: makeShopSlug(parsed.data.name),
      ownerId: user._id,
      status: "draft",
    });

    return NextResponse.json({ success: true, shop }, { status: 201 });
  } catch (error) {
    console.error("Partner shop create error:", error);

    return jsonError("Failed to create your application", 500);
  }
}

/*
 * PATCH: update the details while the application is a draft
 * or has been sent back with changes requested.
 */

export async function PATCH(request: Request) {
  try {
    await connectDB();

    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Authentication required", 401);
    }

    const parsed = shopDetailsSchema.safeParse(
      await request.json().catch(() => null)
    );

    if (!parsed.success) {
      return jsonError(firstIssue(parsed.error), 400);
    }

    const shop = await getOwnerShop(user._id);

    if (!shop) {
      return jsonError("You haven't started an application", 404);
    }

    if (!OWNER_EDITABLE_STATUSES.includes(shop.status)) {
      return jsonError(
        "Details can't be changed after the application is submitted",
        409
      );
    }

    // set() rather than an update query, so optional fields the owner
    // cleared are removed instead of being skipped as undefined.
    // The map location is saved on its own, so keep it.
    shop.set({
      ...parsed.data,
      address: {
        ...parsed.data.address,
        latitude: shop.address.latitude,
        longitude: shop.address.longitude,
      },
    });

    await shop.save();

    return NextResponse.json({ success: true, shop });
  } catch (error) {
    console.error("Partner shop update error:", error);

    return jsonError("Failed to save your details", 500);
  }
}
