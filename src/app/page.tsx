"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  formatDistance,
  googleDirectionsUrl,
  hasCoordinates,
} from "@/lib/geo/distance";
import { useCustomerLocation } from "@/lib/geo/useCustomerLocation";


interface Service {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  category: string;
  isActive: boolean;
}

interface ShopService {
  _id: string;
  price: number;
  durationMinutes: number;
  discountPercentage?: number;
  serviceId: Service;
}

interface Shop {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  phoneNumber: string;
  address: {
    addressLine: string;
    city: string;
    state: string;
    pincode: string;
    latitude?: number;
    longitude?: number;
  };
  services: ShopService[];
  // Only when the customer has shared their location and the shop has
  // a map pin.
  distanceKm: number | null;
}

export default function HomePage() {
  const router = useRouter();
  const [shops, setShops] = useState<Shop[]>([]);
  const [popular, setPopular] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // What's in the box, and what was last searched for. Searching waits
  // until typing pauses, so each keystroke isn't a request.
  const [query, setQuery] = useState("");
  const [searchedFor, setSearchedFor] = useState("");

  // The search the results on screen are for.
  const [resultsFor, setResultsFor] = useState("");

  const {
    location,
    locating,
    error: locationError,
    locate,
    clear: clearLocation,
  } = useCustomerLocation();

  useEffect(() => {
    const timer = setTimeout(() => setSearchedFor(query.trim()), 300);

    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    // Ignore a slow response that arrives after a newer search.
    const controller = new AbortController();

    const params = new URLSearchParams();

    if (searchedFor) {
      params.set("q", searchedFor);
    }

    if (location) {
      params.set("lat", String(location.latitude));
      params.set("lng", String(location.longitude));
    }

    const fetchShops = async () => {
      try {
        const response = await fetch(`/api/shops?${params}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to fetch shops");
        }

        const data = await response.json();

        if (!data.success) {
          throw new Error(data.message || "Failed to fetch shops");
        }

        setShops(data.shops);
        setPopular(data.popular || []);
        setResultsFor(searchedFor);
        setLoading(false);
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        console.error("Error fetching shops:", error);
        setError("Unable to load healthcare providers.");
        setLoading(false);
      }
    };

    fetchShops();

    return () => controller.abort();
  }, [location, searchedFor]);

  const searching = query.trim().length > 0;

  // Still waiting for the results of what's in the box.
  const updating = query.trim() !== resultsFor;

  const testCount = shops.reduce(
    (total, shop) => total + shop.services.length,
    0
  );

  if (loading) {
    return (
      <main className="min-h-screen p-6">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-2xl font-bold">
            Loading healthcare providers...
          </h1>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen p-6">
        <div className="mx-auto max-w-6xl">
          <p className="text-red-600">{error}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-2 text-3xl font-bold">
          Healthcare Services
        </h1>

        <p className="mb-4 text-gray-600">
          Find healthcare services from trusted providers.
        </p>

        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            setSearchedFor(query.trim());
          }}
          className="mb-3 flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 shadow-sm focus-within:border-blue-600"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            className="shrink-0 text-gray-500"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>

          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            maxLength={100}
            aria-label="Search tests or centres"
            placeholder="Search tests, centres or area, e.g. sugar, CBC, Garh Road"
            className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none [&::-webkit-search-cancel-button]:hidden"
          />

          {searching && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSearchedFor("");
              }}
              aria-label="Clear search"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200"
            >
              ×
            </button>
          )}
        </form>

        {!searching && popular.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-gray-600">
              Popular tests:
            </span>

            {popular.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => {
                  setQuery(name);
                  setSearchedFor(name);
                }}
                className="rounded-full border border-gray-300 bg-white px-3 py-1.5 text-sm hover:border-blue-600 hover:text-blue-700"
              >
                {name}
              </button>
            ))}
          </div>
        )}

        <div className="mb-8 flex flex-wrap items-center gap-3 rounded-xl bg-white p-4 shadow-sm">
          {location ? (
            <>
              <p className="text-sm text-gray-700">
                📍 Showing the nearest centres first. Distances are in a
                straight line, so the trip by road may be a little longer.
              </p>

              <button
                type="button"
                onClick={locate}
                disabled={locating}
                className="text-sm font-medium text-blue-600 underline disabled:text-gray-400"
              >
                {locating ? "Updating..." : "Update my location"}
              </button>

              <button
                type="button"
                onClick={clearLocation}
                className="text-sm font-medium text-gray-600 underline"
              >
                Stop using my location
              </button>
            </>
          ) : (
            <>
              <p className="text-sm text-gray-700">
                Share your location to see how far each centre is and find the
                nearest one.
              </p>

              <button
                type="button"
                onClick={locate}
                disabled={locating}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:bg-gray-400"
              >
                {locating ? "Finding you..." : "Use my location"}
              </button>
            </>
          )}

          {locationError && (
            <p className="w-full text-sm text-red-600">{locationError}</p>
          )}
        </div>

        {(searching || resultsFor) && (
          <p className="mb-4 text-sm text-gray-700" aria-live="polite">
            {updating
              ? "Searching..."
              : shops.length === 0
                ? ""
                : `${testCount} ${testCount === 1 ? "test" : "tests"} at ${shops.length} ${shops.length === 1 ? "centre" : "centres"} for "${resultsFor}"`}
          </p>
        )}

        {shops.length === 0 && !updating && (
          <div className="rounded-xl bg-white p-8 text-center shadow-sm">
            {resultsFor ? (
              <>
                <p className="font-semibold">
                  No tests or centres match &quot;{resultsFor}&quot;
                </p>
                <p className="mt-1 text-sm text-gray-600">
                  Check the spelling, or try a shorter word like
                  &quot;sugar&quot; or &quot;thyroid&quot;.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setSearchedFor("");
                  }}
                  className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white"
                >
                  Show all centres
                </button>
              </>
            ) : (
              <p className="text-gray-600">
                No centres are available yet. Please check back soon.
              </p>
            )}
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {shops.map((shop) => (
            <div
              key={shop._id}
              className="overflow-hidden rounded-xl bg-white shadow"
            >
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-xl font-semibold">
                    {shop.name}
                  </h2>

                  {shop.distanceKm !== null && (
                    <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
                      {formatDistance(shop.distanceKm)} away
                    </span>
                  )}
                </div>

                {shop.description && (
                  <p className="mt-2 text-sm text-gray-600">
                    {shop.description}
                  </p>
                )}

                <div className="mt-3 text-sm text-gray-500">
                  <p>{shop.address.addressLine}</p>
                  <p>
                    {shop.address.city}, {shop.address.state} -{" "}
                    {shop.address.pincode}
                  </p>

                  {hasCoordinates(shop.address) ? (
                    <a
                      href={googleDirectionsUrl(shop.address)}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-block font-medium text-blue-600 underline"
                    >
                      Directions
                    </a>
                  ) : (
                    location && (
                      <p className="mt-1 text-xs text-gray-400">
                        Distance not available for this centre yet
                      </p>
                    )
                  )}
                </div>

                <div className="mt-5">
                  <h3 className="mb-3 font-semibold">
                    Available Services
                  </h3>

                  <div className="space-y-3">
                    {shop.services.map((shopService) => {
                      const service = shopService.serviceId;

                      return (
                        <div
                          key={shopService._id}
                          className="rounded-lg border p-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h4 className="font-medium">
                                {service.name}
                              </h4>

                              <p className="text-sm text-gray-500">
                                {shopService.durationMinutes} minutes
                              </p>
                            </div>

                            <div className="text-right">
                              <p className="font-semibold">
                                ₹{shopService.price}
                              </p>

                              {shopService.discountPercentage ? (
                                <p className="text-sm text-green-600">
                                  {shopService.discountPercentage}% OFF
                                </p>
                              ) : null}
                            </div>
                          </div>

                         <button
  type="button"
  onClick={() =>
    router.push(
      `/shops/${shop._id}/services/${shopService.serviceId._id}`
    )
  }
  className="mt-3 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
>
  Book Now
</button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}