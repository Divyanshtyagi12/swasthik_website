"use client";

import { useOwnerShop } from "@/components/partner/PartnerProvider";
import Section, { PageHeading } from "@/components/partner/Section";
import ShopServicesManager from "@/components/partner/ShopServicesManager";

export default function PartnerTestsPage() {
  const { user, shop, services, setServices } = useOwnerShop();

  const live = services.filter((service) => service.isAvailable).length;

  return (
    <>
      <PageHeading
        title="My Tests"
        description="Choose the tests your centre offers and set their prices, duration and any discount."
      />

      <Section title={`Tests (${live} available)`}>
        <ShopServicesManager
          user={user}
          status={shop.status}
          services={services}
          onChange={setServices}
        />
      </Section>
    </>
  );
}
