import { NextResponse } from "next/server";

import { distanceKm, hasCoordinates, isValidCoordinates } from "@/lib/geo/distance";
import { connectDB } from "@/lib/mongodb/connection";
import { parseQuery, searchCentre } from "@/lib/search/shopSearch";
import { PUBLIC_SHOP_FIELDS, PUBLIC_SHOP_FILTER } from "@/lib/shops/shopRules";

import Shop from "@/models/shop";
import Service from "@/models/service";
import ShopService from "@/models/shopservice";

const POPULAR_COUNT = 5;

/*
 * GET ?q=sugar&lat=28.98&lng=77.70: approved shops.
 *
 * q searches test names and categories, and centre names and areas
 * (see shopSearch.ts). With the customer's location, each shop gets
 * distanceKm and the nearest come first; shops without a map pin go
 * last. popular lists the tests offered by the most centres, for
 * search suggestions.
 */

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;

    const lat = Number(params.get("lat"));
    const lng = Number(params.get("lng"));

    const origin =
      params.has("lat") && params.has("lng") && isValidCoordinates(lat, lng)
        ? { latitude: lat, longitude: lng }
        : null;

    const terms = parseQuery(params.get("q") || "");

    await connectDB();

    const shops = await Shop.find(PUBLIC_SHOP_FILTER)
      .select(PUBLIC_SHOP_FIELDS)
      .lean();

    const all = await Promise.all(
      shops.map(async (shop) => {
        const services = await ShopService.find({
          shopId: shop._id,
          isAvailable: true,
        })
          .populate({
            path: "serviceId",
            model: Service,
          })
          .lean();

        return {
          ...shop,
          services,
          distanceKm:
            origin && hasCoordinates(shop.address)
              ? Math.round(distanceKm(origin, shop.address) * 100) / 100
              : null,
        };
      })
    );

    // Tests offered by the most centres, from the full list so the
    // suggestions don't change while the customer types.
    const offeredBy = new Map<string, number>();

    for (const shop of all) {
      for (const service of shop.services) {
        const name = (service.serviceId as unknown as { name?: string } | null)?.name;

        if (name) {
          offeredBy.set(name, (offeredBy.get(name) || 0) + 1);
        }
      }
    }

    const popular = [...offeredBy.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, POPULAR_COUNT)
      .map(([name]) => name);

    const result = all.flatMap((shop) => {
      const services = searchCentre(
        shop,
        shop.services as unknown as { serviceId: { name: string; category?: string } | null }[],
        terms
      );

      return services ? [{ ...shop, services }] : [];
    });

    if (origin) {
      result.sort(
        (a, b) =>
          (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)
      );
    }

    return NextResponse.json({
      success: true,
      shops: result,
      popular,
    });
  } catch (error) {
    console.error("Shops API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch shops",
      },
      {
        status: 500,
      }
    );
  }
}
