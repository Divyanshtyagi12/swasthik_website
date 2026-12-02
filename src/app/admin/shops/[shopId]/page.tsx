"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";

import { useAdminUser } from "@/components/admin/AdminProvider";
import { DocumentList } from "@/components/partner/ShopDocuments";
import { finalPrice } from "@/components/partner/ShopServicesManager";
import LocationPicker from "@/components/shops/LocationPicker";
import { authFetch } from "@/lib/auth/authFetch";
import { hasCoordinates } from "@/lib/geo/distance";
import {
  BUSINESS_TYPE_LABELS,
  SHOP_STATUS_LABELS,
  SHOP_STATUS_STYLES,
  ShopDocumentRecord,
  ShopOwnerSummary,
  ShopRecord,
  ShopServiceRecord,
  ShopStatus,
} from "@/types/shop";

type AdminShop = Omit<ShopRecord, "ownerId"> & {
  ownerId: ShopOwnerSummary | null;
};

interface AdminShopResponse {
  shop: AdminShop;
  services: ShopServiceRecord[];
  documents: ShopDocumentRecord[];
}

type Action = "start_review" | "approve" | "reject" | "suspend" | "reinstate";

// Mirrors REVIEW_ACTIONS in src/lib/shops/shopRules.ts, which the
// server enforces.
const ACTIONS_BY_STATUS: Partial<Record<ShopStatus, Action[]>> = {
  pending: ["start_review", "approve", "reject"],
  under_review: ["approve", "reject"],
  approved: ["suspend"],
  suspended: ["reinstate"],
};

const ACTION_LABELS: Record<Action, string> = {
  start_review: "Start review",
  approve: "Approve",
  reject: "Request changes",
  suspend: "Suspend",
  reinstate: "Reinstate",
};

const ACTION_STYLES: Record<Action, string> = {
  start_review: "bg-blue-600",
  approve: "bg-green-600",
  reject: "bg-red-600",
  suspend: "bg-orange-600",
  reinstate: "bg-green-600",
};

function Detail({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-gray-600">{label}</dt>
      <dd className="font-medium">{value || "Not given"}</dd>
    </div>
  );
}

