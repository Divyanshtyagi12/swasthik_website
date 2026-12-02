import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { requireAdmin } from "@/lib/auth/requireAdmin";
import { connectDB } from "@/lib/mongodb/connection";

import Appointment, { AppointmentStatus } from "@/models/Appointment";
import User from "@/models/user";

const STATUSES: AppointmentStatus[] = [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
];

const LIMIT = 100;

/*
 * GET ?status=pending: the latest bookings across every shop.
 */

export async function GET(request: Request) {
  try {
    await connectDB();

    const admin = await requireAdmin();

    if ("error" in admin) {
      return admin.error;
    }

    const status = new URL(request.url).searchParams.get(
      "status"
    ) as AppointmentStatus | null;

    const bookings = await Appointment.find(
      status && STATUSES.includes(status) ? { status } : {}
    )
      .sort({ appointmentDate: -1, startTime: -1 })
      .limit(LIMIT)
      .populate({
        path: "userId",
        model: User,
        select: "name email phoneNumber",
      })
      .lean();

    return NextResponse.json({ success: true, bookings, limit: LIMIT });
  } catch (error) {
    console.error("Admin bookings error:", error);

    return jsonError("Failed to load bookings", 500);
  }
}
