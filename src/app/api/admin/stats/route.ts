import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { requireAdmin } from "@/lib/auth/requireAdmin";
import { connectDB } from "@/lib/mongodb/connection";

import Appointment from "@/models/Appointment";
import Shop from "@/models/shop";
import User from "@/models/user";

interface CountRow {
  _id: string;
  count: number;
}

const groupBy = (field: string) => [
  { $group: { _id: `$${field}`, count: { $sum: 1 } } },
];

const toCounts = (rows: CountRow[]): Record<string, number> =>
  Object.fromEntries(rows.map(({ _id, count }) => [_id, count]));

/*
 * GET: numbers for the admin dashboard, plus the applications
 * waiting longest.
 */

export async function GET() {
  try {
    await connectDB();

    const admin = await requireAdmin();

    if ("error" in admin) {
      return admin.error;
    }

    // Appointment dates are stored as midnight UTC of the booked day.
    const today = new Date(
      `${new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })}T00:00:00Z`
    );

    const [shops, users, bookings, bookingsToday, waiting] = await Promise.all([
      Shop.aggregate<CountRow>(groupBy("status")).then(toCounts),
      User.aggregate<CountRow>(groupBy("role")).then(toCounts),
      Appointment.aggregate<CountRow>(groupBy("status")).then(toCounts),

      Appointment.countDocuments({
        appointmentDate: today,
        status: { $in: ["pending", "confirmed"] },
      }),

      Shop.find({ status: { $in: ["pending", "under_review"] } })
        .sort({ submittedAt: 1 })
        .limit(5)
        .select("name status submittedAt address.city businessType")
        .lean(),
    ]);

    return NextResponse.json({
      success: true,
      shops,
      users,
      bookings,
      bookingsToday,
      waiting,
    });
  } catch (error) {
    console.error("Admin stats error:", error);

    return jsonError("Failed to load dashboard", 500);
  }
}
