import { NextResponse } from "next/server";

import { connectDB } from "@/lib/mongodb/connection";
import { PUBLIC_SHOP_FIELDS, PUBLIC_SHOP_FILTER } from "@/lib/shops/shopRules";

import Shop from "@/models/shop";
import Service from "@/models/service";
import ShopService from "@/models/shopservice";

interface RouteParams {
  params: Promise<{
    shopId: string;
    serviceId: string;
  }>;
}

export async function GET(
  request: Request,
  { params }: RouteParams
) {
  try {
    const { shopId, serviceId } = await params;

    await connectDB();

    const shopService = await ShopService.findOne({
      shopId,
      serviceId,
      isAvailable: true,
    })
      .populate({
        path: "serviceId",
        model: Service,
      })
      // shopId comes back null unless the shop is approved.
      .populate({
        path: "shopId",
        model: Shop,
        match: PUBLIC_SHOP_FILTER,
        select: PUBLIC_SHOP_FIELDS,
      })
      .lean();

    if (!shopService || !shopService.shopId) {
      return NextResponse.json(
        {
          success: false,
          message: "Service not available at this shop",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: shopService,
    });
  } catch (error) {
    console.error("Service details API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch service details",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}