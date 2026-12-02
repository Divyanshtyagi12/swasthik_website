import { escapeHtml, sendEmail } from "@/lib/email/sendEmail";

interface BookingEmailDetails {
  to: string;
  customerName?: string;
  serviceName: string;
  shopName: string;
  shopPhoneNumber?: string;
  shopAddress?: {
    addressLine: string;
    city: string;
    state: string;
    pincode: string;
  };
  appointmentDate: Date;
  startTime: string;
  finalPrice: number;
}

function formatTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);

  const period = hours >= 12 ? "PM" : "AM";

  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${period}`;
}

function sendBookingEmail(
  subject: string,
  intro: string,
  details: BookingEmailDetails
) {
  const { shopAddress } = details;

  // Appointment dates are stored as midnight UTC.
  const date = details.appointmentDate.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  const rows: [string, string][] = [
    ["Service", details.serviceName],
    ["Provider", details.shopName],
  ];

  if (shopAddress) {
    rows.push([
      "Address",
      `${shopAddress.addressLine}, ${shopAddress.city}, ${shopAddress.state} - ${shopAddress.pincode}`,
    ]);
  }

  if (details.shopPhoneNumber) {
    rows.push(["Provider phone", details.shopPhoneNumber]);
  }

  rows.push(
    ["Date", date],
    ["Time", formatTime(details.startTime)],
    ["Amount", `₹${details.finalPrice}`]
  );

  const greeting = details.customerName
    ? `Hello ${details.customerName},`
    : "Hello,";

  return sendEmail({
    to: details.to,
    subject,
    text: [
      greeting,
      "",
      intro,
      "",
      ...rows.map(([label, value]) => `${label}: ${value}`),
    ].join("\n"),
    html: `
      <p>${escapeHtml(greeting)}</p>
      <p>${escapeHtml(intro)}</p>
      <table cellpadding="6" style="border-collapse: collapse;">
        ${rows
          .map(
            ([label, value]) =>
              `<tr><td style="color: #6b7280;">${escapeHtml(label)}</td><td><strong>${escapeHtml(value)}</strong></td></tr>`
          )
          .join("")}
      </table>
    `,
  });
}

// Sent when the customer books. The centre still has to confirm it.
export function sendBookingReceived(details: BookingEmailDetails) {
  return sendBookingEmail(
    `Booking received: ${details.serviceName} at ${details.shopName}`,
    `Thank you for your booking. ${details.shopName} will confirm your appointment shortly. Here are the details:`,
    details
  );
}

export function sendBookingConfirmed(details: BookingEmailDetails) {
  return sendBookingEmail(
    `Booking confirmed: ${details.serviceName} at ${details.shopName}`,
    `${details.shopName} has confirmed your appointment. Here are the details:`,
    details
  );
}

export function sendBookingCancelledByCentre(
  details: BookingEmailDetails & { reason: string }
) {
  return sendBookingEmail(
    `Booking cancelled by ${details.shopName}: ${details.serviceName}`,
    `${details.shopName} had to cancel your appointment. Reason: ${details.reason}. These were the booking details:`,
    details
  );
}

export function sendReportReady(details: BookingEmailDetails) {
  return sendBookingEmail(
    `Your report is ready: ${details.serviceName} at ${details.shopName}`,
    `Your ${details.serviceName} report from ${details.shopName} is ready. You can view and download it under Health Records on Swasthik.`,
    details
  );
}

// Sent when the customer cancels.
export function sendBookingCancellation(details: BookingEmailDetails) {
  return sendBookingEmail(
    `Booking cancelled: ${details.serviceName} at ${details.shopName}`,
    "Your appointment has been cancelled. These were the booking details:",
    details
  );
}
