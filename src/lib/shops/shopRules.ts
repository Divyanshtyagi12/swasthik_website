import { z } from "zod";

import { OWNER_EDITABLE } from "@/lib/shops/ownerEditable";
import { BUSINESS_TYPES, ShopStatus } from "@/types/shop";

/*
 * Customers only ever see shops that match this.
 */

export const PUBLIC_SHOP_FILTER = {
  isActive: true,
  status: "approved" as ShopStatus,
};

/*
 * What customers may see of a shop. Registration numbers, review
 * notes and owner details stay private.
 */

export const PUBLIC_SHOP_FIELDS =
  "name slug description phoneNumber email address homeCollection businessType";

/*
 * Owners can change their details only before submitting,
 * or after a rejection so they can fix and resubmit.
 */

export const OWNER_EDITABLE_STATUSES: ShopStatus[] = OWNER_EDITABLE;

export const SUBMITTABLE_STATUSES: ShopStatus[] = ["draft", "rejected"];

export const DOCUMENT_MAX_BYTES = 2 * 1024 * 1024;

export const DOCUMENT_MAX_COUNT = 10;

/*
 * Admin review actions and the statuses each one is allowed from.
 */

export const REVIEW_ACTIONS = {
  start_review: { from: ["pending"], to: "under_review" },
  approve: { from: ["pending", "under_review"], to: "approved" },
  reject: { from: ["pending", "under_review"], to: "rejected" },
  suspend: { from: ["approved"], to: "suspended" },
  reinstate: { from: ["suspended"], to: "approved" },
} as const satisfies Record<
  string,
  { from: readonly ShopStatus[]; to: ShopStatus }
>;

export type ReviewAction = keyof typeof REVIEW_ACTIONS;

export function isReviewAction(value: unknown): value is ReviewAction {
  return typeof value === "string" && Object.hasOwn(REVIEW_ACTIONS, value);
}

export function canApplyReviewAction(action: ReviewAction, status: ShopStatus) {
  return (REVIEW_ACTIONS[action].from as readonly ShopStatus[]).includes(
    status
  );
}

/*
 * Form validation
 */

// Empty form fields arrive as "", which should mean "not given".
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => value || undefined);

const requiredText = (label: string, max: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} is too long`);

/*
 * The map location is set separately (shopLocationSchema), so saving
 * the details form never clears it.
 */

export const shopDetailsSchema = z.object({
  businessType: z.enum(BUSINESS_TYPES, { error: "Choose a business type" }),

  name: requiredText("Centre name", 120),

  ownerName: requiredText("Owner name", 100),

  phoneNumber: z
    .string({ error: "Contact number is required" })
    .trim()
    .transform((value) => value.replace(/[\s-]/g, ""))
    .pipe(
      z
        .string()
        .regex(/^(\+91)?[6-9]\d{9}$/, "Enter a valid 10-digit mobile number")
    )
    .transform((value) => (value.startsWith("+91") ? value : `+91${value}`)),

  email: z
    .union([z.literal(""), z.email("Enter a valid email address")])
    .optional()
    .transform((value) => value || undefined),

  description: optionalText(1000),

  address: z.object({
    addressLine: requiredText("Address", 200),
    city: requiredText("City", 80),
    state: requiredText("State", 80),
    pincode: z
      .string({ error: "PIN code is required" })
      .trim()
      .regex(/^\d{6}$/, "PIN code must be 6 digits"),
  }),

  registrationNumber: requiredText("Business registration number", 100),

  licenceNumber: optionalText(100),

  accreditation: optionalText(200),

  homeCollection: z.boolean().optional().default(false),
});

export type ShopDetailsInput = z.infer<typeof shopDetailsSchema>;

export const shopLocationSchema = z.object({
  latitude: z.coerce
    .number({ error: "Latitude must be a number" })
    .min(-90, "Latitude must be between -90 and 90")
    .max(90, "Latitude must be between -90 and 90"),
  longitude: z.coerce
    .number({ error: "Longitude must be a number" })
    .min(-180, "Longitude must be between -180 and 180")
    .max(180, "Longitude must be between -180 and 180"),
});

export const shopServiceSchema = z.object({
  serviceId: z.string().min(1, "Choose a test"),
  price: z.coerce.number().min(0).max(100000),
  durationMinutes: z.coerce.number().int().min(5).max(480),
  discountPercentage: z.coerce.number().min(0).max(100).optional().default(0),
});

export const shopServiceUpdateSchema = z
  .object({
    price: z.coerce.number().min(0).max(100000),
    durationMinutes: z.coerce.number().int().min(5).max(480),
    discountPercentage: z.coerce.number().min(0).max(100),
    isAvailable: z.boolean(),
  })
  .partial();

export function firstIssue(error: z.ZodError) {
  return error.issues[0]?.message || "Invalid input";
}

export function makeShopSlug(name: string) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  const suffix = Math.random().toString(36).slice(2, 8);

  return `${base || "shop"}-${suffix}`;
}
