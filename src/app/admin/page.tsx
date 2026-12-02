"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { useAdminUser } from "@/components/admin/AdminProvider";
import { authFetch } from "@/lib/auth/authFetch";
import { formatDate } from "@/lib/format";
import {
  BUSINESS_TYPE_LABELS,
  BusinessType,
  SHOP_STATUS_LABELS,
  SHOP_STATUS_STYLES,
  ShopStatus,
} from "@/types/shop";

interface WaitingShop {
  _id: string;
  name: string;
  status: ShopStatus;
  submittedAt?: string;
  businessType?: BusinessType;
  address?: { city: string };
}

interface Stats {
  shops: Record<string, number>;
  users: Record<string, number>;
  bookings: Record<string, number>;
  bookingsToday: number;
  waiting: WaitingShop[];
}

const sum = (counts: Record<string, number>) =>
  Object.values(counts).reduce((total, count) => total + count, 0);

function StatCard({
  label,
  value,
  detail,
  href,
  highlight = false,
}: {
  label: string;
  value: number;
  detail?: string;
  href: string;
  highlight?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`rounded-lg border p-4 hover:bg-gray-50 ${
        highlight ? "border-yellow-400 bg-yellow-50" : ""
      }`}
    >
      <p className="text-sm text-gray-600">{label}</p>
      <p className="mt-1 text-3xl font-semibold">{value}</p>
      {detail && <p className="mt-1 text-xs text-gray-500">{detail}</p>}
    </Link>
  );
}

export default function AdminDashboardPage() {
  const user = useAdminUser();

  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setStats(await authFetch<Stats>(user, "/api/admin/stats"));
      } catch (error) {
        setError(
          error instanceof Error ? error.message : "Something went wrong"
        );
      }
    };

    load();
  }, [user]);

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  if (!stats) {
    return <p>Loading...</p>;
  }

  const toReview = (stats.shops.pending || 0) + (stats.shops.under_review || 0);

  return (
    <>
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Applications to review"
          value={toReview}
          detail={`${stats.shops.pending || 0} pending · ${stats.shops.under_review || 0} under review`}
          href="/admin/shops?status=pending"
          highlight={toReview > 0}
        />
        <StatCard
          label="Live shops"
          value={stats.shops.approved || 0}
          detail={`${stats.shops.suspended || 0} suspended · ${stats.shops.draft || 0} drafts`}
          href="/admin/shops?status=approved"
        />
        <StatCard
          label="Users"
          value={sum(stats.users)}
          detail={`${stats.users.shop_owner || 0} shop owners · ${stats.users.admin || 0} admins`}
          href="/admin/users"
        />
        <StatCard
          label="Bookings today"
          value={stats.bookingsToday}
          detail={`${sum(stats.bookings)} bookings in total`}
          href="/admin/bookings"
        />
      </div>

      <section className="rounded-lg border p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Waiting longest</h2>

          <Link
            href="/admin/shops?status=pending"
            className="text-sm font-medium text-blue-600 underline"
          >
            All applications
          </Link>
        </div>

        {stats.waiting.length === 0 ? (
          <p className="mt-4 text-sm text-gray-600">
            No applications are waiting for review.
          </p>
        ) : (
          <ul className="mt-4 divide-y">
            {stats.waiting.map((shop) => (
              <li key={shop._id}>
                <Link
                  href={`/admin/shops/${shop._id}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 hover:bg-gray-50"
                >
                  <div>
                    <p className="font-medium">{shop.name}</p>
                    <p className="text-sm text-gray-600">
                      {[
                        shop.businessType && BUSINESS_TYPE_LABELS[shop.businessType],
                        shop.address?.city,
                        shop.submittedAt &&
                          `submitted ${formatDate(shop.submittedAt)}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>

                  <span
                    className={`rounded px-2 py-1 text-xs font-medium ${SHOP_STATUS_STYLES[shop.status]}`}
                  >
                    {SHOP_STATUS_LABELS[shop.status]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
