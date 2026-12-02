import mongoose from "mongoose";
import { after, NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { hasAppointmentStarted } from "@/lib/appointments/hasAppointmentStarted";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import {
  sendBookingCancelledByCentre,
  sendBookingConfirmed,
} from "@/lib/email/bookingEmails";
import { connectDB } from "@/lib/mongodb/connection";
import { getOwnerShop } from "@/lib/shops/getOwnerShop";

import Appointment, { AppointmentStatus } from "@/models/Appointment";
import User from "@/models/user";

interface RouteParams {
  params: Promise<{
    appointmentId: string;
  }>;
}

/*
 * What a centre can do with a booking, and from which statuses.
 * "started" is whether the appointment time has passed.
 */

const ACTIONS = {
  confirm: { from: ["pending"], to: "confirmed", started: false },
  complete: { from: ["pending", "confirmed"], to: "completed", started: true },
  cancel: { from: ["pending", "confirmed"], to: "cancelled", started: false },
} as const satisfies Record<
  string,
  { from: AppointmentStatus[]; to: AppointmentStatus; started: boolean }
>;

type Action = keyof typeof ACTIONS;

function isAction(value: unknown): value is Action {
  return typeof value === "string" && Object.hasOwn(ACTIONS, value);
}

/*
 * POST { action, reason }: confirm, complete or cancel a booking at
 * the owner's shop. Cancelling needs a reason, which the customer sees.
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

    const body = await request.json().catch(() => null);

    const action = body?.action;

    if (!isAction(action)) {
      return jsonError("Unknown action", 400);
    }

    const reason =
      typeof body?.reason === "string" ? body.reason.trim().slice(0, 500) : "";

    if (action === "cancel" && !reason) {
      return jsonError("Tell the customer why the booking is cancelled", 400);
    }

    // Filtering by shopId means another centre's booking looks
    // the same as one that doesn't exist.
    const existing = await Appointment.findOne({
      _id: appointmentId,
      shopId: shop._id,
    }).lean();

    if (!existing) {
      return jsonError("Booking not found", 404);
    }

    const rule = ACTIONS[action];

    const started = hasAppointmentStarted(
      existing.appointmentDate,
      existing.startTime
    );

    if (rule.started && !started) {
      return jsonError(
        "A booking can be marked completed once its time has passed",
        409
      );
    }

    if (!rule.started && started) {
      return jsonError("This appointment has already started", 409);
    }

    const now = new Date();

    const fields =
      action === "confirm"
        ? { confirmedAt: now }
        : action === "complete"
          ? { completedAt: now }
          : {
              cancelledAt: now,
              cancelledBy: "shop",
              cancellationReason: reason,
            };

    // The status is checked in the update itself, so a customer
    // cancelling at the same moment isn't overwritten.
    const booking = await Appointment.findOneAndUpdate(
      {
        _id: appointmentId,
        shopId: shop._id,
        status: { $in: rule.from },
      },
      { $set: { status: rule.to, ...fields } },
      { returnDocument: "after" }
    )
      .populate({
        path: "userId",
        model: User,
        select: "name email phoneNumber",
      })
      .lean();

    if (!booking) {
      return jsonError(
        "This booking has changed. Refresh to see its current status.",
        409
      );
    }

    /*
     * Email the customer after responding. Phone login accounts
     * have no email address.
     */

    const customer = booking.userId as unknown as {
      name?: string;
      email?: string;
    } | null;

    if (customer?.email && action !== "complete") {
      const details = {
        to: customer.email,
        customerName: customer.name,
        serviceName: booking.serviceName,
        shopName: booking.shopName,
        shopPhoneNumber: shop.phoneNumber,
        shopAddress: shop.address,
        appointmentDate: booking.appointmentDate,
        startTime: booking.startTime,
        finalPrice: booking.finalPrice,
      };

      after(() =>
        action === "confirm"
          ? sendBookingConfirmed(details)
          : sendBookingCancelledByCentre({ ...details, reason })
      );
    }

    return NextResponse.json({ success: true, booking });
  } catch (error) {
    console.error("Partner booking status error:", error);

    return jsonError("Failed to update the booking", 500);
  }
}
