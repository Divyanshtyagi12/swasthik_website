"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import AddRecordForm from "@/components/records/AddRecordForm";
import RecordCard from "@/components/records/RecordCard";
import { authFetch } from "@/lib/auth/authFetch";
import { useAuthUser } from "@/lib/auth/useAuthUser";
import { formatDate } from "@/lib/format";
import { HealthRecordItem, RecordKind } from "@/types/records";

interface Invoice {
  _id: string;
  invoiceNumber: string;
  serviceName: string;
  shopName: string;
  appointmentDate: string;
  finalPrice: number;
}

const TABS = [
  ["reports", "Reports"],
  ["prescriptions", "Prescriptions"],
  ["invoices", "Invoices"],
] as const;

type Tab = (typeof TABS)[number][0];

const KIND_FOR_TAB: Partial<Record<Tab, RecordKind>> = {
  reports: "report",
  prescriptions: "prescription",
};

function byYear(records: HealthRecordItem[]) {
  const groups = new Map<string, HealthRecordItem[]>();

  for (const record of records) {
    const year = record.recordDate.slice(0, 4);

    groups.set(year, [...(groups.get(year) || []), record]);
  }

  return [...groups.entries()];
}

function Summary({ reports }: { reports: HealthRecordItem[] }) {
  const attention = reports.filter(
    (record) => record.riskLevel === "attention"
  ).length;

  const latest = reports[0];

  return (
    <div className="grid grid-cols-3 gap-3">
      <div className="rounded-xl bg-white p-3 shadow-sm">
        <p className="text-xs text-gray-500">Reports</p>
        <p className="text-xl font-semibold">{reports.length}</p>
      </div>

      <div
        className={`rounded-xl p-3 shadow-sm ${attention ? "bg-red-50" : "bg-white"}`}
      >
        <p className="text-xs text-gray-500">Marked needs attention</p>
        <p className={`text-xl font-semibold ${attention ? "text-red-700" : ""}`}>
          {attention}
        </p>
      </div>

      <div className="rounded-xl bg-white p-3 shadow-sm">
        <p className="text-xs text-gray-500">Last test</p>
        <p className="text-sm font-semibold">
          {latest ? formatDate(latest.recordDate, "UTC") : "None yet"}
        </p>
      </div>
    </div>
  );
}

