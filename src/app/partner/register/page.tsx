"use client";

import Link from "next/link";

import { usePartner } from "@/components/partner/PartnerProvider";
import Section, { PageHeading } from "@/components/partner/Section";
import ShopDetailsForm, {
  ShopDetailsPayload,
} from "@/components/partner/ShopDetailsForm";
import { authFetch } from "@/lib/auth/authFetch";
import { ShopRecord } from "@/types/shop";

const STEPS = [
  ["Create owner account", "Log in with Google or your phone number."],
  ["Enter centre details", "Name, contact details, address and registration numbers."],
  ["Upload documents", "Business registration and any licence your state requires."],
  ["Add tests and prices", "Pick from the Swasthik test catalogue and set your prices."],
  ["Submit for review", "Our team verifies your centre. We email you when it's live."],
];

export default function PartnerRegisterPage() {
  const { user, setShop } = usePartner();

  // Saving the shop is enough: the partner layout then moves the owner on
  // to My Shop to upload documents.
  const register = async (payload: ShopDetailsPayload) => {
    if (!user) {
      return;
    }

    const result = await authFetch<{ shop: ShopRecord }>(
      user,
      "/api/partner/shop",
      { method: "POST", body: JSON.stringify(payload) }
    );

    setShop(result.shop);
  };

  return (
    <>
      <PageHeading
        title="List your centre on Swasthik"
        description="Reach customers looking for diagnostic tests near them. Every centre is verified by our team before it is shown to customers."
      />

      <ol className="grid gap-3 sm:grid-cols-5">
        {STEPS.map(([title, text], index) => (
          <li key={title} className="rounded-lg border p-3">
            <p className="text-xs font-medium text-gray-500">Step {index + 1}</p>
            <p className="mt-1 text-sm font-semibold">{title}</p>
            <p className="mt-1 text-xs text-gray-600">{text}</p>
          </li>
        ))}
      </ol>

      {!user ? (
        <Section title="Create owner account">
          <p className="text-sm text-gray-700">
            Log in or sign up to start your application. You can use the same
            account you book tests with.
          </p>

          <Link
            href="/login?next=/partner/register"
            className="mt-4 inline-block rounded bg-blue-600 px-4 py-2 font-medium text-white"
          >
            Continue with Google or phone
          </Link>
        </Section>
      ) : (
        <Section title="Centre details">
          <p className="mb-4 text-sm text-gray-600">
            You can change these until you submit your application.
          </p>

          <ShopDetailsForm saveLabel="Create application" onSave={register} />
        </Section>
      )}
    </>
  );
}
