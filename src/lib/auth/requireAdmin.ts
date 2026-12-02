import { jsonError } from "@/lib/api/jsonError";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";

/*
 * Returns the admin user, or the error response to send instead.
 * Call connectDB() first.
 */

export async function requireAdmin() {
  const user = await getCurrentUser();

  if (!user) {
    return { error: jsonError("Authentication required", 401) };
  }

  if (user.role !== "admin") {
    return { error: jsonError("Access denied", 403) };
  }

  return { user };
}
