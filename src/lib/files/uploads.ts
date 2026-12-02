/*
 * Checks for uploaded PDFs and images, shared by shop documents and
 * health records.
 */

export const UPLOAD_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
];

// The browser-reported type is easy to fake, so check the file's
// first bytes match it too.
function matchesSignature(bytes: Buffer, mimeType: string) {
  switch (mimeType) {
    case "application/pdf":
      return bytes.subarray(0, 5).toString("latin1") === "%PDF-";
    case "image/png":
      return bytes
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case "image/jpeg":
      return bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
    default:
      return false;
  }
}

export type UploadResult =
  | { file: File; data: Buffer }
  | { error: string };

/*
 * Reads and checks a file from form data. Returns the bytes, or the
 * message to show the user.
 */

export async function readUpload(
  value: FormDataEntryValue | null | undefined,
  maxBytes: number
): Promise<UploadResult> {
  if (!(value instanceof File) || value.size === 0) {
    return { error: "Choose a file to upload" };
  }

  if (value.size > maxBytes) {
    return { error: `Files must be ${maxBytes / 1024 / 1024} MB or smaller` };
  }

  const data = Buffer.from(await value.arrayBuffer());

  if (
    !UPLOAD_MIME_TYPES.includes(value.type) ||
    !matchesSignature(data, value.type)
  ) {
    return { error: "Only PDF, JPG and PNG files can be uploaded" };
  }

  return { file: value, data };
}

/*
 * Headers for sending a stored file back. "inline" opens it in the
 * browser; "attachment" downloads it.
 */

export function fileResponseHeaders(
  file: { fileName: string; mimeType: string; size: number },
  disposition: "inline" | "attachment" = "inline"
) {
  return {
    "Content-Type": file.mimeType,
    "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
    "Content-Length": String(file.size),
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
  };
}
