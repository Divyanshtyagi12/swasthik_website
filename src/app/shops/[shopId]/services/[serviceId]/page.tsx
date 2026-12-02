"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

interface Service {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  category: string;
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
  };
}

interface ShopService {
  _id: string;
  price: number;
  durationMinutes: number;
  discountPercentage?: number;
  serviceId: Service;
  shopId: Shop;
}

export default function ServiceDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const shopId = params.shopId as string;
  const serviceId = params.serviceId as string;

  const [data, setData] = useState<ShopService | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchServiceDetails = async () => {
      try {
        const response = await fetch(
          `/api/shops/${shopId}/services/${serviceId}`
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Failed to fetch service details"
          );
        }

        setData(result.data);
      } catch (error) {
        console.error(error);

        setError(
          error instanceof Error
            ? error.message
            : "Something went wrong"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchServiceDetails();
  }, [shopId, serviceId]);

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 p-6">
        <div className="mx-auto max-w-4xl">
          <p>Loading service details...</p>
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="min-h-screen bg-gray-50 p-6">
        <div className="mx-auto max-w-4xl">
          <p className="text-red-600">
            {error || "Service not found"}
          </p>

          <button
            onClick={() => router.back()}
            className="mt-4 rounded-lg bg-gray-800 px-4 py-2 text-white"
          >
            Go Back
          </button>
        </div>
      </main>
    );
  }

  const service = data.serviceId;
  const shop = data.shopId;

  const discount = data.discountPercentage || 0;

  const discountedPrice =
    discount > 0
      ? data.price - (data.price * discount) / 100
      : data.price;

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-4xl">

        <button
          onClick={() => router.back()}
          className="mb-6 text-sm text-gray-600 hover:text-gray-900"
        >
          ← Back
        </button>

        <div className="overflow-hidden rounded-2xl bg-white shadow">

          {/* Service Header */}

          <div className="p-6">
            <p className="text-sm font-medium text-blue-600">
              {service.category}
            </p>

            <h1 className="mt-2 text-3xl font-bold">
              {service.name}
            </h1>

            {service.description && (
              <p className="mt-3 text-gray-600">
                {service.description}
              </p>
            )}
          </div>

          {/* Price */}

          <div className="border-t p-6">
            <h2 className="text-lg font-semibold">
              Service Details
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">

              <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-sm text-gray-500">
                  Price
                </p>

                <p className="mt-1 text-xl font-bold">
                  ₹{discountedPrice}
                </p>

                {discount > 0 && (
                  <p className="text-sm text-gray-400 line-through">
                    ₹{data.price}
                  </p>
                )}
              </div>

              <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-sm text-gray-500">
                  Duration
                </p>

                <p className="mt-1 text-xl font-bold">
                  {data.durationMinutes} min
                </p>
              </div>

              <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-sm text-gray-500">
                  Discount
                </p>

                <p className="mt-1 text-xl font-bold text-green-600">
                  {discount}%
                </p>
              </div>

            </div>
          </div>

          {/* Shop */}

          <div className="border-t p-6">
            <h2 className="text-lg font-semibold">
              Healthcare Provider
            </h2>

            <h3 className="mt-3 text-xl font-bold">
              {shop.name}
            </h3>

            {shop.description && (
              <p className="mt-2 text-gray-600">
                {shop.description}
              </p>
            )}

            <div className="mt-4 text-sm text-gray-600">
              <p>{shop.address.addressLine}</p>

              <p>
                {shop.address.city},{" "}
                {shop.address.state} -{" "}
                {shop.address.pincode}
              </p>
            </div>
          </div>

          {/* Booking */}

          <div className="border-t p-6">

            <button
              onClick={() =>
                router.push(
                  `/shops/${shopId}/services/${serviceId}/book`
                )
              }
              className="w-full rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Continue to Booking
            </button>

          </div>

        </div>
      </div>
    </main>
  );
}