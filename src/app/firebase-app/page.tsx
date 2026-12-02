"use client";

import { auth } from "@/lib/firebase/client";

export default function FirebaseTestPage() {
  return (
    <main className="p-10">
      <h1 className="text-2xl font-bold">
        Firebase Connected
      </h1>

      <p className="mt-4">
        Firebase Auth instance: {auth ? "Available" : "Not available"}
      </p>
    </main>
  );
}