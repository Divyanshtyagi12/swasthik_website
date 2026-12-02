// Shared by the models and the browser, so nothing here may import mongoose.

export const SHOP_STATUSES = [
  "draft",
  "pending",
  "under_review",
  "approved",
  "rejected",
  "suspended",
] as const;

export type ShopStatus = (typeof SHOP_STATUSES)[number];

export const SHOP_STATUS_LABELS: Record<ShopStatus, string> = {
  draft: "Draft",
  pending: "Pending",
  under_review: "Under review",
  approved: "Approved",
  rejected: "Changes required",
  suspended: "Suspended",
};

export const SHOP_STATUS_STYLES: Record<ShopStatus, string> = {
  draft: "bg-gray-100 text-gray-700",
  pending: "bg-yellow-100 text-yellow-800",
  under_review: "bg-blue-100 text-blue-700",
  approved: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
  suspended: "bg-orange-100 text-orange-800",
};

export const BUSINESS_TYPES = [
  "diagnostic_centre",
  "pathology_lab",
  "hospital",
  "imaging_centre",
] as const;

export type BusinessType = (typeof BUSINESS_TYPES)[number];

export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  diagnostic_centre: "Diagnostic centre",
  pathology_lab: "Pathology lab",
  hospital: "Hospital",
  imaging_centre: "Imaging centre",
};

export const SHOP_DOCUMENT_TYPES = [
  "business_registration",
  "lab_licence",
  "accreditation",
  "other",
] as const;

export type ShopDocumentType = (typeof SHOP_DOCUMENT_TYPES)[number];

export const SHOP_DOCUMENT_TYPE_LABELS: Record<ShopDocumentType, string> = {
  business_registration: "Business registration",
  lab_licence: "Lab registration / licence",
  accreditation: "Quality accreditation",
  other: "Other",
};

/*
 * Shapes returned by the partner and admin APIs.
 */

export interface ShopAddress {
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  latitude?: number;
  longitude?: number;
}

export interface ShopDetails {
  businessType?: BusinessType;
  name: string;
  ownerName?: string;
  phoneNumber: string;
  email?: string;
  description?: string;
  address: ShopAddress;
  registrationNumber?: string;
  licenceNumber?: string;
  accreditation?: string;
  homeCollection: boolean;
}

export interface ShopOwnerSummary {
  _id: string;
  name?: string;
  email?: string;
  phoneNumber?: string;
  role?: string;
  createdAt?: string;
}

export interface ShopRecord extends ShopDetails {
  _id: string;
  slug: string;
  status: ShopStatus;
  reviewNote?: string;
  submittedAt?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface CatalogueService {
  _id: string;
  name: string;
  category: string;
  description?: string;
}

export interface ShopServiceRecord {
  _id: string;
  serviceId: CatalogueService;
  price: number;
  durationMinutes: number;
  discountPercentage?: number;
  isAvailable: boolean;
}

export interface ShopDocumentRecord {
  _id: string;
  type: ShopDocumentType;
  fileName: string;
  mimeType: string;
  size: number;
  createdAt: string;
}
