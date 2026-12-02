import { SHOP_STATUS_LABELS, SHOP_STATUS_STYLES, ShopStatus } from "@/types/shop";

const STATUS_MESSAGES: Record<ShopStatus, string> = {
  draft:
    "Your application hasn't been submitted yet. Fill in your details, upload your documents and add your tests, then submit it for review.",
  pending:
    "Your application has been submitted and is waiting for review. Customers can't see your centre yet.",
  under_review:
    "Our team is reviewing your documents and details. Customers can't see your centre yet.",
  approved:
    "Your centre is live. Customers can find it and book your tests. You can keep your tests and prices up to date below.",
  rejected:
    "Your application needs changes before it can be approved. Update it and submit it again.",
  suspended:
    "Your centre is temporarily hidden from customers. Contact Swasthik support for details.",
};

export default function StatusBanner({
  status,
  reviewNote,
}: {
  status: ShopStatus;
  reviewNote?: string;
}) {
  return (
    <div className="rounded-lg border p-4">
      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-600">Application status</span>

        <span
          className={`rounded px-2 py-1 text-xs font-medium ${SHOP_STATUS_STYLES[status]}`}
        >
          {SHOP_STATUS_LABELS[status]}
        </span>
      </div>

      <p className="mt-2 text-sm text-gray-700">{STATUS_MESSAGES[status]}</p>

      {reviewNote && (status === "rejected" || status === "suspended") && (
        <p className="mt-3 rounded bg-red-50 p-3 text-sm text-red-800">
          <span className="font-medium">Reviewer&apos;s note:</span>{" "}
          {reviewNote}
        </p>
      )}
    </div>
  );
}
