import mongoose from "mongoose";

import { jsonError } from "@/lib/api/jsonError";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { fileResponseHeaders } from "@/lib/files/uploads";
import { connectDB } from "@/lib/mongodb/connection";

import HealthRecord from "@/models/healthRecord";
import Shop from "@/models/shop";

interface RouteParams {
  params: Promise<{
    recordId: string;
  }>;
}

/*
 * GET ?download=1: the record's file. Visible to the customer it
 * belongs to, and to the centre that uploaded it. Admins can't see
 * health records.
 */

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { recordId } = await params;

    await connectDB();

    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Authentication required", 401);
    }

    if (!mongoose.isValidObjectId(recordId)) {
      return jsonError("Record not found", 404);
    }

    // Not lean: lean() returns the file as a BSON Binary, not a Buffer.
    const record = await HealthRecord.findById(recordId).select("+data");

    if (!record) {
      return jsonError("Record not found", 404);
    }

    const isCustomer = record.userId.equals(user._id);

    const isUploadingCentre =
      !isCustomer &&
      Boolean(record.shopId) &&
      Boolean(
        await Shop.exists({ _id: record.shopId, ownerId: user._id })
      );

    // Someone else's record looks the same as a missing one.
    if (!isCustomer && !isUploadingCentre) {
      return jsonError("Record not found", 404);
    }

    const download = new URL(request.url).searchParams.get("download") === "1";

    return new Response(new Uint8Array(record.data), {
      headers: fileResponseHeaders(
        {
          fileName: record.fileName,
          mimeType: record.mimeType,
          size: record.data.byteLength,
        },
        download ? "attachment" : "inline"
      ),
    });
  } catch (error) {
    console.error("Health record file error:", error);

    return jsonError("Failed to load the file", 500);
  }
}
