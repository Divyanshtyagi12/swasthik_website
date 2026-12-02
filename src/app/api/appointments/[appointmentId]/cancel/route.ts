import mongoose from "mongoose";
import { after, NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { hasAppointmentStarted } from "@/lib/appointments/hasAppointmentStarted";
import { sendBookingCancellation } from "@/lib/email/bookingEmails";
import { connectDB } from "@/lib/mongodb/connection";

import Appointment, { AppointmentStatus } from "@/models/Appointment";

const CANCELLABLE_STATUSES: AppointmentStatus[] = ["pending", "confirmed"];

interface RouteParams {
  params: Promise<{
    appointmentId: string;
  }>;
}

export async function POST(
  request: Request,
  { params }: RouteParams
) {
  try {
    const { appointmentId } = await params;

    await connectDB();

    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Authentication required",
        },
        { status: 401 }
      );
    }

    if (!mongoose.isValidObjectId(appointmentId)) {
      return NextResponse.json(
        {
          success: false,
          message: "Appointment not found",
        },
        { status: 404 }
      );
    }

    /*
     * Filtering by userId means another customer's
     * booking looks the same as one that doesn't exist.
     */

    const existingAppointment = await Appointment.findOne({
      _id: appointmentId,
      userId: user._id,
    });

    if (!existingAppointment) {
      return NextResponse.json(
        {
          success: false,
          message: "Appointment not found",
        },
        { status: 404 }
      );
    }

    if (
      hasAppointmentStarted(
        existingAppointment.appointmentDate,
        existingAppointment.startTime
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "This appointment has already started",
        },
        { status: 409 }
      );
    }

    /*
     * The status is checked in the update itself, so a
     * change made since the read above is not overwritten.
     */

    const appointment = await Appointment.findOneAndUpdate(
      {
        _id: appointmentId,
        userId: user._id,
        status: { $in: CANCELLABLE_STATUSES },
      },
      {
        $set: {
          status: "cancelled",
          cancelledAt: new Date(),
          cancelledBy: "customer",
        },
      },
      { returnDocument: "after" }
    );

    if (!appointment) {
      return NextResponse.json(
        {
          success: false,
          message: "This appointment can no longer be cancelled",
        },
        { status: 409 }
      );
    }

    /*
     * Email the customer after responding.
     *
     * Phone login accounts have no email address.
     */

    const customerEmail = user.email;

    if (customerEmail) {
      after(() =>
        sendBookingCancellation({
          to: customerEmail,
          customerName: user.name,
          serviceName: appointment.serviceName,
          shopName: appointment.shopName,
          appointmentDate: appointment.appointmentDate,
          startTime: appointment.startTime,
          finalPrice: appointment.finalPrice,
        })
      );
    }

    return NextResponse.json({
      success: true,
      message: "Appointment cancelled",
      appointment,
    });
  } catch (error) {
    console.error(
      "Cancel appointment error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Failed to cancel appointment",
      },
      { status: 500 }
    );
  }
}
