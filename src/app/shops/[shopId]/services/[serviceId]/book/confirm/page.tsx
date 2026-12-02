"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";

import { auth } from "@/lib/firebase/client";

interface Service {
  _id: string;
  name: string;
  category: string;
}

interface Shop {
  _id: string;
  name: string;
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

export default function ConfirmBookingPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const shopId = params.shopId as string;
  const serviceId = params.serviceId as string;

  const date = searchParams.get("date") || "";
  const time = searchParams.get("time") || "";

  const [data, setData] =
    useState<ShopService | null>(null);

  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState("");

  const [appointment, setAppointment] =
    useState<any>(null);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        const response = await fetch(
          `/api/shops/${shopId}/services/${serviceId}`
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message ||
              "Failed to fetch service details"
          );
        }

        setData(result.data);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Something went wrong"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [shopId, serviceId]);

  const handleConfirmBooking = async () => {
    try {
      setBooking(true);
      setError("");

      // currentUser is null until Firebase restores the session.
      await auth.authStateReady();

      const currentUser = auth.currentUser;

      if (!currentUser) {
        router.push("/login");
        return;
      }

      const idToken =
        await currentUser.getIdToken();

      const response = await fetch(
        "/api/appointments",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },

          body: JSON.stringify({
            shopId,
            serviceId,
            appointmentDate: date,
            startTime: convertTimeTo24Hour(time),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            "Failed to create appointment"
        );
      }

      setAppointment(result.appointment);
    } catch (error) {
      console.error(error);

      setError(
        error instanceof Error
          ? error.message
          : "Failed to create appointment"
      );
    } finally {
      setBooking(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 p-6">
        <div className="mx-auto max-w-3xl">
          <p>Loading booking...</p>
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="min-h-screen bg-gray-50 p-6">
        <p className="text-red-600">
          {error || "Booking details not found"}
        </p>
      </main>
    );
  }

  if (appointment) {
    return (
      <main className="min-h-screen bg-gray-50 p-6">
        <div className="mx-auto max-w-2xl">

          <div className="rounded-2xl bg-white p-8 text-center shadow">

            <div className="text-5xl">
              ✓
            </div>

            <h1 className="mt-4 text-2xl font-bold">
              Appointment Created
            </h1>

            <p className="mt-2 text-gray-600">
              Your appointment has been successfully
              created.
            </p>

            <div className="mt-6 rounded-xl bg-gray-50 p-5 text-left">

              <p>
                <strong>Service:</strong>{" "}
                {appointment.serviceName}
              </p>

              <p className="mt-2">
                <strong>Provider:</strong>{" "}
                {appointment.shopName}
              </p>

              <p className="mt-2">
                <strong>Date:</strong>{" "}
                {appointment.appointmentDate
                  ?.toString()
                  .split("T")[0]}
              </p>

              <p className="mt-2">
                <strong>Time:</strong>{" "}
                {appointment.startTime}
              </p>

              <p className="mt-2">
                <strong>Amount:</strong>{" "}
                ₹{appointment.finalPrice}
              </p>

              <p className="mt-2">
                <strong>Status:</strong>{" "}
                {appointment.status}
              </p>

            </div>

            <button
              onClick={() => router.push("/")}
              className="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white"
            >
              Back to Home
            </button>

          </div>
        </div>
      </main>
    );
  }

  const discount =
    data.discountPercentage || 0;

  const finalPrice =
    data.price -
    (data.price * discount) / 100;

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-2xl">

        <button
          onClick={() => router.back()}
          className="mb-6 text-sm text-gray-600"
        >
          ← Back
        </button>

        <div className="rounded-2xl bg-white p-6 shadow">

          <h1 className="text-2xl font-bold">
            Confirm Appointment
          </h1>

          <div className="mt-6 space-y-4">

            <div>
              <p className="text-sm text-gray-500">
                Service
              </p>

              <p className="font-semibold">
                {data.serviceId.name}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Healthcare Provider
              </p>

              <p className="font-semibold">
                {data.shopId.name}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Date
              </p>

              <p className="font-semibold">
                {date}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Time
              </p>

              <p className="font-semibold">
                {time}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Amount
              </p>

              <p className="text-xl font-bold">
                ₹{finalPrice}
              </p>
            </div>

          </div>

          {error && (
            <p className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            onClick={handleConfirmBooking}
            disabled={booking}
            className="mt-6 w-full rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white disabled:bg-gray-400"
          >
            {booking
              ? "Creating Appointment..."
              : "Confirm Appointment"}
          </button>

        </div>
      </div>
    </main>
  );
}

function convertTimeTo24Hour(
  time: string
): string {
  const [value, modifier] = time.split(" ");

  let [hours, minutes] = value
    .split(":")
    .map(Number);

  if (modifier === "PM" && hours !== 12) {
    hours += 12;
  }

  if (modifier === "AM" && hours === 12) {
    hours = 0;
  }

  return `${String(hours).padStart(2, "0")}:${String(
    minutes
  ).padStart(2, "0")}`;
}