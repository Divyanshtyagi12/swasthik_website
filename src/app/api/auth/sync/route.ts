
import { NextRequest, NextResponse } from "next/server";

import { verifyFirebaseToken } from "@/lib/firebase/verifyToken";
import { connectDB } from "@/lib/mongodb/connection";
import User from "@/models/user";

const DUPLICATE_KEY_ERROR = 11000;

export async function POST(request: NextRequest) {
  try {
    // --------------------------------
    // GET AUTHORIZATION HEADER
    // --------------------------------

    const authorization =
      request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        {
          success: false,
          message: "Authorization token is required",
        },
        {
          status: 401,
        }
      );
    }

    const idToken = authorization.substring(7);

    // --------------------------------
    // VERIFY FIREBASE TOKEN
    // --------------------------------

    const decodedToken = await verifyFirebaseToken(idToken);

    if (!decodedToken) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid or expired token",
        },
        {
          status: 401,
        }
      );
    }

    const firebaseUid = decodedToken.uid;

    const phoneNumber = decodedToken.phone_number;

    const email = decodedToken.email;

    const name = decodedToken.name;

    if (!phoneNumber && !email) {
      return NextResponse.json(
        {
          success: false,
          message: "Phone number or email not found",
        },
        {
          status: 400,
        }
      );
    }

    await connectDB();

    // --------------------------------
    // FIND OR CREATE USER
    // --------------------------------

    let user;

    try {
      user = await User.findOneAndUpdate(
        { firebaseUid },
        {
          $set: {
            ...(phoneNumber && { phoneNumber }),
            ...(email && { email }),
          },
          // A name from Google must not overwrite one the user has saved.
          $setOnInsert: {
            role: "customer",
            isActive: true,
            ...(name && { name }),
          },
        },
        { upsert: true, returnDocument: "after" }
      );
    } catch (error) {
      if (
        (error as { code?: number }).code !== DUPLICATE_KEY_ERROR
      ) {
        throw error;
      }

      // Lost a race with a parallel request for the same user.
      user = await User.findOne({ firebaseUid });

      // Otherwise the number belongs to a different Firebase account.
      if (!user) {
        return NextResponse.json(
          {
            success: false,
            message: "This phone number is already registered",
          },
          {
            status: 409,
          }
        );
      }
    }

    if (!user.isActive) {
      return NextResponse.json(
        {
          success: false,
          message: "This account has been deactivated",
        },
        {
          status: 403,
        }
      );
    }

    return NextResponse.json({
      success: true,
      message: "User synced successfully",
      user,
    });
  } catch (error) {
    console.error("Auth sync error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to sync user",
      },
      {
        status: 500,
      }
    );
  }
}
