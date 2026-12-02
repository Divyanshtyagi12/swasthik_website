import type { User } from "firebase/auth";

/*
 * fetch() for the browser that sends the user's Firebase token and
 * throws the API's error message when the request fails.
 */

export async function authFetch<T = Record<string, unknown>>(
  user: User,
  url: string,
  init: RequestInit = {}
): Promise<T> {
  const idToken = await user.getIdToken();

  const headers = new Headers(init.headers);

  headers.set("Authorization", `Bearer ${idToken}`);

  // FormData sets its own multipart Content-Type.
  if (init.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, { ...init, headers });

  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.success === false) {
    throw new Error(result.message || "Something went wrong");
  }

  return result as T;
}

/*
 * Downloads a protected file (sent with the token) under fileName.
 */

export async function downloadAuthFile(
  user: User,
  url: string,
  fileName: string
) {
  const idToken = await user.getIdToken();

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${idToken}` },
  });

  if (!response.ok) {
    throw new Error("Could not download the file");
  }

  const objectUrl = URL.createObjectURL(await response.blob());

  const link = document.createElement("a");

  link.href = objectUrl;
  link.download = fileName;
  link.click();

  setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}

/*
 * Opens a protected file (sent with the token) in a new tab.
 */

export async function openAuthFile(user: User, url: string) {
  // Opened before the request so popup blockers treat it as a click.
  const tab = window.open("", "_blank");

  try {
    const idToken = await user.getIdToken();

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
    });

    if (!response.ok) {
      throw new Error("Could not open the document");
    }

    const objectUrl = URL.createObjectURL(await response.blob());

    if (tab) {
      tab.location.href = objectUrl;
    } else {
      window.location.href = objectUrl;
    }

    // Long enough for the tab to load the file.
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
  } catch (error) {
    tab?.close();

    throw error;
  }
}
