"use client";

import { FormEvent, useRef, useState } from "react";
import type { User } from "firebase/auth";

import RiskMeter from "@/components/records/RiskMeter";
import { authFetch, openAuthFile } from "@/lib/auth/authFetch";
import {
  RECORD_MAX_BYTES,
  RISK_LEVEL_LABELS,
  RISK_LEVELS,
  RiskLevel,
} from "@/types/records";

export interface BookingReportInfo {
  _id: string;
  riskLevel?: RiskLevel;
  fileName: string;
}

/*
 * On a completed booking: upload the test report, or see and replace
 * the one already shared with the customer.
 */

export default function BookingReport({
  user,
  appointmentId,
  report,
  onUploaded,
}: {
  user: User;
  appointmentId: string;
  report: BookingReportInfo | null;
  onUploaded: (report: BookingReportInfo) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(!report);
  const [riskLevel, setRiskLevel] = useState<RiskLevel | "">(
    report?.riskLevel || ""
  );
  const [notes, setNotes] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const upload = async (event: FormEvent) => {
    event.preventDefault();

    const file = fileInput.current?.files?.[0];

    setError("");

    if (!file) {
      setError("Choose the report file");
      return;
    }

    if (file.size > RECORD_MAX_BYTES) {
      setError("Files must be 5 MB or smaller");
      return;
    }

    const formData = new FormData();

    formData.append("file", file);
    formData.append("riskLevel", riskLevel);
    formData.append("notes", notes);

    setUploading(true);

    try {
      const result = await authFetch<{ report: BookingReportInfo }>(
        user,
        `/api/partner/bookings/${appointmentId}/report`,
        { method: "POST", body: formData }
      );

      onUploaded(result.report);
      setOpen(false);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const view = async () => {
    if (!report) {
      return;
    }

    setError("");

    try {
      await openAuthFile(user, `/api/records/${report._id}/file`);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not open file");
    }
  };

  return (
    <div className="mt-3 rounded border bg-gray-50 p-3 text-sm">
      {report && (
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-medium text-green-700">
            ✓ Report shared with the customer
          </span>

          <RiskMeter level={report.riskLevel} />

          <button
            type="button"
            onClick={view}
            className="font-medium text-blue-600 underline"
          >
            View
          </button>

          {!open && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="font-medium text-gray-700 underline"
            >
              Replace
            </button>
          )}
        </div>
      )}

      {open && (
        <form onSubmit={upload} className={report ? "mt-3 space-y-3" : "space-y-3"}>
          <p className="font-medium">
            {report ? "Replace the report" : "Upload the test report"}
          </p>

          <div className="flex flex-wrap items-end gap-3">
            <label className="block">
              Result summary
              <select
                value={riskLevel}
                onChange={(event) => setRiskLevel(event.target.value as RiskLevel)}
                required
                className="mt-1 block rounded border bg-white px-3 py-2"
              >
                <option value="">Choose one</option>
                {RISK_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {RISK_LEVEL_LABELS[level]}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              Report file (PDF, JPG or PNG, up to 5 MB)
              <input
                ref={fileInput}
                type="file"
                accept="application/pdf,image/jpeg,image/png"
                required
                className="mt-1 block"
              />
            </label>
          </div>

          <label className="block">
            Note for the customer{" "}
            <span className="text-gray-500">(optional)</span>
            <input
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              maxLength={1000}
              placeholder="For example: please consult your doctor about the sugar levels"
              className="mt-1 w-full rounded border bg-white px-3 py-2"
            />
          </label>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={uploading}
              className="rounded bg-blue-600 px-4 py-2 font-medium text-white disabled:bg-gray-400"
            >
              {uploading ? "Uploading..." : "Share report"}
            </button>

            {report && (
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="font-medium underline"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {error && <p className="mt-2 text-red-600">{error}</p>}
    </div>
  );
}
