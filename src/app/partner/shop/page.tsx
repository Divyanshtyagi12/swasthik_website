"use client";

import { useOwnerShop } from "@/components/partner/PartnerProvider";
import Section, { PageHeading } from "@/components/partner/Section";
import ShopDetailsForm, {
  ShopDetailsPayload,
} from "@/components/partner/ShopDetailsForm";
import ShopDocuments from "@/components/partner/ShopDocuments";
import LocationPicker from "@/components/shops/LocationPicker";
import { authFetch } from "@/lib/auth/authFetch";
import { Coordinates, hasCoordinates } from "@/lib/geo/distance";
import { OWNER_EDITABLE } from "@/lib/shops/ownerEditable";
import { ShopRecord } from "@/types/shop";

export default function PartnerShopPage() {
  const { user, shop, setShop, documents, setDocuments } = useOwnerShop();

  const editable = OWNER_EDITABLE.includes(shop.status);

  const save = async (payload: ShopDetailsPayload) => {
    const result = await authFetch<{ shop: ShopRecord }>(
      user,
      "/api/partner/shop",
      { method: "PATCH", body: JSON.stringify(payload) }
    );

    setShop(result.shop);
  };

  // A live shop without a pin may add one; see the location route.
  const locationEditable = editable || !hasCoordinates(shop.address);

  const saveLocation = async (coordinates: Coordinates) => {
    const result = await authFetch<{ shop: ShopRecord }>(
      user,
      "/api/partner/shop/location",
      { method: "PUT", body: JSON.stringify(coordinates) }
    );

    setShop(result.shop);
  };

  return (
    <>
      <PageHeading
        title="My Shop"
        description={
          editable
            ? "Keep your centre's details and verification documents up to date before you submit."
            : "Your details and documents are locked while your application is reviewed or live. Contact Swasthik support to change them."
        }
      />

      <Section title="Centre details">
        <ShopDetailsForm
          // Remounts when the status changes, so the read-only state
          // and saved values are picked up.
          key={shop.status}
          shop={shop}
          readOnly={!editable}
          saveLabel="Save details"
          onSave={save}
        />
      </Section>

      <Section title="Map location">
        {!locationEditable && (
          <p className="mb-4 text-sm text-gray-600">
            Your map location is locked. Contact Swasthik support to change it.
          </p>
        )}

        <LocationPicker
          key={`${shop.address.latitude}-${shop.address.longitude}`}
          value={shop.address}
          editable={locationEditable}
          onSave={saveLocation}
        />
      </Section>

      <Section title="Verification documents">
        <ShopDocuments
          user={user}
          documents={documents}
          editable={editable}
          onChange={setDocuments}
        />
      </Section>
    </>
  );
}
