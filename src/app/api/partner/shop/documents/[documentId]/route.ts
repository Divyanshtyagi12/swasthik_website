import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { connectDB } from "@/lib/mongodb/connection";
import { getOwnerShop } from "@/lib/shops/getOwnerShop";
import { OWNER_EDITABLE_STATUSES } from "@/lib/shops/shopRules";

import ShopDocument from "@/models/shopDocument";

interface RouteParams {
  params: Promise<{
    documentId: string;
  }>;
}

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const { documentId } = await params;

    await connectDB();

    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Authentication required", 401);
    }

    const shop = await getOwnerShop(user._id).lean();

    if (!shop || !mongoose.isValidObjectId(documentId)) {
      return jsonError("Document not found", 404);
    }

    if (!OWNER_EDITABLE_STATUSES.includes(shop.status)) {
      return jsonError(
        "Documents can't be changed after the application is submitted",
        409
      );
    }

    const result = await ShopDocument.deleteOne({
      _id: documentId,
      shopId: shop._id,
    });

    if (result.deletedCount === 0) {
      return jsonError("Document not found", 404);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Shop document delete error:", error);

    return jsonError("Failed to delete the document", 500);
  }
}
