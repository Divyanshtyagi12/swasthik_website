"use client";

import { useState } from "react";
import type { User } from "firebase/auth";

import RiskMeter from "@/components/records/RiskMeter";
import { downloadAuthFile, openAuthFile } from "@/lib/auth/authFetch";
import { formatDate } from "@/lib/format";
import { HealthRecordItem } from "@/types/records";

export default function RecordCard({
  user,
  record,
  onDelete,
}: {
  user: User;
  record: HealthRecordItem;
  onDelete: (record: HealthRecordItem) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const fileUrl = `/api/records/${record._id}/file`;

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError("");

    try {
      await task();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="rounded-xl border bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold">{record.title}</h3>

          <p className="mt-0.5 text-sm text-gray-700">
            {formatDate(record.recordDate, "UTC")}
          </p>

          {record.providerName && (
            <p className="text-sm text-gray-600">{record.providerName}</p>
          )}

          <p className="mt-1 text-xs text-gray-500">
            {record.source === "centre"
              ? "From your Swasthik booking"
              : "Added by you"}
          </p>
        </div>

        {record.riskLevel && (
          <div className="shrink-0 text-right">
            <p className="mb-1 text-xs text-gray-500">Lab summary</p>
            <RiskMeter level={record.riskLevel} />
          </div>
        )}
      </div>

      {record.notes && (
        <p className="mt-3 rounded bg-gray-50 p-2 text-sm text-gray-700">
          {record.notes}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            run(() => downloadAuthFile(user, `${fileUrl}?download=1`, record.fileName))
          }
          className="rounded-full border px-4 py-1.5 font-medium hover:bg-gray-50 disabled:text-gray-400"
        >
          Download
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => run(() => openAuthFile(user, fileUrl))}
          className="rounded-full border px-4 py-1.5 font-medium hover:bg-gray-50 disabled:text-gray-400"
        >
          View {record.kind === "report" ? "report" : "prescription"}
        </button>

        {record.source === "customer" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (window.confirm(`Delete "${record.title}"?`)) {
                run(() => onDelete(record));
              }
            }}
            className="ml-auto text-red-600 underline disabled:text-gray-400"
          >
            Delete
          </button>
        )}
      </div>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </li>
  );
}
