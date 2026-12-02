import { NextResponse } from "next/server";

import { jsonError } from "@/lib/api/jsonError";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { readUpload } from "@/lib/files/uploads";
import { connectDB } from "@/lib/mongodb/connection";

import HealthRecord from "@/models/healthRecord";
import { RECORD_KINDS, RECORD_MAX_BYTES, RecordKind } from "@/types/records";

const MAX_RECORDS_PER_USER = 200;

const text = (value: FormDataEntryValue | null | undefined, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

/*
 * GET ?kind=report: the logged-in customer's records, newest first.
 */

export async function GET(request: Request) {
  try {
    await connectDB();

    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Authentication required", 401);
    }

    const kind = new URL(request.url).searchParams.get("kind") as RecordKind;

    const records = await HealthRecord.find({
      userId: user._id,
      ...(RECORD_KINDS.includes(kind) ? { kind } : {}),
    })
      .select("-uploadedBy -shopId")
      .sort({ recordDate: -1, createdAt: -1 })
      .lean();

    return NextResponse.json({ success: true, records });
  } catch (error) {
    console.error("Health records error:", error);

    return jsonError("Failed to load your records", 500);
  }
}

/*
 * POST (form data): the customer adds a report or prescription from
 * elsewhere. Fields: kind, title, recordDate (YYYY-MM-DD),
 * providerName, notes, file.
 */

export async function POST(request: Request) {
  try {
    await connectDB();

    const user = await getCurrentUser();

    if (!user) {
      return jsonError("Authentication required", 401);
    }

    const formData = await request.formData().catch(() => null);

    const kind = formData?.get("kind") as RecordKind;

    if (!RECORD_KINDS.includes(kind)) {
      return jsonError("Choose report or prescription", 400);
    }

    const title = text(formData?.get("title"), 150);

    if (!title) {
      return jsonError(
        kind === "report" ? "Enter the test name" : "Enter a title",
        400
      );
    }

    const dateText = text(formData?.get("recordDate"), 10);

    const recordDate = new Date(`${dateText}T00:00:00Z`);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText) || Number.isNaN(recordDate.getTime())) {
      return jsonError("Enter the date", 400);
    }

    // A day of slack for time zones.
    if (recordDate.getTime() > Date.now() + 24 * 60 * 60 * 1000) {
      return jsonError("The date can't be in the future", 400);
    }

    const upload = await readUpload(formData?.get("file"), RECORD_MAX_BYTES);

    if ("error" in upload) {
      return jsonError(upload.error, 400);
    }

    const count = await HealthRecord.countDocuments({ userId: user._id });

    if (count >= MAX_RECORDS_PER_USER) {
      return jsonError(
        `You can keep up to ${MAX_RECORDS_PER_USER} records. Delete some to add more.`,
        400
      );
    }

    const record = await HealthRecord.create({
      userId: user._id,
      kind,
      source: "customer",
      title,
      recordDate,
      providerName: text(formData?.get("providerName"), 150) || undefined,
      notes: text(formData?.get("notes"), 1000) || undefined,
      uploadedBy: user._id,
      fileName: upload.file.name.slice(0, 200) || "record",
      mimeType: upload.file.type,
      size: upload.file.size,
      data: upload.data,
    });

    return NextResponse.json(
      {
        success: true,
        record: {
          _id: record._id,
          kind: record.kind,
          source: record.source,
          title: record.title,
          recordDate: record.recordDate,
          providerName: record.providerName,
          notes: record.notes,
          fileName: record.fileName,
          mimeType: record.mimeType,
          size: record.size,
          createdAt: record.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Health record upload error:", error);

    return jsonError("Failed to save the record", 500);
  }
}
