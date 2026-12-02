"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { REGISTER_PATH, usePartner } from "@/components/partner/PartnerProvider";
import { SHOP_STATUS_LABELS, SHOP_STATUS_STYLES } from "@/types/shop";

interface NavItem {
  href: string;
  label: string;
  description: string;
  done?: boolean;
  badge?: number;
}

export default function PartnerNav() {
  const pathname = usePathname();

  const { shop, services, documents, pendingBookings } = usePartner();

  const items: NavItem[] = shop
    ? [
        {
          href: "/partner",
          label: "Dashboard",
          description: "Status and submission",
        },
        {
          href: "/partner/bookings",
          label: "Bookings",
          description: "Confirm appointments",
          badge: pendingBookings,
        },
        {
          href: "/partner/shop",
          label: "My Shop",
          description: "Manage centre details",
          done: documents.length > 0,
        },
        {
          href: "/partner/tests",
          label: "My Tests",
          description: "Manage tests and prices",
          done: services.some((service) => service.isAvailable),
        },
        {
          href: "/partner/availability",
          label: "Availability",
          description: "Manage booking slots",
        },
      ]
    : [
        {
          href: REGISTER_PATH,
          label: "Register",
          description: "Create owner account",
        },
      ];

  return (
    <nav className="space-y-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
          Partner
        </p>

        <p className="mt-1 font-semibold">{shop?.name || "List your centre"}</p>

        {shop && (
          <span
            className={`mt-2 inline-block rounded px-2 py-1 text-xs font-medium ${SHOP_STATUS_STYLES[shop.status]}`}
          >
            {SHOP_STATUS_LABELS[shop.status]}
          </span>
        )}
      </div>

      {/* A row of tabs on small screens, a sidebar list from md up. */}
      <ul className="flex gap-2 overflow-x-auto md:flex-col md:overflow-visible">
        {items.map((item) => {
          const active = pathname === item.href;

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
                <span className="flex items-center gap-2 text-sm font-medium">
                  {item.label}
                  {Boolean(item.badge) && (
                    <span className="rounded-full bg-red-600 px-2 text-xs text-white">
                      {item.badge}
                    </span>
                  )}

                  {item.done && (
                    <span className="text-green-600" aria-label="done">
                      ✓
                    </span>
                  )}
                </span>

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
