import PartnerNav from "@/components/partner/PartnerNav";
import PartnerProvider from "@/components/partner/PartnerProvider";

export default function PartnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-6xl p-6">
      <PartnerProvider>
        <div className="grid gap-6 md:grid-cols-[220px_1fr]">
          <aside className="md:border-r md:pr-4">
            <PartnerNav />
          </aside>

          <main className="min-w-0 space-y-6">{children}</main>
        </div>
      </PartnerProvider>
    </div>
  );
}
