import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { connectDB } from "@/lib/mongodb/connection";
import { invoiceNumber } from "@/lib/records/invoiceNumber";

import Appointment from "@/models/Appointment";

/*
 * GET: an invoice for each of the customer's completed bookings.
 */

export async function GET() {
  try {
    await connectDB();

    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Authentication required", 401);
    }

    const bookings = await Appointment.find({
      userId: user._id,
      status: "completed",
    })
      .select("serviceName shopName appointmentDate startTime finalPrice createdAt")
      .sort({ appointmentDate: -1, startTime: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      invoices: bookings.map((booking) => ({
        ...booking,
        invoiceNumber: invoiceNumber(booking),
      })),
    });
  } catch (error) {
    console.error("Invoices error:", error);

    return jsonError("Failed to load invoices", 500);
  }
}
