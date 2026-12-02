import { NextRequest, NextResponse } from "next/server";

import { connectDB } from "@/lib/mongodb/connection";
import { adminAuth } from "@/lib/firebase/admin";
import User from "@/models/user";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { idToken } = body;

    if (!idToken) {
      return NextResponse.json(
        {
          success: false,
          message: "ID token is required",
        },
        {
          status: 400,
        }
      );
    }

    // Verify Firebase token
    const decodedToken = await adminAuth.verifyIdToken(idToken);

    const firebaseUid = decodedToken.uid;
    const phoneNumber = decodedToken.phone_number;

    if (!phoneNumber) {
      return NextResponse.json(
        {
          success: false,
          message: "Phone number not found",
        },
        {
          status: 400,
        }
      );
    }

    await connectDB();

    // Find existing user
    let user = await User.findOne({
      firebaseUid,
    });

    // Create user if first login
    if (!user) {
      user = await User.create({
        firebaseUid,
        phoneNumber,
        role: "customer",
        isActive: true,
      });
    }

    return NextResponse.json({
      success: true,
      message: "Login successful",
      user: {
        id: user._id,
        firebaseUid: user.firebaseUid,
        phoneNumber: user.phoneNumber,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Authentication failed",
      },
      {
        status: 401,
      }
    );
  }
}