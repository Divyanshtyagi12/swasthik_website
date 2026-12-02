"use client";

import { FormEvent, useRef, useState } from "react";
import type { User } from "firebase/auth";

import { authFetch } from "@/lib/auth/authFetch";
import { HealthRecordItem, RECORD_MAX_BYTES, RecordKind } from "@/types/records";

const inputClass = "mt-1 w-full rounded border bg-white px-3 py-2";

/*
 * Lets customers keep reports and prescriptions from outside Swasthik
 * alongside their bookings.
 */

export default function AddRecordForm({
  user,
  kind,
  onAdded,
  onClose,
}: {
  user: User;
  kind: RecordKind;
  onAdded: (record: HealthRecordItem) => void;
  onClose: () => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [recordDate, setRecordDate] = useState("");
  const [providerName, setProviderName] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isReport = kind === "report";

  // Today in India, as YYYY-MM-DD, so future dates can't be picked.
  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });

  const save = async (event: FormEvent) => {
    event.preventDefault();

    const file = fileInput.current?.files?.[0];

    setError("");

    if (!file) {
      setError("Choose a file");
      return;
    }

    if (file.size > RECORD_MAX_BYTES) {
      setError("Files must be 5 MB or smaller");
      return;
    }

    const formData = new FormData();

    formData.append("kind", kind);
    formData.append("title", title);
    formData.append("recordDate", recordDate);
    formData.append("providerName", providerName);
    formData.append("notes", notes);
    formData.append("file", file);

    setSaving(true);

    try {
      const result = await authFetch<{ record: HealthRecordItem }>(
        user,
        "/api/records",
        { method: "POST", body: formData }
      );

      onAdded(result.record);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={save}
      className="space-y-4 rounded-xl border border-dashed bg-white p-4"
    >
      <p className="font-semibold">
        {isReport ? "Add a test report" : "Add a prescription"}
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          {isReport ? "Test name" : "Title"}
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            maxLength={150}
            placeholder={
              isReport ? "Complete Blood Count (CBC)" : "Fever and cough"
            }
            className={inputClass}
          />
        </label>

        <label className="block text-sm font-medium">
          {isReport ? "Test date" : "Prescribed on"}
          <input
            type="date"
            value={recordDate}
            max={today}
            onChange={(event) => setRecordDate(event.target.value)}
            required
            className={inputClass}
          />
        </label>

        <label className="block text-sm font-medium">
          {isReport ? "Lab or hospital" : "Doctor or clinic"}{" "}
          <span className="font-normal text-gray-500">(optional)</span>
          <input
            value={providerName}
            onChange={(event) => setProviderName(event.target.value)}
            maxLength={150}
            className={inputClass}
          />
        </label>

        <label className="block text-sm font-medium">
          File <span className="font-normal text-gray-500">(PDF, JPG or PNG, up to 5 MB)</span>
          <input
            ref={fileInput}
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            required
            className="mt-1 block w-full text-sm"
          />
        </label>
      </div>

      <label className="block text-sm font-medium">
        Notes <span className="font-normal text-gray-500">(optional)</span>
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={2}
          maxLength={1000}
          className={inputClass}
        />
      </label>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white disabled:bg-gray-400"
        >
          {saving ? "Saving..." : "Save"}
        </button>

        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="font-medium underline"
        >
          Cancel
        </button>

        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>
    </form>
  );
}
