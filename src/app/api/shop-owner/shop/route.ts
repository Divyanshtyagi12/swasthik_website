
import { NextResponse } from "next/server";

import { connectDB } from "@/lib/mongodb/connection";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";

import Shop from "@/models/shop";

export async function GET() {
  try {
    await connectDB();

    // --------------------------------
    // GET LOGGED-IN USER
    // --------------------------------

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

    // --------------------------------
    // CHECK ROLE
    // --------------------------------

    if (user.role !== "shop_owner") {
      return NextResponse.json(
        {
          success: false,
          message: "Access denied",
        },
        {
          status: 403,
        }
      );
    }

    // --------------------------------
    // GET OWNER'S SHOP
    // --------------------------------

    const shop = await Shop.findOne({
      ownerId: user._id,
      isActive: true,
    }).lean();

    if (!shop) {
      return NextResponse.json(
        {
          success: false,
          message: "No shop found for this owner",
        },
        {
          status: 404,
        }
      );
    }

    return NextResponse.json({
      success: true,
      shop,
    });
  } catch (error) {
    console.error("Shop owner API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch shop",
      },
      {
        status: 500,
      }
    );
  }
}

