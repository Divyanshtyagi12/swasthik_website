import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { connectDB } from "@/lib/mongodb/connection";
import { invoiceNumber } from "@/lib/records/invoiceNumber";

import Appointment from "@/models/Appointment";
import Shop from "@/models/shop";

interface RouteParams {
  params: Promise<{
    appointmentId: string;
  }>;
}

/*
 * GET: everything the printable invoice for one completed booking needs.
 */

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { appointmentId } = await params;

    await connectDB();

    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Authentication required", 401);
    }

    if (!mongoose.isValidObjectId(appointmentId)) {
      return jsonError("Invoice not found", 404);
    }

    const booking = await Appointment.findOne({
      _id: appointmentId,
      userId: user._id,
      status: "completed",
    }).lean();

    if (!booking) {
      return jsonError("Invoice not found", 404);
    }

    const shop = await Shop.findById(booking.shopId)
      .select("name phoneNumber email address")
      .lean();

    return NextResponse.json({
      success: true,
      invoice: {
        invoiceNumber: invoiceNumber(booking),
        issuedOn: booking.completedAt || booking.updatedAt,
        booking: {
          serviceName: booking.serviceName,
          appointmentDate: booking.appointmentDate,
          startTime: booking.startTime,
          originalPrice: booking.originalPrice,
          discountPercentage: booking.discountPercentage,
          finalPrice: booking.finalPrice,
        },
        // The name booked under, kept even if the shop is renamed later.
        shop: {
          name: booking.shopName,
          phoneNumber: shop?.phoneNumber,
          email: shop?.email,
          address: shop?.address,
        },
        customer: {
          name: user.name,
          email: user.email,
          phoneNumber: user.phoneNumber,
        },
      },
    });
  } catch (error) {
    console.error("Invoice error:", error);

    return jsonError("Failed to load the invoice", 500);
  }
}
