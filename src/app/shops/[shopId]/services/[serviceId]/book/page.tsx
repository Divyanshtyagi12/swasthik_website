"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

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

interface TimeSlot {
  time: string;
  available: boolean;
}

export default function BookingPage() {
  const params = useParams();
  const router = useRouter();

  const shopId = params.shopId as string;
  const serviceId = params.serviceId as string;

  const [data, setData] = useState<ShopService | null>(null);

  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);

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

  /*
   * Temporary time slots.
   *
   * Later these will come from the shop's
   * actual availability configuration.
   */
  useEffect(() => {
    if (!selectedDate) {
      setTimeSlots([]);
      setSelectedTime("");
      return;
    }

    setTimeSlots([
      { time: "09:00 AM", available: true },
      { time: "09:30 AM", available: true },
      { time: "10:00 AM", available: true },
      { time: "10:30 AM", available: false },
      { time: "11:00 AM", available: true },
      { time: "11:30 AM", available: true },
      { time: "12:00 PM", available: false },
      { time: "12:30 PM", available: true },
      { time: "02:00 PM", available: true },
      { time: "02:30 PM", available: true },
      { time: "03:00 PM", available: false },
      { time: "03:30 PM", available: true },
      { time: "04:00 PM", available: true },
      { time: "04:30 PM", available: true },
      { time: "05:00 PM", available: true },
    ]);

    setSelectedTime("");
  }, [selectedDate]);

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 p-6">
        <div className="mx-auto max-w-4xl">
          <p>Loading booking details...</p>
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

  const finalPrice =
    discount > 0
      ? data.price - (data.price * discount) / 100
      : data.price;

  const today = new Date();

  const minDate = today.toISOString().split("T")[0];

  const handleContinue = () => {
    if (!selectedDate || !selectedTime) {
      return;
    }

    /*
     * We will create the appointment
     * in the next step.
     */

    console.log({
      shopId,
      serviceId,
      selectedDate,
      selectedTime,
      price: finalPrice,
    });

    router.push(
      `/shops/${shopId}/services/${serviceId}/book/confirm?date=${selectedDate}&time=${encodeURIComponent(
        selectedTime
      )}`
    );
  };

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-4xl">

        {/* Back */}

        <button
          onClick={() => router.back()}
          className="mb-6 text-sm text-gray-600 hover:text-gray-900"
        >
          ← Back
        </button>

        {/* Header */}

        <div className="mb-6">
          <h1 className="text-3xl font-bold">
            Book Your Appointment
          </h1>

          <p className="mt-2 text-gray-600">
            Select a date and time for your appointment.
          </p>
        </div>

        {/* Service Summary */}

        <div className="rounded-xl bg-white p-5 shadow">

          <h2 className="text-xl font-semibold">
            {service.name}
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            {shop.name}
          </p>

          <div className="mt-4 flex flex-wrap gap-4 text-sm">

            <span className="rounded-lg bg-gray-100 px-3 py-2">
              ₹{finalPrice}
            </span>

            <span className="rounded-lg bg-gray-100 px-3 py-2">
              {data.durationMinutes} minutes
            </span>

            {discount > 0 && (
              <span className="rounded-lg bg-green-100 px-3 py-2 text-green-700">
                {discount}% OFF
              </span>
            )}

          </div>
        </div>

        {/* Date */}

        <div className="mt-6 rounded-xl bg-white p-5 shadow">

          <h2 className="text-lg font-semibold">
            Select Date
          </h2>

          <div className="mt-4">
            <input
              type="date"
              min={minDate}
              value={selectedDate}
              onChange={(event) =>
                setSelectedDate(event.target.value)
              }
              className="w-full rounded-lg border px-4 py-3 outline-none focus:border-blue-500 sm:w-auto"
            />
          </div>

        </div>

        {/* Time */}

        {selectedDate && (
          <div className="mt-6 rounded-xl bg-white p-5 shadow">

            <h2 className="text-lg font-semibold">
              Select Time
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Available slots for {selectedDate}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">

              {timeSlots.map((slot) => (
                <button
                  key={slot.time}
                  type="button"
                  disabled={!slot.available}
                  onClick={() => setSelectedTime(slot.time)}
                  className={`rounded-lg border px-4 py-3 text-sm font-medium transition ${
                    !slot.available
                      ? "cursor-not-allowed bg-gray-100 text-gray-400"
                      : selectedTime === slot.time
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "bg-white hover:border-blue-500"
                  }`}
                >
                  {slot.time}
                </button>
              ))}

            </div>

          </div>
        )}

        {/* Continue */}

        <div className="mt-6 rounded-xl bg-white p-5 shadow">

          <button
            type="button"
            disabled={!selectedDate || !selectedTime}
            onClick={handleContinue}
            className={`w-full rounded-xl px-6 py-3 font-semibold text-white ${
              selectedDate && selectedTime
                ? "bg-blue-600 hover:bg-blue-700"
                : "cursor-not-allowed bg-gray-300"
            }`}
          >
            Continue to Confirmation
          </button>

        </div>

      </div>
    </main>
  );
}