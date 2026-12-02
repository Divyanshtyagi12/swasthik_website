import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { connectDB } from "@/lib/mongodb/connection";
import { getOwnerShop } from "@/lib/shops/getOwnerShop";
import { readUpload } from "@/lib/files/uploads";
import {
  DOCUMENT_MAX_BYTES,
  DOCUMENT_MAX_COUNT,
  OWNER_EDITABLE_STATUSES,
} from "@/lib/shops/shopRules";

import ShopDocument, {
  SHOP_DOCUMENT_TYPES,
  ShopDocumentType,
} from "@/models/shopDocument";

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

    if (!OWNER_EDITABLE_STATUSES.includes(shop.status)) {
      return jsonError(
        "Documents can't be changed after the application is submitted",
        409
      );
    }

    const formData = await request.formData().catch(() => null);

    const type = formData?.get("type") as ShopDocumentType;

    if (!SHOP_DOCUMENT_TYPES.includes(type)) {
      return jsonError("Choose a document type", 400);
    }

    const upload = await readUpload(formData?.get("file"), DOCUMENT_MAX_BYTES);

    if ("error" in upload) {
      return jsonError(upload.error, 400);
    }

    const { file, data } = upload;

    const count = await ShopDocument.countDocuments({ shopId: shop._id });

    if (count >= DOCUMENT_MAX_COUNT) {
      return jsonError(
        `You can upload up to ${DOCUMENT_MAX_COUNT} documents`,
        400
      );
    }

    const document = await ShopDocument.create({
      shopId: shop._id,
      type,
      fileName: file.name.slice(0, 200) || "document",
      mimeType: file.type,
      size: file.size,
      data,
    });

    return NextResponse.json(
      {
        success: true,
        document: {
          _id: document._id,
          shopId: document.shopId,
          type: document.type,
          fileName: document.fileName,
          mimeType: document.mimeType,
          size: document.size,
          createdAt: document.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Shop document upload error:", error);

    return jsonError("Failed to upload the document", 500);
  }
}
