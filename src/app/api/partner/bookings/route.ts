import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { connectDB } from "@/lib/mongodb/connection";
import { getOwnerShop } from "@/lib/shops/getOwnerShop";

import Appointment from "@/models/Appointment";
import HealthRecord from "@/models/healthRecord";
import User from "@/models/user";

const LIMIT = 200;

/*
 * GET: bookings at the logged-in owner's shop, newest first.
 */

export async function GET() {
  try {
    await connectDB();

    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Authentication required", 401);
    }

    const shop = await getOwnerShop(user._id).select("_id").lean();

    if (!shop) {
      return jsonError("You haven't started an application", 404);
    }

    const bookings = await Appointment.find({ shopId: shop._id })
      .sort({ appointmentDate: -1, startTime: -1 })
      .limit(LIMIT)
      .populate({
        path: "userId",
        model: User,
        select: "name email phoneNumber",
      })
      .lean();

    // Which completed bookings already have a report.
    const reports = await HealthRecord.find({
      appointmentId: { $in: bookings.map((booking) => booking._id) },
    })
      .select("_id appointmentId riskLevel fileName updatedAt")
      .lean();

    const reportFor = new Map(
      reports.map((report) => [report.appointmentId?.toString(), report])
    );

    return NextResponse.json({
      success: true,
      bookings: bookings.map((booking) => ({
        ...booking,
        report: reportFor.get(booking._id.toString()) || null,
      })),
      limit: LIMIT,
    });
  } catch (error) {
    console.error("Partner bookings error:", error);

    return jsonError("Failed to load bookings", 500);
  }
}
