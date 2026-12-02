import { NextResponse } from "next/server";

export function jsonError(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}