export default function AdminShopPage({
  params,
}: {
  params: Promise<{ shopId: string }>;
}) {
  const { shopId } = use(params);

  const user = useAdminUser();

  const [data, setData] = useState<AdminShopResponse | null>(null);
  const [error, setError] = useState("");

  const [note, setNote] = useState("");
  const [acting, setActing] = useState<Action | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setData(
          await authFetch<AdminShopResponse>(user, `/api/admin/shops/${shopId}`)
        );
      } catch (error) {
        setError(
          error instanceof Error ? error.message : "Something went wrong"
        );
      }
    };

    load();
  }, [user, shopId]);

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  if (!data) {
    return <p>Loading...</p>;
  }

  const { shop, services, documents } = data;

  const actions = ACTIONS_BY_STATUS[shop.status] || [];

  const act = async (action: Action) => {
    if (action === "reject" && !note.trim()) {
      setActionError("Write a note telling the owner what needs to change");
      return;
    }

    if (
      (action === "approve" || action === "suspend") &&
      !window.confirm(
        action === "approve"
          ? `Approve ${shop.name}? It will be shown to customers straight away.`
          : `Suspend ${shop.name}? It will be hidden from customers.`
      )
    ) {
      return;
    }

    setActing(action);
    setActionError("");

    try {
      const result = await authFetch<{ shop: AdminShop }>(
        user,
        `/api/admin/shops/${shop._id}/review`,
        { method: "POST", body: JSON.stringify({ action, note }) }
      );

      // The review response has the owner as an id only.
      setData({ ...data, shop: { ...result.shop, ownerId: shop.ownerId } });
      setNote("");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Action failed");
    } finally {
      setActing(null);
    }
  };

  const { address } = shop;

  return (
    <>
      <Link href="/admin/shops" className="text-sm text-blue-600 underline">
        Back to applications
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{shop.name}</h1>

        <span
          className={`rounded px-2 py-1 text-xs font-medium ${SHOP_STATUS_STYLES[shop.status]}`}
        >
          {SHOP_STATUS_LABELS[shop.status]}
        </span>
      </div>

      {shop.reviewNote && (
        <p className="rounded bg-gray-50 p-3 text-sm">
          <span className="font-medium">Last note to owner:</span>{" "}
          {shop.reviewNote}
        </p>
      )}

      <section className="rounded-lg border p-5">
        <h2 className="text-lg font-semibold">Centre</h2>

        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <Detail
            label="Business type"
            value={shop.businessType && BUSINESS_TYPE_LABELS[shop.businessType]}
          />
          <Detail label="Contact number" value={shop.phoneNumber} />
          <Detail label="Email" value={shop.email} />
          <Detail
            label="Home sample collection"
            value={shop.homeCollection ? "Yes" : "No"}
          />
          <Detail
            label="Address"
            value={`${address.addressLine}, ${address.city}, ${address.state} - ${address.pincode}`}
          />
          <Detail label="About" value={shop.description} />
        </dl>
      </section>

      <section className="rounded-lg border p-5">
        <h2 className="text-lg font-semibold">Map location</h2>

        <p className="mt-1 text-sm text-gray-600">
          {hasCoordinates(address)
            ? "Check the pin matches the address above. You can correct it here."
            : "No pin set yet, so customers can't see how far away this centre is."}
        </p>

        <div className="mt-4">
          <LocationPicker
            key={`${address.latitude}-${address.longitude}`}
            value={address}
            editable
            onSave={async (coordinates) => {
              const result = await authFetch<{ shop: AdminShop }>(
                user,
                `/api/admin/shops/${shop._id}/location`,
                { method: "PUT", body: JSON.stringify(coordinates) }
              );

              setData({
                ...data,
                shop: { ...result.shop, ownerId: shop.ownerId },
              });
            }}
          />
        </div>
      </section>

      <section className="rounded-lg border p-5">
        <h2 className="text-lg font-semibold">Owner and registration</h2>

        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <Detail label="Owner name" value={shop.ownerName} />
          <Detail
            label="Account"
            value={
              shop.ownerId &&
              [shop.ownerId.name, shop.ownerId.email, shop.ownerId.phoneNumber]
                .filter(Boolean)
                .join(" · ")
            }
          />
          <Detail
            label="Business registration number"
            value={shop.registrationNumber}
          />
          <Detail
            label="Lab registration / licence number"
            value={shop.licenceNumber}
          />
          <Detail label="Quality accreditation" value={shop.accreditation} />
        </dl>
      </section>

      <section className="rounded-lg border p-5">
        <h2 className="text-lg font-semibold">Documents</h2>

        <div className="mt-4">
          <DocumentList user={user} documents={documents} />
        </div>
      </section>

      <section className="rounded-lg border p-5">
        <h2 className="text-lg font-semibold">Tests and prices</h2>

        {services.length === 0 ? (
          <p className="mt-4 text-sm text-gray-600">No tests added.</p>
        ) : (
          <table className="mt-4 w-full text-left text-sm">
            <thead className="text-gray-600">
              <tr>
                <th className="py-2">Test</th>
                <th>Price</th>
                <th>Discount</th>
                <th>Customer pays</th>
                <th>Minutes</th>
                <th>Available</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {services.map((service) => (
                <tr key={service._id}>
                  <td className="py-2 font-medium">{service.serviceId.name}</td>
                  <td>₹{service.price}</td>
                  <td>{service.discountPercentage || 0}%</td>
                  <td>₹{finalPrice(service)}</td>
                  <td>{service.durationMinutes}</td>
                  <td>{service.isAvailable ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {actions.length > 0 && (
        <section className="rounded-lg border p-5">
          <h2 className="text-lg font-semibold">Decision</h2>

          <label className="mt-4 block text-sm font-medium">
            Note to the owner{" "}
            <span className="font-normal text-gray-500">
              (required when requesting changes)
            </span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={3}
              maxLength={1000}
              className="mt-1 w-full rounded border px-3 py-2"
            />
          </label>

          <div className="mt-4 flex flex-wrap gap-3">
            {actions.map((action) => (
              <button
                key={action}
                type="button"
                onClick={() => act(action)}
                disabled={Boolean(acting)}
                className={`rounded px-4 py-2 font-medium text-white disabled:bg-gray-400 ${ACTION_STYLES[action]}`}
              >
                {acting === action ? "Saving..." : ACTION_LABELS[action]}
              </button>
            ))}
          </div>

          {actionError && (
            <p className="mt-2 text-sm text-red-600">{actionError}</p>
          )}
        </section>
      )}
    </>
  );
}