export default function HealthRecordsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const requested = use(searchParams).tab;

  const tab: Tab = TABS.some(([value]) => value === requested)
    ? (requested as Tab)
    : "reports";

  const router = useRouter();

  const { user, loading: authLoading } = useAuthUser();

  const [records, setRecords] = useState<HealthRecordItem[] | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [error, setError] = useState("");

  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!user) {
      router.replace("/login?next=/records");
      return;
    }

    const load = async () => {
      try {
        const [recordResult, invoiceResult] = await Promise.all([
          authFetch<{ records: HealthRecordItem[] }>(user, "/api/records"),
          authFetch<{ invoices: Invoice[] }>(user, "/api/records/invoices"),
        ]);

        setRecords(recordResult.records);
        setInvoices(invoiceResult.invoices);
      } catch (error) {
        setError(
          error instanceof Error ? error.message : "Something went wrong"
        );
      }
    };

    load();
  }, [user, authLoading, router]);

  if (error) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <p className="text-red-600">{error}</p>
      </main>
    );
  }

  if (!user || !records) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <p>Loading...</p>
      </main>
    );
  }

  const kind = KIND_FOR_TAB[tab];

  const query = search.trim().toLowerCase();

  const shown = records.filter(
    (record) =>
      record.kind === kind &&
      (!query ||
        record.title.toLowerCase().includes(query) ||
        record.providerName?.toLowerCase().includes(query))
  );

  const deleteRecord = async (record: HealthRecordItem) => {
    await authFetch(user, `/api/records/${record._id}`, { method: "DELETE" });

    setRecords((current) =>
      (current || []).filter((item) => item._id !== record._id)
    );
  };

  const addRecord = (record: HealthRecordItem) => {
    // Re-sort so the new record lands in date order.
    setRecords((current) =>
      [...(current || []), record].sort((a, b) =>
        b.recordDate.localeCompare(a.recordDate)
      )
    );
    setAdding(false);
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-3xl space-y-5 p-6">
        <div>
          <h1 className="text-2xl font-bold">Health Records</h1>
          <p className="text-sm text-gray-600">
            Your test reports, prescriptions and invoices in one place.
          </p>
        </div>

        <div className="flex gap-2">
          {TABS.map(([value, label]) => (
            <Link
              key={value}
              href={`/records?tab=${value}`}
              replace
              onClick={() => {
                setAdding(false);
                setSearch("");
              }}
              className={`flex-1 rounded-full border px-4 py-2 text-center text-sm font-medium ${
                tab === value
                  ? "border-gray-900 bg-gray-900 text-white"
                  : "bg-white hover:bg-gray-50"
              }`}
            >
              {label}
            </Link>
          ))}
        </div>

        {tab === "reports" && (
          <Summary
            reports={records.filter((record) => record.kind === "report")}
          />
        )}

        {kind && (
          <>
            <div className="flex flex-wrap gap-3">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={
                  kind === "report"
                    ? "Search by test or lab"
                    : "Search by title or doctor"
                }
                className="min-w-0 flex-1 rounded-lg border bg-white px-3 py-2 text-sm"
              />

              {!adding && (
                <button
                  type="button"
                  onClick={() => setAdding(true)}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white"
                >
                  + Add {kind === "report" ? "report" : "prescription"}
                </button>
              )}
            </div>

            {adding && (
              <AddRecordForm
                user={user}
                kind={kind}
                onAdded={addRecord}
                onClose={() => setAdding(false)}
              />
            )}

            {shown.length === 0 ? (
              <div className="rounded-xl bg-white p-6 text-center text-sm text-gray-600 shadow-sm">
                {query
                  ? "Nothing matches your search."
                  : kind === "report"
                    ? "No reports yet. Reports from tests you book on Swasthik appear here automatically, and you can add reports from other labs."
                    : "No prescriptions yet. Add your doctor's prescriptions to keep them handy."}
              </div>
            ) : (
              byYear(shown).map(([year, items]) => (
                <section key={year}>
                  <h2 className="mb-2 text-sm font-semibold text-gray-500">
                    {year}
                  </h2>

                  <ul className="space-y-3">
                    {items.map((record) => (
                      <RecordCard
                        key={record._id}
                        user={user}
                        record={record}
                        onDelete={deleteRecord}
                      />
                    ))}
                  </ul>
                </section>
              ))
            )}
          </>
        )}

        {tab === "invoices" &&
          (invoices.length === 0 ? (
            <div className="rounded-xl bg-white p-6 text-center text-sm text-gray-600 shadow-sm">
              No invoices yet. An invoice appears here once a centre marks your
              booking completed.
            </div>
          ) : (
            <ul className="space-y-3">
              {invoices.map((invoice) => (
                <li
                  key={invoice._id}
                  className="flex items-center justify-between gap-3 rounded-xl border bg-white p-4 shadow-sm"
                >
                  <div>
                    <p className="font-semibold">{invoice.serviceName}</p>
                    <p className="text-sm text-gray-600">
                      {invoice.shopName} ·{" "}
                      {formatDate(invoice.appointmentDate, "UTC")}
                    </p>
                    <p className="text-xs text-gray-500">
                      {invoice.invoiceNumber}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-semibold">₹{invoice.finalPrice}</p>
                    <Link
                      href={`/records/invoices/${invoice._id}`}
                      className="text-sm font-medium text-blue-600 underline"
                    >
                      View invoice
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          ))}

        <p className="text-xs text-gray-500">
          The summary on a report is the lab&apos;s own. Please discuss your
          results with a doctor. Only you and the centre that did the test can
          see your records.
        </p>
      </div>
    </main>
  );
}
