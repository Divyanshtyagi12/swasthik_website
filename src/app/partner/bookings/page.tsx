"use client";

import { useEffect, useState } from "react";

import BookingReport, {
  BookingReportInfo,
} from "@/components/partner/BookingReport";
import { useOwnerShop } from "@/components/partner/PartnerProvider";
import Section, { PageHeading } from "@/components/partner/Section";
import { hasAppointmentStarted } from "@/lib/appointments/hasAppointmentStarted";
import { authFetch } from "@/lib/auth/authFetch";
import { formatDate, formatTime } from "@/lib/format";

type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";

interface PartnerBooking {
  _id: string;
  serviceName: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  finalPrice: number;
  status: BookingStatus;
  cancelledBy?: "customer" | "shop";
  cancellationReason?: string;
  userId: { name?: string; email?: string; phoneNumber?: string } | null;
  report?: BookingReportInfo | null;
}

type Action = "confirm" | "complete" | "cancel";

const STATUS_STYLES: Record<BookingStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-green-100 text-green-700",
  completed: "bg-gray-100 text-gray-700",
  cancelled: "bg-red-100 text-red-700",
};

const STATUS_LABELS: Record<BookingStatus, string> = {
  pending: "Waiting for you",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

const isOpen = (booking: PartnerBooking) =>
  booking.status === "pending" || booking.status === "confirmed";

const started = (booking: PartnerBooking) =>
  hasAppointmentStarted(booking.appointmentDate, booking.startTime);

type ReportHandler = (bookingId: string, report: BookingReportInfo) => void;

function BookingRow({
  booking,
  busy,
  onAction,
  onReport,
}: {
  booking: PartnerBooking;
  busy: boolean;
  onAction: (booking: PartnerBooking, action: Action, reason?: string) => Promise<void>;
  onReport: ReportHandler;
}) {
  const { user } = useOwnerShop();

  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");

  const customer = booking.userId;

  const hasStarted = started(booking);

  const canConfirm = booking.status === "pending" && !hasStarted;
  const canCancel = isOpen(booking) && !hasStarted;
  const canComplete = isOpen(booking) && hasStarted;

  return (
    <li className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{booking.serviceName}</p>

          <p className="text-sm text-gray-700">
            {formatDate(booking.appointmentDate, "UTC")},{" "}
            {formatTime(booking.startTime)} – {formatTime(booking.endTime)}
          </p>

          <p className="mt-1 text-sm text-gray-600">
            {customer?.name || "Customer"}
            {customer?.phoneNumber && (
              <>
                {" · "}
                <a href={`tel:${customer.phoneNumber}`} className="underline">
                  {customer.phoneNumber}
                </a>
              </>
            )}
            {customer?.email && (
              <>
                {" · "}
                <a href={`mailto:${customer.email}`} className="underline">
                  {customer.email}
                </a>
              </>
            )}
          </p>

          {booking.status === "cancelled" && (
            <p className="mt-1 text-sm text-gray-600">
              Cancelled by {booking.cancelledBy === "shop" ? "you" : "the customer"}
              {booking.cancellationReason && `: ${booking.cancellationReason}`}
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

      {(canConfirm || canCancel || canComplete) && !cancelling && (
        <div className="mt-3 flex flex-wrap gap-3">
          {canConfirm && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onAction(booking, "confirm")}
              className="rounded bg-green-600 px-4 py-2 text-sm font-medium text-white disabled:bg-gray-400"
            >
              {busy ? "Saving..." : "Confirm"}
            </button>
          )}

          {canComplete && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onAction(booking, "complete")}
              className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:bg-gray-400"
            >
              {busy ? "Saving..." : "Mark completed"}
            </button>
          )}

          {canCancel && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setCancelling(true)}
              className="rounded border border-red-300 px-4 py-2 text-sm font-medium text-red-600 disabled:text-gray-400"
            >
              Cancel booking
            </button>
          )}
        </div>
      )}

      {booking.status === "completed" && (
        <BookingReport
          user={user}
          appointmentId={booking._id}
          report={booking.report || null}
          onUploaded={(report) => onReport(booking._id, report)}
        />
      )}

      {cancelling && (
        <form
          className="mt-3 space-y-2 rounded border border-red-200 bg-red-50 p-3"
          onSubmit={async (event) => {
            event.preventDefault();
            await onAction(booking, "cancel", reason);
          }}
        >
          <label className="block text-sm font-medium">
            Reason, shown to the customer
            <input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              required
              maxLength={500}
              placeholder="For example: technician unavailable that day"
              className="mt-1 w-full rounded border bg-white px-3 py-2"
            />
          </label>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={busy || !reason.trim()}
              className="rounded bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:bg-gray-400"
            >
              {busy ? "Cancelling..." : "Cancel booking"}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => setCancelling(false)}
              className="text-sm font-medium underline"
            >
              Keep booking
            </button>
          </div>
        </form>
      )}
    </li>
  );
}

