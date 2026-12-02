import mongoose from "mongoose";

import { jsonError } from "@/lib/api/jsonError";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { fileResponseHeaders } from "@/lib/files/uploads";
import { connectDB } from "@/lib/mongodb/connection";

import Shop from "@/models/shop";
import ShopDocument from "@/models/shopDocument";

interface RouteParams {
  params: Promise<{
    documentId: string;
  }>;
}

/*
 * GET: the file itself. Only the shop's owner and admins can see it.
 */

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { documentId } = await params;

    await connectDB();

    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Authentication required", 401);
    }

    if (!mongoose.isValidObjectId(documentId)) {
      return jsonError("Document not found", 404);
    }

    // Not lean: lean() returns the file as a BSON Binary, not a Buffer.
    const document = await ShopDocument.findById(documentId).select("+data");

    const shop = document
      ? await Shop.findById(document.shopId).select("ownerId").lean()
      : null;

    // Someone else's document looks the same as a missing one.
    if (
      !document ||
      !shop ||
      (user.role !== "admin" && !shop.ownerId.equals(user._id))
    ) {
      return jsonError("Document not found", 404);
    }

    return new Response(new Uint8Array(document.data), {
      headers: fileResponseHeaders({
        fileName: document.fileName,
        mimeType: document.mimeType,
        size: document.data.byteLength,
      }),
    });
  } catch (error) {
    console.error("Shop document download error:", error);

    return jsonError("Failed to load the document", 500);
  }
}
