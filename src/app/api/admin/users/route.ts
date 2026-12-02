import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { requireAdmin } from "@/lib/auth/requireAdmin";
import { connectDB } from "@/lib/mongodb/connection";

import User, { UserRole } from "@/models/user";

const ROLES: UserRole[] = [
  "customer",
  "shop_owner",
  "shop_manager",
  "shop_staff",
  "admin",
];

const LIMIT = 100;

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/*
 * GET ?q=asha&role=customer: newest users first, up to LIMIT.
 */

export async function GET(request: Request) {
  try {
    await connectDB();

    const admin = await requireAdmin();

    if ("error" in admin) {
      return admin.error;
    }

    const params = new URL(request.url).searchParams;

    const q = params.get("q")?.trim().slice(0, 100);
    const role = params.get("role") as UserRole | null;

    const filter: Record<string, unknown> = {};

    if (role && ROLES.includes(role)) {
      filter.role = role;
    }

    if (q) {
      const pattern = new RegExp(escapeRegex(q), "i");

      filter.$or = [
        { name: pattern },
        { email: pattern },
        { phoneNumber: pattern },
      ];
    }

    const users = await User.find(filter)
      .select("name email phoneNumber role isActive createdAt")
      .sort({ createdAt: -1 })
      .limit(LIMIT)
      .lean();

    return NextResponse.json({ success: true, users, limit: LIMIT });
  } catch (error) {
    console.error("Admin users error:", error);

    return jsonError("Failed to load users", 500);
  }
}
