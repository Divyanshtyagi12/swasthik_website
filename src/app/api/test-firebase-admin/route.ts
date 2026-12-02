import { NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase/admin";

export async function GET() {
  try {
    const result = await adminAuth.listUsers(1);

    return NextResponse.json({
      success: true,
      message: "Firebase Admin connected successfully",
      usersFound: result.users.length,
    });
  } catch (error) {
  console.error("Firebase Admin error:", error);

  return NextResponse.json(
    {
      success: false,
      message: error instanceof Error ? error.message : "Unknown error",
    },
    { status: 500 }
  );
}
}