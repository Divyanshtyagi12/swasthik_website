/*
 * A readable, stable invoice number from the booking itself, so nothing
 * extra has to be stored: SW-<booked on, YYYYMMDD>-<end of booking id>.
 */

export function invoiceNumber(booking: {
  _id: { toString(): string };
  createdAt: Date | string;
}) {
  const bookedOn = new Date(booking.createdAt)
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");

  return `SW-${bookedOn}-${booking._id.toString().slice(-6).toUpperCase()}`;
}
