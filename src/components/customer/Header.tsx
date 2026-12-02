"use client";

import Link from "next/link";

import { useAuthUser } from "@/lib/auth/useAuthUser";

export default function Header() {
  const { user, loading } = useAuthUser();

  return (
    <header className="border-b bg-white print:hidden">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
        <Link href="/" className="text-lg font-bold">
          Swasthik
        </Link>

        {!loading && (
          <div className="flex items-center gap-5 text-sm font-medium">
            <Link href="/partner" className="hover:text-blue-600">
              List your centre
            </Link>

            {user ? (
              <>
                <Link href="/profile#bookings" className="hover:text-blue-600">
                  My Bookings
                </Link>

                <Link href="/records" className="hover:text-blue-600">
                  Health Records
                </Link>

                <Link href="/profile" className="hover:text-blue-600">
                  Profile
                </Link>
              </>
            ) : (
              <Link href="/login" className="hover:text-blue-600">
                Login
              </Link>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
