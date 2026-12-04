import { NextRequest, NextResponse } from "next/server";

/*
 * Lets the Expo website, which runs on a different address, call the API.
 * The Android and iOS apps don't need this: CORS only applies to browsers.
 *
 * CORS_ALLOWED_ORIGINS is a comma-separated list, for example
 * "https://swasthik.example,https://www.swasthik.example". In development
 * any localhost port is allowed too.
 */

const ALLOWED_ORIGINS = (process.env.CORS_ALLOWED_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

function isAllowedOrigin(origin: string) {
  return (
    ALLOWED_ORIGINS.includes(origin) ||
    (process.env.NODE_ENV === "development" &&
      /^http:\/\/localhost:\d+$/.test(origin))
  );
}

export function proxy(request: NextRequest) {
  const origin = request.headers.get("origin");

  const isPreflight =
    request.method === "OPTIONS" &&
    request.headers.has("access-control-request-method");

  const response = isPreflight
    ? new NextResponse(null, { status: 204 })
    : NextResponse.next();

  // The answer depends on who asks, so caches must not share it.
  response.headers.append("Vary", "Origin");

  if (origin && isAllowedOrigin(origin)) {
    response.headers.set("Access-Control-Allow-Origin", origin);

    if (isPreflight) {
      response.headers.set(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, PATCH, DELETE"
      );
      response.headers.set(
        "Access-Control-Allow-Headers",
        "Authorization, Content-Type"
      );
      response.headers.set("Access-Control-Max-Age", "600");
    }
  }

  return response;
}

export const config = {
  matcher: "/api/:path*",
};