function BookingSection({
  title,
  empty,
  bookings,
  busyId,
  onAction,
  onReport,
}: {
  title: string;
  empty: string;
  bookings: PartnerBooking[];
  busyId: string | null;
  onAction: (booking: PartnerBooking, action: Action, reason?: string) => Promise<void>;
  onReport: ReportHandler;
}) {
  return (
    <Section title={`${title} (${bookings.length})`}>
      {bookings.length === 0 ? (
        <p className="text-sm text-gray-600">{empty}</p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {bookings.map((booking) => (
            <BookingRow
              key={`${booking._id}-${booking.status}`}
              booking={booking}
              busy={busyId === booking._id}
              onAction={onAction}
              onReport={onReport}
            />
          ))}
        </ul>
      )}
    </Section>
  );
}

export default function PartnerBookingsPage() {
  const { user, shop, setPendingBookings } = useOwnerShop();

  const [bookings, setBookings] = useState<PartnerBooking[] | null>(null);
  const [error, setError] = useState("");

  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const result = await authFetch<{ bookings: PartnerBooking[] }>(
          user,
          "/api/partner/bookings"
        );

        setBookings(result.bookings);
      } catch (error) {
        setError(
          error instanceof Error ? error.message : "Something went wrong"
        );
      }
    };

    load();
  }, [user]);

  const attachReport: ReportHandler = (bookingId, report) =>
    setBookings((current) =>
      (current || []).map((item) =>
        item._id === bookingId ? { ...item, report } : item
      )
    );

  const runAction = async (
    booking: PartnerBooking,
    action: Action,
    reason?: string
  ) => {
    setBusyId(booking._id);
    setActionError("");

    try {
      const result = await authFetch<{ booking: PartnerBooking }>(
        user,
        `/api/partner/bookings/${booking._id}/status`,
        { method: "POST", body: JSON.stringify({ action, reason }) }
      );

      const updated = (bookings || []).map((item) =>
        // Keep the report info, which the status response leaves out.
        item._id === result.booking._id ? { ...item, ...result.booking } : item
      );

      setBookings(updated);

      setPendingBookings(
        updated.filter((item) => item.status === "pending" && !started(item))
          .length
      );
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  };

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  if (!bookings) {
    return <p>Loading...</p>;
  }

  // The API sends newest first; upcoming lists read better soonest first.
  const soonestFirst = (list: PartnerBooking[]) => [...list].reverse();

  const toConfirm = soonestFirst(
    bookings.filter((item) => item.status === "pending" && !started(item))
  );

  const upcoming = soonestFirst(
    bookings.filter((item) => item.status === "confirmed" && !started(item))
  );

  const toComplete = bookings.filter((item) => isOpen(item) && started(item));

  const past = bookings.filter((item) => !isOpen(item));

  return (
    <>
      <PageHeading
        title="Bookings"
        description={
          shop.status === "approved"
            ? "Confirm new bookings so customers know their appointment is set. Customers are emailed when you confirm or cancel."
            : "Customers can book once your centre is approved."
        }
      />

      {actionError && <p className="text-sm text-red-600">{actionError}</p>}

      <BookingSection
        title="Waiting for you to confirm"
        empty="No new bookings to confirm."
        bookings={toConfirm}
        busyId={busyId}
        onAction={runAction}
        onReport={attachReport}
      />

      <BookingSection
        title="Upcoming confirmed"
        empty="No confirmed upcoming appointments."
        bookings={upcoming}
        busyId={busyId}
        onAction={runAction}
        onReport={attachReport}
      />

      {toComplete.length > 0 && (
        <BookingSection
          title="Time passed: mark completed"
          empty=""
          bookings={toComplete}
          busyId={busyId}
          onAction={runAction}
          onReport={attachReport}
        />
      )}

      <BookingSection
        title="Past and cancelled"
        empty="No past bookings yet."
        bookings={past}
        busyId={busyId}
        onAction={runAction}
        onReport={attachReport}
      />
    </>
  );
}
