"use client";

import { useState } from "react";
import Link from "next/link";

import { useOwnerShop } from "@/components/partner/PartnerProvider";
import Section, { PageHeading } from "@/components/partner/Section";
import StatusBanner from "@/components/partner/StatusBanner";
import { authFetch } from "@/lib/auth/authFetch";
import { hasCoordinates } from "@/lib/geo/distance";
import { OWNER_EDITABLE } from "@/lib/shops/ownerEditable";
import { ShopRecord } from "@/types/shop";

function Stat({
  label,
  value,
  href,
  highlight = false,
}: {
  label: string;
  value: React.ReactNode;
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
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </Link>
  );
}

export default function PartnerDashboardPage() {
  const { user, shop, setShop, services, documents, pendingBookings } =
    useOwnerShop();

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const editable = OWNER_EDITABLE.includes(shop.status);

  const availableTests = services.filter((service) => service.isAvailable);

  const checklist = [
    {
      label: "Centre details",
      done: true,
      href: "/partner/shop",
    },
    {
      label: "Map location",
      done: hasCoordinates(shop.address),
      href: "/partner/shop",
    },
    {
      label: "At least one verification document",
      done: documents.length > 0,
      href: "/partner/shop",
    },
    {
      label: "At least one test with its price",
      done: availableTests.length > 0,
      href: "/partner/tests",
    },
  ];

  const ready = checklist.every((item) => item.done);

  const submit = async () => {
    setSubmitting(true);
    setSubmitError("");

    try {
      const result = await authFetch<{ shop: ShopRecord }>(
        user,
        "/api/partner/shop/submit",
        { method: "POST" }
      );

      setShop(result.shop);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Failed to submit"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeading title="Dashboard" description={shop.name} />

      <StatusBanner status={shop.status} reviewNote={shop.reviewNote} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Bookings to confirm"
          value={pendingBookings}
          href="/partner/bookings"
          highlight={pendingBookings > 0}
        />
        <Stat
          label="Tests available"
          value={availableTests.length}
          href="/partner/tests"
        />
        <Stat
          label="Documents uploaded"
          value={documents.length}
          href="/partner/shop"
        />
        <Stat
          label="Home collection"
          value={shop.homeCollection ? "Yes" : "No"}
          href="/partner/shop"
        />
      </div>

      {editable && (
        <Section
          title={
            shop.status === "rejected"
              ? "Fix and resubmit"
              : "Submit your application"
          }
        >
          <ul className="space-y-2">
            {checklist.map((item) => (
              <li key={item.label} className="flex items-center gap-3 text-sm">
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-xs ${
                    item.done
                      ? "bg-green-100 text-green-700"
                      : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {item.done ? "✓" : ""}
                </span>

                <span className={item.done ? "" : "text-gray-700"}>
                  {item.label}
                </span>

                {!item.done && (
                  <Link
                    href={item.href}
                    className="font-medium text-blue-600 underline"
                  >
                    Add
                  </Link>
                )}
              </li>
            ))}
          </ul>

          <p className="mt-4 text-sm text-gray-600">
            Once submitted, your details and documents can&apos;t be changed
            while they are being reviewed.
          </p>

          <button
            type="button"
            onClick={submit}
            disabled={submitting || !ready}
            className="mt-4 rounded bg-green-600 px-4 py-2 font-medium text-white disabled:bg-gray-400"
          >
            {submitting
              ? "Submitting..."
              : shop.status === "rejected"
                ? "Resubmit for review"
                : "Submit for review"}
          </button>

          {submitError && (
            <p className="mt-2 text-sm text-red-600">{submitError}</p>
          )}
        </Section>
      )}

      {shop.status === "approved" && (
        <Section title="You're live">
          <p className="text-sm text-gray-700">
            Customers can find {shop.name} and book your tests. Keep your
            prices current on My Tests.
          </p>

          <Link
            href="/"
            className="mt-3 inline-block text-sm font-medium text-blue-600 underline"
          >
            See how customers find you
          </Link>
        </Section>
      )}
    </>
  );
}
