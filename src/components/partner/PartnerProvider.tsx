"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { usePathname, useRouter } from "next/navigation";

import { authFetch } from "@/lib/auth/authFetch";
import { useAuthUser } from "@/lib/auth/useAuthUser";
import {
  ShopDocumentRecord,
  ShopRecord,
  ShopServiceRecord,
} from "@/types/shop";

export const REGISTER_PATH = "/partner/register";

interface PartnerData {
  user: User | null;
  shop: ShopRecord | null;
  services: ShopServiceRecord[];
  documents: ShopDocumentRecord[];
  setShop: (shop: ShopRecord) => void;
  setServices: (services: ShopServiceRecord[]) => void;
  setDocuments: (documents: ShopDocumentRecord[]) => void;
  // Upcoming bookings still waiting for the centre to confirm.
  pendingBookings: number;
  setPendingBookings: (count: number) => void;
}

interface PartnerShopResponse {
  shop: ShopRecord | null;
  services?: ShopServiceRecord[];
  documents?: ShopDocumentRecord[];
  pendingBookings?: number;
}

const PartnerContext = createContext<PartnerData | null>(null);

export function usePartner() {
  const value = useContext(PartnerContext);

  if (!value) {
    throw new Error("usePartner must be used inside PartnerProvider");
  }

  return value;
}

/*
 * For every partner page except register, where the provider has already
 * made sure there is a logged-in owner with an application.
 */

export function useOwnerShop() {
  const { user, shop, ...rest } = usePartner();

  if (!user || !shop) {
    throw new Error("useOwnerShop needs a logged-in owner with a shop");
  }

  return { user, shop, ...rest };
}

/*
 * Loads the owner's application once for every partner page, and sends
 * people without one to the register page.
 */

export default function PartnerProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const { user, loading: authLoading } = useAuthUser();

  const [shop, setShop] = useState<ShopRecord | null>(null);
  const [services, setServices] = useState<ShopServiceRecord[]>([]);
  const [documents, setDocuments] = useState<ShopDocumentRecord[]>([]);
  const [pendingBookings, setPendingBookings] = useState(0);

  // The uid the data was loaded for, so a different login reloads it.
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user || loadedFor === user.uid) {
      return;
    }

    const load = async () => {
      try {
        const result = await authFetch<PartnerShopResponse>(
          user,
          "/api/partner/shop"
        );

        setShop(result.shop);
        setServices(result.services || []);
        setDocuments(result.documents || []);
        setPendingBookings(result.pendingBookings || 0);
        setLoadedFor(user.uid);
      } catch (error) {
        setError(
          error instanceof Error ? error.message : "Something went wrong"
        );
      }
    };

    load();
  }, [user, loadedFor]);

  const loaded = Boolean(user) && loadedFor === user?.uid;

  const onRegister = pathname === REGISTER_PATH;

  // Without an application, only the register page is useful. With one,
  // the register page has nothing left to do, so owners move on to My Shop,
  // which is also where a newly registered owner uploads documents.
  const redirectTo = authLoading
    ? null
    : !user
      ? onRegister
        ? null
        : REGISTER_PATH
      : !loaded
        ? null
        : !shop && !onRegister
          ? REGISTER_PATH
          : shop && onRegister
            ? "/partner/shop"
            : null;

  useEffect(() => {
    if (redirectTo) {
      router.replace(redirectTo);
    }
  }, [redirectTo, router]);

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  const ready = !authLoading && !redirectTo && (!user || loaded);

  if (!ready) {
    return <p className="text-gray-600">Loading...</p>;
  }

  return (
    <PartnerContext.Provider
      value={{
        user,
        shop,
        services,
        documents,
        setShop,
        setServices,
        setDocuments,
        pendingBookings,
        setPendingBookings,
      }}
    >
      {children}
    </PartnerContext.Provider>
  );
}
