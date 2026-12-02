"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";

import { hasAppointmentStarted } from "@/lib/appointments/hasAppointmentStarted";
import { useAuthUser } from "@/lib/auth/useAuthUser";
import { auth } from "@/lib/firebase/client";

interface Profile {
  name?: string;
  phoneNumber?: string;
  email?: string;
  role?: string;
  createdAt: string;
}

interface Booking {
  _id: string;
  serviceName: string;
  shopName: string;
  appointmentDate: string;
  startTime: string;
  finalPrice: number;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  cancelledBy?: "customer" | "shop";
  cancellationReason?: string;
}

const STATUS_LABELS: Record<Booking["status"], string> = {
  pending: "Awaiting confirmation",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

const STATUS_STYLES: Record<Booking["status"], string> = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-green-100 text-green-700",
  completed: "bg-gray-100 text-gray-700",
  cancelled: "bg-red-100 text-red-700",
};

// Appointment dates are stored as midnight UTC, so they are read back in UTC
// to keep the calendar day the customer picked.
function formatDate(date: string, timeZone?: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone,
  });
}

function formatTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);

  const period = hours >= 12 ? "PM" : "AM";

  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${period}`;
}

function isUpcoming(booking: Booking) {
  return (
    (booking.status === "pending" || booking.status === "confirmed") &&
    !hasAppointmentStarted(booking.appointmentDate, booking.startTime)
  );
}

function BookingList({
  bookings,
  cancellingId,
  onCancel,
}: {
  bookings: Booking[];
  cancellingId?: string | null;
  onCancel?: (booking: Booking) => void;
}) {
  return (
    <ul className="mt-3 space-y-3">
      {bookings.map((booking) => (
        <li key={booking._id} className="rounded-lg border p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold">{booking.serviceName}</p>

              <p className="text-sm text-gray-600">{booking.shopName}</p>

              <p className="mt-1 text-sm text-gray-600">
                {formatDate(booking.appointmentDate, "UTC")} at{" "}
                {formatTime(booking.startTime)}
              </p>

              {booking.status === "cancelled" &&
                booking.cancelledBy === "shop" && (
                  <p className="mt-1 text-sm text-red-700">
                    Cancelled by the centre
                    {booking.cancellationReason &&
                      `: ${booking.cancellationReason}`}
                  </p>
                )}
            </div>

            <div className="text-right">
              <p className="font-semibold">₹{booking.finalPrice}</p>

              <span
                className={`mt-1 inline-block rounded px-2 py-1 text-xs font-medium ${STATUS_STYLES[booking.status]}`}
              >
                {STATUS_LABELS[booking.status]}
              </span>
            </div>
          </div>

          {onCancel && (
            <button
              type="button"
              onClick={() => onCancel(booking)}
              disabled={Boolean(cancellingId)}
              className="mt-3 text-sm font-medium text-red-600 underline disabled:text-gray-400"
            >
              {cancellingId === booking._id
                ? "Cancelling..."
                : "Cancel booking"}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function ProfilePage() {
  const router = useRouter();

  const { user, loading: authLoading } = useAuthUser();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState("");

  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState("");

  useEffect(() => {
    if (authLoading) {
      return;
    }

    // Also runs after logout, when the user becomes null.
    if (!user) {
      router.replace("/login");
      return;
    }

    const fetchProfile = async () => {
      try {
        const idToken = await user.getIdToken();

        const headers = { Authorization: `Bearer ${idToken}` };

        const [profileResponse, bookingsResponse] = await Promise.all([
          fetch("/api/auth/profile", { headers }),
          fetch("/api/appointments", { headers }),
        ]);

        const profileResult = await profileResponse.json();
        const bookingsResult = await bookingsResponse.json();

        if (!profileResponse.ok) {
          throw new Error(profileResult.message || "Failed to load profile");
        }

        if (!bookingsResponse.ok) {
          throw new Error(bookingsResult.message || "Failed to load bookings");
        }

        setProfile(profileResult.user);
        setBookings(bookingsResult.appointments);
      } catch (error) {
        console.error("Profile error:", error);

        setError(
          error instanceof Error ? error.message : "Something went wrong"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [user, authLoading, router]);

  // The header link includes #bookings, but that section only exists after
  // loading, so the browser cannot scroll to it on its own.
  useEffect(() => {
    if (!loading && window.location.hash === "#bookings") {
      document.getElementById("bookings")?.scrollIntoView();
    }
  }, [loading]);

  const startEditingName = () => {
    setName(profile?.name || "");
    setNameError("");
    setEditingName(true);
  };

  const saveName = async () => {
    if (!user) {
      return;
    }

    if (!name.trim()) {
      setNameError("Please enter your name.");
      return;
    }

    try {
      setSaving(true);
      setNameError("");

      const idToken = await user.getIdToken();

      const response = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ name }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to save your name");
      }

      setProfile(result.user);
      setEditingName(false);
    } catch (error) {
      console.error("Save name error:", error);

      setNameError(
        error instanceof Error ? error.message : "Failed to save your name"
      );
    } finally {
      setSaving(false);
    }
  };

  const cancelBooking = async (booking: Booking) => {
    if (!user) {
      return;
    }

    const confirmed = window.confirm(
      `Cancel ${booking.serviceName} at ${booking.shopName}? This cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    try {
      setCancellingId(booking._id);
      setCancelError("");

      const idToken = await user.getIdToken();

      const response = await fetch(
        `/api/appointments/${booking._id}/cancel`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to cancel booking");
      }

      setBookings((current) =>
        current.map((item) =>
          item._id === booking._id ? result.appointment : item
        )
      );
    } catch (error) {
      console.error("Cancel booking error:", error);

      setCancelError(
        error instanceof Error ? error.message : "Failed to cancel booking"
      );
    } finally {
      setCancellingId(null);
    }
  };

  if (authLoading || !user || loading) {
    return (
      <main className="min-h-screen bg-gray-50 p-6">
        <div className="mx-auto max-w-3xl">
          <p>Loading your profile...</p>
        </div>
      </main>
    );
  }

  const upcomingBookings = bookings.filter(isUpcoming).reverse();
  const pastBookings = bookings.filter((booking) => !isUpcoming(booking));

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <h1 className="text-3xl font-bold">My Profile</h1>

        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {/* User Information */}

        {profile && (
          <section className="rounded-xl bg-white p-5 shadow">
            <h2 className="text-lg font-semibold">Your Information</h2>

            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-gray-500">Name</dt>

                {editingName ? (
                  <dd className="mt-1">
                    <input
                      type="text"
                      autoComplete="name"
                      maxLength={100}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded border p-2 sm:w-72"
                    />

                    <div className="mt-2 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={saveName}
                        disabled={saving}
                        className="rounded bg-black px-3 py-2 text-white"
                      >
                        {saving ? "Saving..." : "Save"}
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingName(false)}
                        disabled={saving}
                        className="text-gray-600 underline"
                      >
                        Cancel
                      </button>
                    </div>

                    {nameError && (
                      <p className="mt-2 text-red-600">{nameError}</p>
                    )}
                  </dd>
                ) : (
                  <dd className="font-medium">
                    {profile.name || "Not added"}

                    <button
                      type="button"
                      onClick={startEditingName}
                      className="ml-3 font-normal text-blue-600 underline"
                    >
                      Edit
                    </button>
                  </dd>
                )}
              </div>

              {profile.phoneNumber && (
                <div>
                  <dt className="text-gray-500">Phone</dt>
                  <dd className="font-medium">{profile.phoneNumber}</dd>
                </div>
              )}

              {profile.email && (
                <div>
                  <dt className="text-gray-500">Email</dt>
                  <dd className="font-medium">{profile.email}</dd>
                </div>
              )}

              <div>
                <dt className="text-gray-500">Member since</dt>
                <dd className="font-medium">
                  {formatDate(profile.createdAt)}
                </dd>
              </div>
            </dl>
          </section>
        )}

        {/* Bookings */}

        <section id="bookings" className="rounded-xl bg-white p-5 shadow">
          <h2 className="text-lg font-semibold">My Bookings</h2>

          {cancelError && (
            <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {cancelError}
            </p>
          )}

          {bookings.length === 0 && !error ? (
            <p className="mt-3 text-sm text-gray-600">
              You have no bookings yet.{" "}
              <Link href="/" className="text-blue-600 underline">
                Browse healthcare services
              </Link>
            </p>
          ) : (
            <>
              {upcomingBookings.length > 0 && (
                <div className="mt-4">
                  <h3 className="font-medium">Upcoming</h3>
                  <BookingList
                    bookings={upcomingBookings}
                    cancellingId={cancellingId}
                    onCancel={cancelBooking}
                  />
                </div>
              )}

              {pastBookings.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-medium">Past and cancelled</h3>
                  <BookingList bookings={pastBookings} />
                </div>
              )}
            </>
          )}
        </section>

        {/* Partner and admin entry points */}

        <section className="flex flex-wrap gap-3 rounded-xl border bg-white p-6">
          <Link
            href="/partner"
            className="rounded-lg border px-4 py-2 font-medium hover:bg-gray-50"
          >
            {profile?.role === "shop_owner" ? "Manage my centre" : "List your centre"}
          </Link>

          {profile?.role === "admin" && (
            <Link
              href="/admin"
              className="rounded-lg border px-4 py-2 font-medium hover:bg-gray-50"
            >
              Admin panel
            </Link>
          )}
        </section>

        {/* Logout */}

        <button
          type="button"
          onClick={() => signOut(auth)}
          className="w-full rounded-xl border border-red-300 bg-white px-6 py-3 font-semibold text-red-600 hover:bg-red-50"
        >
          Logout
        </button>
      </div>
    </main>
  );
}
