"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";

import { useAdminUser } from "@/components/admin/AdminProvider";
import { authFetch } from "@/lib/auth/authFetch";
import {
  BUSINESS_TYPE_LABELS,
  SHOP_STATUS_LABELS,
  SHOP_STATUSES,
  ShopOwnerSummary,
  ShopRecord,
  ShopStatus,
} from "@/types/shop";

type AdminShop = Omit<ShopRecord, "ownerId"> & {
  ownerId: ShopOwnerSummary | null;
};

interface AdminShopsResponse {
  shops: AdminShop[];
  counts: Partial<Record<ShopStatus, number>>;
}

function formatDate(date?: string) {
  return date
    ? new Date(date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";
}

export default function AdminShopsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const requested = use(searchParams).status as ShopStatus;

  // The tab lives in the URL, so dashboard links and the back button work.
  const status: ShopStatus = SHOP_STATUSES.includes(requested)
    ? requested
    : "pending";

  const user = useAdminUser();

  const [data, setData] = useState<AdminShopsResponse | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setData(
          await authFetch<AdminShopsResponse>(
            user,
            `/api/admin/shops?status=${status}`
          )
        );
        setError("");
      } catch (error) {
        setError(
          error instanceof Error ? error.message : "Something went wrong"
        );
      }
    };

    load();
  }, [user, status]);

  return (
    <>
      <h1 className="text-2xl font-bold">Shop applications</h1>

      <div className="flex flex-wrap gap-2">
        {SHOP_STATUSES.map((value) => (
          <Link
            key={value}
            href={`/admin/shops?status=${value}`}
            replace
            className={`rounded-full border px-3 py-1 text-sm font-medium ${
              status === value
                ? "border-blue-600 bg-blue-600 text-white"
                : "hover:bg-gray-50"
            }`}
          >
            {SHOP_STATUS_LABELS[value]} ({data?.counts[value] || 0})
          </Link>
        ))}
      </div>

      {error ? (
        <p className="text-red-600">{error}</p>
      ) : !data ? (
        <p>Loading...</p>
      ) : data.shops.length === 0 ? (
        <p className="text-gray-600">
          No shops are {SHOP_STATUS_LABELS[status].toLowerCase()}.
        </p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {data.shops.map((shop) => (
            <li key={shop._id}>
              <Link
                href={`/admin/shops/${shop._id}`}
                className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-gray-50"
              >
                <div>
                  <p className="font-semibold">{shop.name}</p>

                  <p className="text-sm text-gray-600">
                    {shop.businessType
                      ? `${BUSINESS_TYPE_LABELS[shop.businessType]} · `
                      : ""}
                    {shop.address.city}, {shop.address.state}
                  </p>

                  <p className="text-sm text-gray-600">
                    {shop.ownerName || shop.ownerId?.name || "Unnamed owner"}
                    {" · "}
                    {shop.phoneNumber}
                  </p>
                </div>

                <p className="text-sm text-gray-600">
                  {shop.submittedAt
                    ? `Submitted ${formatDate(shop.submittedAt)}`
                    : `Created ${formatDate(shop.createdAt)}`}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
