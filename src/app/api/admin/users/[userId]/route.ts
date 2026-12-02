import mongoose from "mongoose";
import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { requireAdmin } from "@/lib/auth/requireAdmin";
import { connectDB } from "@/lib/mongodb/connection";

import User from "@/models/user";

interface RouteParams {
  params: Promise<{
    userId: string;
  }>;
}

/*
 * PATCH { isActive }: block or unblock an account. A blocked user
 * can't use anything that needs a login.
 */

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const { userId } = await params;

    await connectDB();

    const admin = await requireAdmin();

    if ("error" in admin) {
      return admin.error;
    }

    if (!mongoose.isValidObjectId(userId)) {
      return jsonError("User not found", 404);
    }

    const body = await request.json().catch(() => null);

    if (typeof body?.isActive !== "boolean") {
      return jsonError("isActive must be true or false", 400);
    }

    if (admin.user._id.equals(userId)) {
      return jsonError("You can't block your own account", 400);
    }

    // Admins can't block each other; remove the admin role in the
    // database first if that's ever needed.
    const user = await User.findOneAndUpdate(
      { _id: userId, role: { $ne: "admin" } },
      { $set: { isActive: body.isActive } },
      { returnDocument: "after" }
    )
      .select("name email phoneNumber role isActive createdAt")
      .lean();

    if (!user) {
      return (await User.exists({ _id: userId }))
        ? jsonError("Admin accounts can't be blocked", 403)
        : jsonError("User not found", 404);
    }

    return NextResponse.json({ success: true, user });
  } catch (error) {
    console.error("Admin user update error:", error);

    return jsonError("Failed to update the user", 500);
  }
}
