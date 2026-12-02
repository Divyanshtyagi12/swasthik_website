"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { authFetch } from "@/lib/auth/authFetch";
import { useAuthUser } from "@/lib/auth/useAuthUser";

const AdminContext = createContext<User | null>(null);

/*
 * The logged-in admin's Firebase user, for sending requests. Admin pages
 * only render once AdminProvider has checked the role.
 */

export function useAdminUser() {
  const user = useContext(AdminContext);

  if (!user) {
    throw new Error("useAdminUser must be used inside AdminProvider");
  }

  return user;
}

type RoleCheck = { uid: string; isAdmin: boolean } | { error: string };

export default function AdminProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  const { user, loading } = useAuthUser();

  const [check, setCheck] = useState<RoleCheck | null>(null);

  useEffect(() => {
    if (loading) {
      return;
    }

    if (!user) {
      router.replace(
        `/login?next=${encodeURIComponent(window.location.pathname)}`
      );
      return;
    }

    const checkRole = async () => {
      try {
        const result = await authFetch<{ user: { role?: string } }>(
          user,
          "/api/auth/profile"
        );

        setCheck({ uid: user.uid, isAdmin: result.user.role === "admin" });
      } catch (error) {
        setCheck({
          error: error instanceof Error ? error.message : "Something went wrong",
        });
      }
    };

    checkRole();
  }, [user, loading, router]);

  if (check && "error" in check) {
    return <p className="text-red-600">{check.error}</p>;
  }

  // Still checking, or the check was for a previous login.
  if (!user || !check || check.uid !== user.uid) {
    return <p className="text-gray-600">Loading...</p>;
  }

  if (!check.isAdmin) {
    return (
      <div className="mx-auto max-w-md rounded-lg border p-6 text-center">
        <h1 className="text-xl font-bold">Access denied</h1>

        <p className="mt-2 text-sm text-gray-600">
          This area is for Swasthik admins. You&apos;re logged in as{" "}
          {user.email || user.phoneNumber}.
        </p>

        <Link
          href="/"
          className="mt-4 inline-block text-sm font-medium text-blue-600 underline"
        >
          Go to home page
        </Link>
      </div>
    );
  }

  return (
    <AdminContext.Provider value={user}>{children}</AdminContext.Provider>
  );
}
