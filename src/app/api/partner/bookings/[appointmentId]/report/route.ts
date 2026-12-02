import mongoose from "mongoose";
import { after, NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { sendReportReady } from "@/lib/email/bookingEmails";
import { readUpload } from "@/lib/files/uploads";
import { connectDB } from "@/lib/mongodb/connection";
import { getOwnerShop } from "@/lib/shops/getOwnerShop";

import Appointment from "@/models/Appointment";
import HealthRecord from "@/models/healthRecord";
import User from "@/models/user";
import { RECORD_MAX_BYTES, RISK_LEVELS, RiskLevel } from "@/types/records";

interface RouteParams {
  params: Promise<{
    appointmentId: string;
  }>;
}

/*
 * POST (form data: file, riskLevel, notes): attach the test report to a
 * completed booking at the owner's shop. It appears in the customer's
 * Health Records straight away. Uploading again replaces it.
 */

export async function POST(request: Request, { params }: RouteParams) {
  try {
    const { appointmentId } = await params;

    await connectDB();

    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Authentication required", 401);
    }

    const shop = await getOwnerShop(user._id).lean();

    if (!shop || !mongoose.isValidObjectId(appointmentId)) {
      return jsonError("Booking not found", 404);
    }

    const booking = await Appointment.findOne({
      _id: appointmentId,
      shopId: shop._id,
    }).lean();

    if (!booking) {
      return jsonError("Booking not found", 404);
    }

    if (booking.status !== "completed") {
      return jsonError("Mark the booking completed before adding its report", 409);
    }

    const formData = await request.formData().catch(() => null);

    const riskLevel = formData?.get("riskLevel") as RiskLevel;

    if (!RISK_LEVELS.includes(riskLevel)) {
      return jsonError("Choose the result summary", 400);
    }

    const notesValue = formData?.get("notes");

    const notes =
      typeof notesValue === "string" ? notesValue.trim().slice(0, 1000) : "";

    const upload = await readUpload(formData?.get("file"), RECORD_MAX_BYTES);

    if ("error" in upload) {
      return jsonError(upload.error, 400);
    }

    const existing = await HealthRecord.exists({ appointmentId: booking._id });

    const record = await HealthRecord.findOneAndUpdate(
      { appointmentId: booking._id },
      {
        $set: {
          riskLevel,
          notes: notes || undefined,
          uploadedBy: user._id,
          fileName: upload.file.name.slice(0, 200) || "report",
          mimeType: upload.file.type,
          size: upload.file.size,
          data: upload.data,
        },
        $setOnInsert: {
          userId: booking.userId,
          kind: "report",
          source: "centre",
          title: booking.serviceName,
          recordDate: booking.appointmentDate,
          providerName: booking.shopName,
          shopId: shop._id,
        },
      },
      { upsert: true, returnDocument: "after" }
    )
      .select("appointmentId riskLevel notes fileName mimeType size updatedAt")
      .lean();

    /*
     * Tell the customer the first time; a replacement is usually
     * a correction they will see on their next visit.
     */

    if (!existing) {
      const customer = await User.findById(booking.userId)
        .select("name email")
        .lean();

      if (customer?.email) {
        const email = customer.email;

        after(() =>
          sendReportReady({
            to: email,
            customerName: customer.name,
            serviceName: booking.serviceName,
            shopName: booking.shopName,
            appointmentDate: booking.appointmentDate,
            startTime: booking.startTime,
            finalPrice: booking.finalPrice,
          })
        );
      }
    }

    return NextResponse.json({ success: true, report: record });
  } catch (error) {
    console.error("Report upload error:", error);

    return jsonError("Failed to upload the report", 500);
  }
}
