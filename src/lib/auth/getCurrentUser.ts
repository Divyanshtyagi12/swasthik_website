
import { cookies, headers } from "next/headers";

import { adminAuth } from "@/lib/firebase/admin";
import User from "@/models/user";

export async function getCurrentUser() {
  try {
    const headerStore = await headers();

    const authorization = headerStore.get("authorization");

    let idToken: string | null = null;

    // Option 1:
    // Authorization: Bearer <firebase-id-token>
    if (authorization?.startsWith("Bearer ")) {
      idToken = authorization.substring(7);
    }

    // Option 2:
    // Firebase token stored in cookie
    if (!idToken) {
      const cookieStore = await cookies();

      idToken =
        cookieStore.get("firebaseIdToken")?.value ||
        cookieStore.get("idToken")?.value ||
        null;
    }

    if (!idToken) {
      return null;
    }

    // Verify Firebase token
    const decodedToken =
      await adminAuth.verifyIdToken(idToken);

    // Find corresponding MongoDB user
    const user = await User.findOne({
      firebaseUid: decodedToken.uid,
      isActive: true,
    }).lean();

    if (!user) {
      return null;
    }

    return user;
  } catch (error) {
    console.error("getCurrentUser error:", error);

    return null;
  }
}

