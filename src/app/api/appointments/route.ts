import { after, NextResponse } from "next/server";

import { connectDB } from "@/lib/mongodb/connection";
import { sendBookingReceived } from "@/lib/email/bookingEmails";
import { PUBLIC_SHOP_FILTER } from "@/lib/shops/shopRules";

import { adminAuth } from "@/lib/firebase/admin";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";

import User from "@/models/user";
import Shop from "@/models/shop";
import Service from "@/models/service";
import ShopService from "@/models/shopservice";
import Appointment from "@/models/Appointment";

interface AppointmentRequest {
  shopId: string;
  serviceId: string;
  appointmentDate: string;
  startTime: string;
}

function addMinutesToTime(
  time: string,
  minutes: number
): string {
  const [hours, mins] = time.split(":").map(Number);

  const date = new Date();

  date.setHours(hours);
  date.setMinutes(mins + minutes);
  date.setSeconds(0);
  date.setMilliseconds(0);

  return date.toTimeString().slice(0, 5);
}

export async function GET() {
  try {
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

    const appointments = await Appointment.find({
      userId: user._id,
    })
      .sort({ appointmentDate: -1, startTime: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      appointments,
    });
  } catch (error) {
    console.error(
      "Fetch appointments error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch appointments",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    /*
     * 1. Get Firebase token
     */

    const authorization =
      request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        {
          success: false,
          message: "Authentication required",
        },
        { status: 401 }
      );
    }

    const idToken = authorization.split("Bearer ")[1];

    /*
     * 2. Verify Firebase user
     */

    const decodedToken =
      await adminAuth.verifyIdToken(idToken);

    const firebaseUid = decodedToken.uid;

    /*
     * 3. Parse request
     */

    const body =
      (await request.json()) as AppointmentRequest;

    const {
      shopId,
      serviceId,
      appointmentDate,
      startTime,
    } = body;

    if (
      !shopId ||
      !serviceId ||
      !appointmentDate ||
      !startTime
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "shopId, serviceId, appointmentDate and startTime are required",
        },
        { status: 400 }
      );
    }

    /*
     * 4. Connect MongoDB
     */

    await connectDB();

    /*
     * 5. Find MongoDB user
     */

    const user = await User.findOne({
      firebaseUid,
      isActive: true,
    });

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "User account not found",
        },
        { status: 404 }
      );
    }

    /*
     * 6. Find shop
     */

    const shop = await Shop.findOne({
      _id: shopId,
      ...PUBLIC_SHOP_FILTER,
    });

    if (!shop) {
      return NextResponse.json(
        {
          success: false,
          message: "Shop not found",
        },
        { status: 404 }
      );
    }

    /*
     * 7. Find service
     */

    const service = await Service.findOne({
      _id: serviceId,
      isActive: true,
    });

    if (!service) {
      return NextResponse.json(
        {
          success: false,
          message: "Service not found",
        },
        { status: 404 }
      );
    }

    /*
     * 8. Find shop-specific service
     */

    const shopService =
      await ShopService.findOne({
        shopId: shop._id,
        serviceId: service._id,
        isAvailable: true,
      });

    if (!shopService) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This service is not available at this shop",
        },
        { status: 404 }
      );
    }

    /*
     * 9. Calculate price on SERVER
     */

    const originalPrice = shopService.price;

    const discountPercentage =
      shopService.discountPercentage || 0;

    const finalPrice =
      originalPrice -
      (originalPrice * discountPercentage) / 100;

    /*
     * 10. Calculate end time
     */

    const endTime = addMinutesToTime(
      startTime,
      shopService.durationMinutes
    );

    /*
     * 11. Check whether slot is already booked
     */

    const existingAppointment =
      await Appointment.findOne({
        shopId: shop._id,
        appointmentDate: new Date(appointmentDate),
        startTime,
        status: {
          $in: ["pending", "confirmed"],
        },
      });

    if (existingAppointment) {
      return NextResponse.json(
        {
          success: false,
          message: "This time slot is already booked",
        },
        { status: 409 }
      );
    }

    /*
     * 12. Create appointment
     */

    const appointment =
      await Appointment.create({
        userId: user._id,

        shopId: shop._id,

        serviceId: service._id,

        appointmentDate:
          new Date(appointmentDate),

        startTime,

        endTime,

        serviceName: service.name,

        shopName: shop.name,

        originalPrice,

        discountPercentage,

        finalPrice,

        status: "pending",
      });

    /*
     * 13. Email the customer after responding.
     *
     * Phone login accounts have no email address.
     */

    const customerEmail = user.email;

    if (customerEmail) {
      after(() =>
        sendBookingReceived({
          to: customerEmail,
          customerName: user.name,
          serviceName: service.name,
          shopName: shop.name,
          shopPhoneNumber: shop.phoneNumber,
          shopAddress: shop.address,
          appointmentDate: appointment.appointmentDate,
          startTime,
          finalPrice,
        })
      );
    }

    /*
     * 14. Return appointment
     */

    return NextResponse.json(
      {
        success: true,
        message: "Appointment created successfully",
        appointment,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "Create appointment error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Failed to create appointment",
        error:
          error instanceof Error
            ? error.message
            : String(error),
      },
      { status: 500 }
    );
  }
}