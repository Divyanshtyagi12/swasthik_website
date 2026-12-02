"use client";

import { FormEvent, useEffect, useState } from "react";
import type { User } from "firebase/auth";

import { authFetch } from "@/lib/auth/authFetch";
import {
  CatalogueService,
  ShopServiceRecord,
  ShopStatus,
} from "@/types/shop";

const inputClass = "mt-1 w-24 rounded border px-2 py-1";

export function finalPrice(service: ShopServiceRecord) {
  const discount = service.discountPercentage || 0;

  return Math.round(service.price * (1 - discount / 100) * 100) / 100;
}

function ServiceRow({
  user,
  service,
  canRemove,
  onUpdated,
  onRemoved,
}: {
  user: User;
  service: ShopServiceRecord;
  canRemove: boolean;
  onUpdated: (service: ShopServiceRecord) => void;
  onRemoved: (service: ShopServiceRecord) => void;
}) {
  const [price, setPrice] = useState(String(service.price));
  const [duration, setDuration] = useState(String(service.durationMinutes));
  const [discount, setDiscount] = useState(
    String(service.discountPercentage || 0)
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const changed =
    price !== String(service.price) ||
    duration !== String(service.durationMinutes) ||
    discount !== String(service.discountPercentage || 0);

  const update = async (body: Record<string, unknown>) => {
    setBusy(true);
    setError("");

    try {
      const result = await authFetch<{ shopService: ShopServiceRecord }>(
        user,
        `/api/partner/shop/services/${service._id}`,
        { method: "PATCH", body: JSON.stringify(body) }
      );

      onUpdated(result.shopService);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Update failed");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Remove ${service.serviceId.name}?`)) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      await authFetch(user, `/api/partner/shop/services/${service._id}`, {
        method: "DELETE",
      });

      onRemoved(service);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Remove failed");
      setBusy(false);
    }
  };

  return (
    <li className="p-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-40">
          <p className="font-medium">{service.serviceId.name}</p>
          <p className="text-sm text-gray-600">
            {service.serviceId.category}
            {!service.isAvailable && " · Unavailable"}
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3 text-sm">
          <label>
            Price (₹)
            <input
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              inputMode="decimal"
              className={inputClass}
            />
          </label>

          <label>
            Minutes
            <input
              value={duration}
              onChange={(event) => setDuration(event.target.value)}
              inputMode="numeric"
              className={inputClass}
            />
          </label>

          <label>
            Discount %
            <input
              value={discount}
              onChange={(event) => setDiscount(event.target.value)}
              inputMode="decimal"
              className={inputClass}
            />
          </label>

          {changed && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                update({
                  price,
                  durationMinutes: duration,
                  discountPercentage: discount,
                })
              }
              className="rounded bg-blue-600 px-3 py-1 font-medium text-white disabled:bg-gray-400"
            >
              Save
            </button>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => update({ isAvailable: !service.isAvailable })}
            className="font-medium text-blue-600 underline disabled:text-gray-400"
          >
            {service.isAvailable ? "Mark unavailable" : "Mark available"}
          </button>

          {canRemove && (
            <button
              type="button"
              disabled={busy}
              onClick={remove}
              className="font-medium text-red-600 underline disabled:text-gray-400"
            >
              Remove
            </button>
          )}
        </div>
      </div>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </li>
  );
}

export default function ShopServicesManager({
  user,
  status,
  services,
  onChange,
}: {
  user: User;
  status: ShopStatus;
  services: ShopServiceRecord[];
  onChange: (services: ShopServiceRecord[]) => void;
}) {
  const [catalogue, setCatalogue] = useState<CatalogueService[]>([]);

  const [serviceId, setServiceId] = useState("");
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("30");
  const [discount, setDiscount] = useState("0");

  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  const suspended = status === "suspended";

  useEffect(() => {
    if (suspended) {
      return;
    }

    const loadCatalogue = async () => {
      try {
        const result = await authFetch<{ catalogue: CatalogueService[] }>(
          user,
          "/api/partner/shop/services"
        );

        setCatalogue(result.catalogue);
      } catch (error) {
        setError(
          error instanceof Error ? error.message : "Failed to load tests"
        );
      }
    };

    loadCatalogue();
  }, [user, suspended]);

  const addedIds = new Set(services.map((service) => service.serviceId._id));

  const available = catalogue.filter((service) => !addedIds.has(service._id));

  const add = async (event: FormEvent) => {
    event.preventDefault();

    setAdding(true);
    setError("");

    try {
      const result = await authFetch<{ shopService: ShopServiceRecord }>(
        user,
        "/api/partner/shop/services",
        {
          method: "POST",
          body: JSON.stringify({
            serviceId,
            price,
            durationMinutes: duration,
            discountPercentage: discount,
          }),
        }
      );

      onChange([...services, result.shopService]);

      setServiceId("");
      setPrice("");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to add test");
    } finally {
      setAdding(false);
    }
  };

  const replace = (updated: ShopServiceRecord) =>
    onChange(
      services.map((service) =>
        service._id === updated._id ? updated : service
      )
    );

  const removeFromList = (removed: ShopServiceRecord) =>
    onChange(services.filter((service) => service._id !== removed._id));

  if (suspended) {
    return (
      <p className="text-sm text-gray-600">
        Tests can&apos;t be changed while your centre is suspended.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {status === "approved" && (
        <p className="text-sm text-gray-600">
          Your centre is live, so changes here are shown to customers straight
          away.
        </p>
      )}

      {services.length === 0 ? (
        <p className="text-sm text-gray-600">No tests added yet.</p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {services.map((service) => (
            <ServiceRow
              // Remounts after a save so the inputs show the saved values.
              key={`${service._id}-${service.price}-${service.durationMinutes}-${service.discountPercentage}`}
              user={user}
              service={service}
              canRemove={status !== "approved"}
              onUpdated={replace}
              onRemoved={removeFromList}
            />
          ))}
        </ul>
      )}

      <form
        onSubmit={add}
        className="flex flex-wrap items-end gap-3 rounded-lg border border-dashed p-4 text-sm"
      >
        <label className="block font-medium">
          Test
          <select
            value={serviceId}
            onChange={(event) => setServiceId(event.target.value)}
            required
            className="mt-1 block rounded border px-3 py-2"
          >
            <option value="">Choose a test</option>
            {available.map((service) => (
              <option key={service._id} value={service._id}>
                {service.name} ({service.category})
              </option>
            ))}
          </select>
        </label>

        <label className="block font-medium">
          Price (₹)
          <input
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            required
            inputMode="decimal"
            className="mt-1 block w-24 rounded border px-2 py-2"
          />
        </label>

        <label className="block font-medium">
          Minutes
          <input
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
            required
            inputMode="numeric"
            className="mt-1 block w-20 rounded border px-2 py-2"
          />
        </label>

        <label className="block font-medium">
          Discount %
          <input
            value={discount}
            onChange={(event) => setDiscount(event.target.value)}
            inputMode="decimal"
            className="mt-1 block w-20 rounded border px-2 py-2"
          />
        </label>

        <button
          type="submit"
          disabled={adding}
          className="rounded bg-blue-600 px-4 py-2 font-medium text-white disabled:bg-gray-400"
        >
          {adding ? "Adding..." : "Add test"}
        </button>
      </form>

      <p className="text-xs text-gray-500">
        Can&apos;t find a test? Ask Swasthik support to add it to the
        catalogue.
      </p>

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
