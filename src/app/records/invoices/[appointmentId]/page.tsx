"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { authFetch } from "@/lib/auth/authFetch";
import { useAuthUser } from "@/lib/auth/useAuthUser";
import { formatDate, formatTime } from "@/lib/format";

interface InvoiceData {
  invoiceNumber: string;
  issuedOn: string;
  booking: {
    serviceName: string;
    appointmentDate: string;
    startTime: string;
    originalPrice: number;
    discountPercentage: number;
    finalPrice: number;
  };
  shop: {
    name: string;
    phoneNumber?: string;
    email?: string;
    address?: {
      addressLine: string;
      city: string;
      state: string;
      pincode: string;
    };
  };
  customer: {
    name?: string;
    email?: string;
    phoneNumber?: string;
  };
}

const rupees = (amount: number) =>
  `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function InvoicePage({
  params,
}: {
  params: Promise<{ appointmentId: string }>;
}) {
  const { appointmentId } = use(params);

  const router = useRouter();

  const { user, loading: authLoading } = useAuthUser();

  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!user) {
      router.replace(
        `/login?next=${encodeURIComponent(window.location.pathname)}`
      );
      return;
    }

    const load = async () => {
      try {
        const result = await authFetch<{ invoice: InvoiceData }>(
          user,
          `/api/records/invoices/${appointmentId}`
        );

        setInvoice(result.invoice);
      } catch (error) {
        setError(
          error instanceof Error ? error.message : "Something went wrong"
        );
      }
    };

    load();
  }, [user, authLoading, router, appointmentId]);

  if (error) {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <p className="text-red-600">{error}</p>
      </main>
    );
  }

  if (!invoice) {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <p>Loading...</p>
      </main>
    );
  }

  const { booking, shop, customer } = invoice;

  const discount = booking.originalPrice - booking.finalPrice;

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6 print:p-0">
      <div className="flex items-center justify-between print:hidden">
        <Link
          href="/records?tab=invoices"
          className="text-sm text-blue-600 underline"
        >
          Back to invoices
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white"
        >
          Print or save as PDF
        </button>
      </div>

      <article className="space-y-6 rounded-xl border bg-white p-6 print:border-0">
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xl font-bold">Swasthik</p>
            <p className="text-sm text-gray-600">Invoice</p>
          </div>

          <div className="text-right text-sm">
            <p className="font-semibold">{invoice.invoiceNumber}</p>
            <p className="text-gray-600">
              Issued {formatDate(invoice.issuedOn)}
            </p>
          </div>
        </header>

        <div className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-gray-500">Provider</p>
            <p className="font-semibold">{shop.name}</p>
            {shop.address && (
              <p>
                {shop.address.addressLine}, {shop.address.city},{" "}
                {shop.address.state} - {shop.address.pincode}
              </p>
            )}
            {shop.phoneNumber && <p>{shop.phoneNumber}</p>}
            {shop.email && <p>{shop.email}</p>}
          </div>

          <div>
            <p className="text-gray-500">Billed to</p>
            <p className="font-semibold">{customer.name || "Customer"}</p>
            {customer.email && <p>{customer.email}</p>}
            {customer.phoneNumber && <p>{customer.phoneNumber}</p>}
          </div>
        </div>

        <table className="w-full text-left text-sm">
          <thead className="border-b text-gray-500">
            <tr>
              <th className="py-2">Service</th>
              <th className="py-2">Date</th>
              <th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b">
              <td className="py-2 font-medium">{booking.serviceName}</td>
              <td className="py-2">
                {formatDate(booking.appointmentDate, "UTC")},{" "}
                {formatTime(booking.startTime)}
              </td>
              <td className="py-2 text-right">{rupees(booking.originalPrice)}</td>
            </tr>
          </tbody>
        </table>

        <dl className="ml-auto w-full max-w-xs space-y-1 text-sm">
          {discount > 0 && (
            <div className="flex justify-between text-green-700">
              <dt>Discount ({booking.discountPercentage}%)</dt>
              <dd>−{rupees(discount)}</dd>
            </div>
          )}

          <div className="flex justify-between border-t pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd>{rupees(booking.finalPrice)}</dd>
          </div>

          <div className="flex justify-between text-gray-600">
            <dt>Payment</dt>
            <dd>At the centre</dd>
          </div>
        </dl>

        <p className="text-xs text-gray-500">
          This invoice is generated by Swasthik from your completed booking.
          For payment receipts or tax invoices, please contact {shop.name}.
        </p>
      </article>
    </main>
  );
}
