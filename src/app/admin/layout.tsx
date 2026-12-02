import AdminNav from "@/components/admin/AdminNav";
import AdminProvider from "@/components/admin/AdminProvider";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-6xl p-6">
      <AdminProvider>
        <div className="grid gap-6 md:grid-cols-[220px_1fr]">
          <aside className="md:border-r md:pr-4">
            <AdminNav />
          </aside>

          <main className="min-w-0 space-y-6">{children}</main>
        </div>
      </AdminProvider>
    </div>
  );
}
