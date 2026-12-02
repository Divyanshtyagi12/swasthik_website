import { escapeHtml, sendEmail } from "@/lib/email/sendEmail";

interface ShopReviewEmailDetails {
  to: string;
  ownerName?: string;
  shopName: string;
  note?: string;
}

function sendShopReviewEmail(
  subject: string,
  paragraphs: string[],
  details: ShopReviewEmailDetails
) {
  const greeting = details.ownerName
    ? `Hello ${details.ownerName},`
    : "Hello,";

  const lines = [greeting, ...paragraphs];

  return sendEmail({
    to: details.to,
    subject,
    text: lines.join("\n\n"),
    html: lines.map((line) => `<p>${escapeHtml(line)}</p>`).join(""),
  });
}

export function sendShopApproved(details: ShopReviewEmailDetails) {
  return sendShopReviewEmail(
    `${details.shopName} is now live on Swasthik`,
    [
      `Your application for ${details.shopName} has been approved. Customers can now find your centre and book your tests.`,
      "You can update your tests and prices at any time from the partner page.",
    ],
    details
  );
}

export function sendShopRejected(details: ShopReviewEmailDetails) {
  return sendShopReviewEmail(
    `Changes needed for ${details.shopName}`,
    [
      `Your application for ${details.shopName} needs changes before it can be approved.`,
      ...(details.note ? [`Reviewer's note: ${details.note}`] : []),
      "You can edit your application and submit it again from the partner page.",
    ],
    details
  );
}
