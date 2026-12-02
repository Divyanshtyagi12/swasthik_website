"use client";

import { useEffect, useState } from "react";

import { useAdminUser } from "@/components/admin/AdminProvider";
import { authFetch } from "@/lib/auth/authFetch";
import { formatDate, formatTime } from "@/lib/format";

type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";

interface AdminBooking {
  _id: string;
  serviceName: string;
  shopName: string;
  appointmentDate: string;
  startTime: string;
  finalPrice: number;
  status: BookingStatus;
  userId: { name?: string; email?: string; phoneNumber?: string } | null;
}

const FILTERS: [BookingStatus | "", string][] = [
  ["", "All"],
  ["pending", "Pending"],
  ["confirmed", "Confirmed"],
  ["completed", "Completed"],
  ["cancelled", "Cancelled"],
];

const STATUS_STYLES: Record<BookingStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-green-100 text-green-700",
  completed: "bg-gray-100 text-gray-700",
  cancelled: "bg-red-100 text-red-700",
};

export default function AdminBookingsPage() {
  const user = useAdminUser();

  const [status, setStatus] = useState<BookingStatus | "">("");
  const [bookings, setBookings] = useState<AdminBooking[] | null>(null);
  const [limit, setLimit] = useState(100);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const result = await authFetch<{
          bookings: AdminBooking[];
          limit: number;
        }>(user, `/api/admin/bookings${status ? `?status=${status}` : ""}`);

        setBookings(result.bookings);
        setLimit(result.limit);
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
      <h1 className="text-2xl font-bold">Bookings</h1>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setStatus(value)}
            className={`rounded-full border px-3 py-1 text-sm font-medium ${
              status === value
                ? "border-blue-600 bg-blue-600 text-white"
                : "hover:bg-gray-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error ? (
        <p className="text-red-600">{error}</p>
      ) : !bookings ? (
        <p>Loading...</p>
      ) : bookings.length === 0 ? (
        <p className="text-gray-600">No bookings found.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="p-3">When</th>
                <th className="p-3">Test</th>
                <th className="p-3">Shop</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {bookings.map((booking) => (
                <tr key={booking._id}>
                  <td className="whitespace-nowrap p-3">
                    {formatDate(booking.appointmentDate, "UTC")},{" "}
                    {formatTime(booking.startTime)}
                  </td>
                  <td className="p-3 font-medium">{booking.serviceName}</td>
                  <td className="p-3">{booking.shopName}</td>
                  <td className="p-3 text-gray-600">
                    {booking.userId
                      ? booking.userId.name ||
                        booking.userId.email ||
                        booking.userId.phoneNumber
                      : "Deleted user"}
                  </td>
                  <td className="p-3">₹{booking.finalPrice}</td>
                  <td className="p-3">
                    <span
                      className={`rounded px-2 py-1 text-xs font-medium capitalize ${STATUS_STYLES[booking.status]}`}
                    >
                      {booking.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {bookings && bookings.length === limit && (
        <p className="text-xs text-gray-500">Showing the latest {limit}.</p>
      )}
    </>
  );
}
