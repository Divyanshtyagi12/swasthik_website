
import { NextRequest, NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { connectDB } from "@/lib/mongodb/connection";
import User from "@/models/user";

const MAX_NAME_LENGTH = 100;

export async function GET() {
  try {
    await connectDB();

    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized",
        },
        {
          status: 401,
        }
      );
    }

    return NextResponse.json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Profile fetch error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch profile",
      },
      {
        status: 500,
      }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await connectDB();

    // --------------------------------
    // GET LOGGED-IN USER
    // --------------------------------

    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized",
        },
        {
          status: 401,
        }
      );
    }

    // --------------------------------
    // VALIDATE NAME
    // --------------------------------

    const body = await request.json().catch(() => null);

    const name =
      typeof body?.name === "string" ? body.name.trim() : "";

    if (!name || name.length > MAX_NAME_LENGTH) {
      return NextResponse.json(
        {
          success: false,
          message: "Please enter a valid name",
        },
        {
          status: 400,
        }
      );
    }

    // --------------------------------
    // UPDATE USER
    // --------------------------------

    const user = await User.findByIdAndUpdate(
      currentUser._id,
      { $set: { name } },
      { returnDocument: "after" }
    );

    return NextResponse.json({
      success: true,
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    console.error("Profile update error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to update profile",
      },
      {
        status: 500,
      }
    );
  }
}
