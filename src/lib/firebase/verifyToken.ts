import { adminAuth } from "./admin";

export async function verifyFirebaseToken(token: string) {
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);

    return decodedToken;
  } catch (error) {
    console.error("Firebase token verification failed:", error);

    return null;
  }
}