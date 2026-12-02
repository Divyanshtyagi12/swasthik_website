"use client";

import { FormEvent, useRef, useState } from "react";
import type { User } from "firebase/auth";

import { authFetch, openAuthFile } from "@/lib/auth/authFetch";
import {
  SHOP_DOCUMENT_TYPE_LABELS,
  SHOP_DOCUMENT_TYPES,
  ShopDocumentRecord,
} from "@/types/shop";

const MAX_BYTES = 2 * 1024 * 1024;

export function formatFileSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.ceil(bytes / 1024)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function DocumentList({
  user,
  documents,
  onDelete,
  deletingId,
}: {
  user: User;
  documents: ShopDocumentRecord[];
  onDelete?: (document: ShopDocumentRecord) => void;
  deletingId?: string | null;
}) {
  const [error, setError] = useState("");

  if (documents.length === 0) {
    return <p className="text-sm text-gray-600">No documents uploaded.</p>;
  }

  const view = async (document: ShopDocumentRecord) => {
    setError("");

    try {
      await openAuthFile(user, `/api/shop-documents/${document._id}`);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not open file");
    }
  };

  return (
    <>
      <ul className="divide-y rounded-lg border">
        {documents.map((document) => (
          <li
            key={document._id}
            className="flex items-center justify-between gap-3 p-3 text-sm"
          >
            <div>
              <p className="font-medium">
                {SHOP_DOCUMENT_TYPE_LABELS[document.type]}
              </p>
              <p className="text-gray-600">
                {document.fileName} · {formatFileSize(document.size)}
              </p>
            </div>

            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => view(document)}
                className="font-medium text-blue-600 underline"
              >
                View
              </button>

              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(document)}
                  disabled={Boolean(deletingId)}
                  className="font-medium text-red-600 underline disabled:text-gray-400"
                >
                  {deletingId === document._id ? "Deleting..." : "Delete"}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </>
  );
}

export default function ShopDocuments({
  user,
  documents,
  editable,
  onChange,
}: {
  user: User;
  documents: ShopDocumentRecord[];
  editable: boolean;
  onChange: (documents: ShopDocumentRecord[]) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);

  const [type, setType] = useState("");
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const upload = async (event: FormEvent) => {
    event.preventDefault();

    const file = fileInput.current?.files?.[0];

    setError("");

    if (!file) {
      setError("Choose a file to upload");
      return;
    }

    if (file.size > MAX_BYTES) {
      setError("Files must be 2 MB or smaller");
      return;
    }

    const formData = new FormData();

    formData.append("type", type);
    formData.append("file", file);

    setUploading(true);

    try {
      const result = await authFetch<{ document: ShopDocumentRecord }>(
        user,
        "/api/partner/shop/documents",
        { method: "POST", body: formData }
      );

      onChange([...documents, result.document]);

      setType("");

      if (fileInput.current) {
        fileInput.current.value = "";
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const remove = async (document: ShopDocumentRecord) => {
    if (!window.confirm(`Delete ${document.fileName}?`)) {
      return;
    }

    setError("");
    setDeletingId(document._id);

    try {
      await authFetch(user, `/api/partner/shop/documents/${document._id}`, {
        method: "DELETE",
      });

      onChange(documents.filter((item) => item._id !== document._id));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Delete failed");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">
        Upload your business registration and any lab registration or licence
        your state requires. Quality accreditations such as NABL are optional.
        PDF, JPG or PNG, up to 2 MB each.
      </p>

      <DocumentList
        user={user}
        documents={documents}
        onDelete={editable ? remove : undefined}
        deletingId={deletingId}
      />

      {editable && (
        <form
          onSubmit={upload}
          className="flex flex-wrap items-end gap-3 rounded-lg border border-dashed p-4"
        >
          <label className="block text-sm font-medium">
            Document type
            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
              required
              className="mt-1 block rounded border px-3 py-2"
            >
              <option value="">Choose one</option>
              {SHOP_DOCUMENT_TYPES.map((value) => (
                <option key={value} value={value}>
                  {SHOP_DOCUMENT_TYPE_LABELS[value]}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium">
            File
            <input
              ref={fileInput}
              type="file"
              accept="application/pdf,image/jpeg,image/png"
              required
              className="mt-1 block text-sm"
            />
          </label>

          <button
            type="submit"
            disabled={uploading}
            className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:bg-gray-400"
          >
            {uploading ? "Uploading..." : "Upload"}
          </button>
        </form>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
