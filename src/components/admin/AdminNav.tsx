"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Dashboard", description: "Overview" },
  {
    href: "/admin/shops",
    label: "Shop applications",
    description: "Approve or reject centres",
  },
  { href: "/admin/users", label: "Users", description: "Accounts and roles" },
  { href: "/admin/bookings", label: "Bookings", description: "All appointments" },
];

export default function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="space-y-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
          Swasthik
        </p>
        <p className="mt-1 font-semibold">Admin panel</p>
      </div>

      {/* A row of tabs on small screens, a sidebar list from md up. */}
      <ul className="flex gap-2 overflow-x-auto md:flex-col md:overflow-visible">
        {ITEMS.map((item) => {
          // Shop detail pages keep "Shop applications" highlighted.
          const active =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);

          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-lg px-3 py-2 ${
                  active
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                <span className="block text-sm font-medium">{item.label}</span>
                <span className="hidden text-xs text-gray-500 md:block">
                  {item.description}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
