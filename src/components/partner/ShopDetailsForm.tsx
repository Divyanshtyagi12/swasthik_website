"use client";

import { FormEvent, useState } from "react";

import {
  BUSINESS_TYPE_LABELS,
  BUSINESS_TYPES,
  ShopDetails,
} from "@/types/shop";

interface FormValues {
  businessType: string;
  name: string;
  ownerName: string;
  phoneNumber: string;
  email: string;
  description: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  registrationNumber: string;
  licenceNumber: string;
  accreditation: string;
  homeCollection: boolean;
}

type TextField = Exclude<keyof FormValues, "homeCollection">;

function toFormValues(shop?: ShopDetails): FormValues {
  return {
    businessType: shop?.businessType || "",
    name: shop?.name || "",
    ownerName: shop?.ownerName || "",
    phoneNumber: shop?.phoneNumber || "",
    email: shop?.email || "",
    description: shop?.description || "",
    addressLine: shop?.address.addressLine || "",
    city: shop?.address.city || "",
    state: shop?.address.state || "",
    pincode: shop?.address.pincode || "",
    registrationNumber: shop?.registrationNumber || "",
    licenceNumber: shop?.licenceNumber || "",
    accreditation: shop?.accreditation || "",
    homeCollection: shop?.homeCollection || false,
  };
}

// The server validates and trims everything; this only reshapes the form.
function toPayload(values: FormValues) {
  return {
    businessType: values.businessType,
    name: values.name,
    ownerName: values.ownerName,
    phoneNumber: values.phoneNumber,
    email: values.email,
    description: values.description,
    address: {
      addressLine: values.addressLine,
      city: values.city,
      state: values.state,
      pincode: values.pincode,
    },
    registrationNumber: values.registrationNumber,
    licenceNumber: values.licenceNumber,
    accreditation: values.accreditation,
    homeCollection: values.homeCollection,
  };
}

export type ShopDetailsPayload = ReturnType<typeof toPayload>;

const inputClass =
  "mt-1 w-full rounded border px-3 py-2 disabled:bg-gray-50 disabled:text-gray-600";

export default function ShopDetailsForm({
  shop,
  readOnly = false,
  saveLabel,
  onSave,
}: {
  shop?: ShopDetails;
  readOnly?: boolean;
  saveLabel: string;
  onSave: (payload: ShopDetailsPayload) => Promise<void>;
}) {
  const [values, setValues] = useState(() => toFormValues(shop));

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const field = (name: TextField) => ({
    name,
    value: values[name],
    onChange: (
      event: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >
    ) => {
      setSaved(false);
      setValues((current) => ({ ...current, [name]: event.target.value }));
    },
  });

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSaved(false);

    try {
      await onSave(toPayload(values));
      setSaved(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <fieldset disabled={readOnly || saving} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            Business type
            <select {...field("businessType")} required className={inputClass}>
              <option value="">Choose one</option>
              {BUSINESS_TYPES.map((type) => (
                <option key={type} value={type}>
                  {BUSINESS_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium">
            Centre name
            <input {...field("name")} required className={inputClass} />
          </label>

          <label className="block text-sm font-medium">
            Owner name
            <input {...field("ownerName")} required className={inputClass} />
          </label>

          <label className="block text-sm font-medium">
            Contact number
            <input
              {...field("phoneNumber")}
              type="tel"
              required
              placeholder="10-digit mobile number"
              className={inputClass}
            />
          </label>

          <label className="block text-sm font-medium sm:col-span-2">
            Email{" "}
            <span className="font-normal text-gray-500">
              (we&apos;ll send review updates here)
            </span>
            <input {...field("email")} type="email" className={inputClass} />
          </label>

          <label className="block text-sm font-medium sm:col-span-2">
            About your centre{" "}
            <span className="font-normal text-gray-500">(optional)</span>
            <textarea {...field("description")} rows={3} className={inputClass} />
          </label>
        </div>

        <div>
          <h3 className="font-semibold">Address</h3>

          <div className="mt-2 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium sm:col-span-2">
              Full address
              <input {...field("addressLine")} required className={inputClass} />
            </label>

            <label className="block text-sm font-medium">
              City
              <input {...field("city")} required className={inputClass} />
            </label>

            <label className="block text-sm font-medium">
              State
              <input {...field("state")} required className={inputClass} />
            </label>

            <label className="block text-sm font-medium">
              PIN code
              <input
                {...field("pincode")}
                required
                inputMode="numeric"
                maxLength={6}
                className={inputClass}
              />
            </label>
          </div>
        </div>

        <div>
          <h3 className="font-semibold">Registration</h3>

          <div className="mt-2 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Business registration number
              <input
                {...field("registrationNumber")}
                required
                className={inputClass}
              />
            </label>

            <label className="block text-sm font-medium">
              Lab registration / licence number{" "}
              <span className="font-normal text-gray-500">(if applicable)</span>
              <input {...field("licenceNumber")} className={inputClass} />
            </label>

            <label className="block text-sm font-medium sm:col-span-2">
              Quality accreditation{" "}
              <span className="font-normal text-gray-500">
                (optional, for example NABL)
              </span>
              <input {...field("accreditation")} className={inputClass} />
            </label>
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={values.homeCollection}
            onChange={(event) => {
              setSaved(false);
              setValues((current) => ({
                ...current,
                homeCollection: event.target.checked,
              }));
            }}
          />
          We offer home sample collection
        </label>
      </fieldset>

      {!readOnly && (
        <div className="mt-6 flex items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-blue-600 px-4 py-2 font-medium text-white disabled:bg-gray-400"
          >
            {saving ? "Saving..." : saveLabel}
          </button>

          {saved && <span className="text-sm text-green-700">Saved</span>}

          {error && <span className="text-sm text-red-600">{error}</span>}
        </div>
      )}
    </form>
  );
}
