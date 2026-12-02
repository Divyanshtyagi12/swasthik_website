import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { connectDB } from "@/lib/mongodb/connection";

import HealthRecord from "@/models/healthRecord";

interface RouteParams {
  params: Promise<{
    recordId: string;
  }>;
}

/*
 * DELETE: remove a record the customer added themselves. Reports from
 * a centre stay, so the booking history stays complete.
 */

export async function DELETE(request: Request, { params }: RouteParams) {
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

    const record = await HealthRecord.findOne({
      _id: recordId,
      userId: user._id,
    })
      .select("source")
      .lean();

    if (!record) {
      return jsonError("Record not found", 404);
    }

    if (record.source !== "customer") {
      return jsonError("Reports from a centre can't be deleted", 403);
    }

    await HealthRecord.deleteOne({ _id: recordId, userId: user._id });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Health record delete error:", error);

    return jsonError("Failed to delete the record", 500);
  }
}
