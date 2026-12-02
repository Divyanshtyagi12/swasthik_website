/*
 * One-off: shops created before onboarding existed have no status, and
 * customers now only see approved shops. Marks those shops approved.
 *
 *   npm run shops:approve-existing
 */

import mongoose from "mongoose";

import { connectDB } from "@/lib/mongodb/connection";

import Shop from "@/models/shop";

async function main() {
  await connectDB();

  const result = await Shop.updateMany(
    { status: { $exists: false } },
    { $set: { status: "approved", reviewedAt: new Date() } }
  );

  console.log(`${result.modifiedCount} existing shops marked approved`);
}

main()
  .catch((error) => {
    console.error("Failed:", error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
