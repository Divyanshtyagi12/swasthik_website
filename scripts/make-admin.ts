/*
 * Gives an existing user the admin role, so they can review shops at
 * /admin/shops. Log in to the app once first so the user exists.
 *
 *   npm run make-admin -- you@gmail.com
 *   npm run make-admin -- +919876543210
 */

import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb/connection";

import User from "@/models/user";

async function main() {
  const identifier = process.argv[2]?.trim();

  if (!identifier) {
    console.error("Usage: npm run make-admin -- <email or +91 phone number>");
    process.exitCode = 1;
    return;
  }

  await connectDB();

  const user = await User.findOneAndUpdate(
    identifier.includes("@")
      ? { email: identifier.toLowerCase() }
      : { phoneNumber: identifier },
    { $set: { role: "admin" } },
    { returnDocument: "after" }
  );

  if (!user) {
    console.error(
      `No user found for ${identifier}. Log in to the app once with that account first.`
    );
    process.exitCode = 1;
    return;
  }

  console.log(`${user.name || identifier} is now an admin`);
}

main()
  .catch((error) => {
    console.error("Failed:", error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
