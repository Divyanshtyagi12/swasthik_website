// Shared by the model and the browser, so nothing here may import mongoose.

export const RECORD_KINDS = ["report", "prescription"] as const;

export type RecordKind = (typeof RECORD_KINDS)[number];

export const RECORD_SOURCES = ["centre", "customer"] as const;

export type RecordSource = (typeof RECORD_SOURCES)[number];

/*
 * Set by the centre when it uploads a report. It is the lab's own
 * summary, not something Swasthik works out from the results.
 */

export const RISK_LEVELS = ["normal", "borderline", "attention"] as const;

export type RiskLevel = (typeof RISK_LEVELS)[number];

export const RISK_LEVEL_LABELS: Record<RiskLevel, string> = {
  normal: "Normal",
  borderline: "Borderline",
  attention: "Needs attention",
};

export const RECORD_MAX_BYTES = 5 * 1024 * 1024;

export interface HealthRecordItem {
  _id: string;
  kind: RecordKind;
  source: RecordSource;
  title: string;
  recordDate: string;
  providerName?: string;
  notes?: string;
  riskLevel?: RiskLevel;
  appointmentId?: string;
  fileName: string;
  mimeType: string;
  size: number;
  createdAt: string;
}
