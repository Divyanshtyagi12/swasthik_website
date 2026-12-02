import mongoose from "mongoose";
import { after, NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { requireAdmin } from "@/lib/auth/requireAdmin";
import { sendShopApproved, sendShopRejected } from "@/lib/email/shopEmails";
import { connectDB } from "@/lib/mongodb/connection";
import { isReviewAction, REVIEW_ACTIONS } from "@/lib/shops/shopRules";

import Shop from "@/models/shop";
import User from "@/models/user";

interface RouteParams {
  params: Promise<{
    shopId: string;
  }>;
}

/*
 * POST { action, note }: move a shop through review.
 * See REVIEW_ACTIONS for which actions are allowed from which status.
 */

export async function POST(request: Request, { params }: RouteParams) {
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

    const body = await request.json().catch(() => null);

    const action = body?.action;

    if (!isReviewAction(action)) {
      return jsonError("Unknown action", 400);
    }

    const note =
      typeof body?.note === "string" ? body.note.trim().slice(0, 1000) : "";

    if (action === "reject" && !note) {
      return jsonError("Tell the owner what needs to change", 400);
    }

    const { from, to } = REVIEW_ACTIONS[action];

    // The owner sees the note for a rejection or suspension;
    // any older note is cleared otherwise.
    const keepsNote = action === "reject" || action === "suspend";

    const update =
      action === "start_review"
        ? { $set: { status: to } }
        : {
            $set: {
              status: to,
              reviewedAt: new Date(),
              reviewedBy: admin.user._id,
              ...(keepsNote && note ? { reviewNote: note } : {}),
            },
            ...(keepsNote && note ? {} : { $unset: { reviewNote: 1 } }),
          };

    /*
     * The status is checked in the update itself, so two admins
     * acting at once can't both apply a change.
     */

    const shop = await Shop.findOneAndUpdate(
      { _id: shopId, status: { $in: from } },
      update,
      { returnDocument: "after" }
    );

    if (!shop) {
      const exists = await Shop.exists({ _id: shopId });

      return exists
        ? jsonError("This action isn't available for the shop's status", 409)
        : jsonError("Shop not found", 404);
    }

    /*
     * Approval is what grants provider access. Admins keep their role.
     */

    if (to === "approved") {
      await User.updateOne(
        { _id: shop.ownerId, role: "customer" },
        { $set: { role: "shop_owner" } }
      );
    }

    const owner = await User.findById(shop.ownerId).lean();

    const ownerEmail = shop.email || owner?.email;

    if (ownerEmail && (action === "approve" || action === "reject")) {
      const details = {
        to: ownerEmail,
        ownerName: shop.ownerName || owner?.name,
        shopName: shop.name,
        note,
      };

      after(() =>
        action === "approve"
          ? sendShopApproved(details)
          : sendShopRejected(details)
      );
    }

    return NextResponse.json({ success: true, shop });
  } catch (error) {
    console.error("Admin shop review error:", error);

    return jsonError("Failed to update the shop", 500);
  }
}
