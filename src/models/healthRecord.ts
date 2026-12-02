import mongoose, { Document, Schema } from "mongoose";

import { registerModel } from "@/models/registerModel";

import {
  RECORD_KINDS,
  RECORD_SOURCES,
  RecordKind,
  RecordSource,
  RISK_LEVELS,
  RiskLevel,
} from "@/types/records";

/*
 * A customer's report or prescription. Centres add reports to completed
 * bookings; customers can add their own from elsewhere.
 */

export interface IHealthRecord extends Document {
  // The customer the record belongs to.
  userId: mongoose.Types.ObjectId;

  kind: RecordKind;
  source: RecordSource;

  title: string;
  recordDate: Date;
  providerName?: string;
  notes?: string;

  riskLevel?: RiskLevel;

  // Only for reports uploaded by a centre.
  appointmentId?: mongoose.Types.ObjectId;
  shopId?: mongoose.Types.ObjectId;

  uploadedBy: mongoose.Types.ObjectId;

  fileName: string;
  mimeType: string;
  size: number;
  data: Buffer;

  createdAt: Date;
  updatedAt: Date;
}

const HealthRecordSchema = new Schema<IHealthRecord>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    kind: {
      type: String,
      enum: RECORD_KINDS,
      required: true,
    },

    source: {
      type: String,
      enum: RECORD_SOURCES,
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    recordDate: {
      type: Date,
      required: true,
    },

    providerName: {
      type: String,
      trim: true,
    },

    notes: {
      type: String,
      trim: true,
    },

    riskLevel: {
      type: String,
      enum: RISK_LEVELS,
    },

    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
    },

    shopId: {
      type: Schema.Types.ObjectId,
      ref: "Shop",
    },

    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    fileName: {
      type: String,
      required: true,
      trim: true,
    },

    mimeType: {
      type: String,
      required: true,
    },

    size: {
      type: Number,
      required: true,
    },

    // Not loaded unless asked for with .select("+data").
    data: {
      type: Buffer,
      required: true,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

HealthRecordSchema.index({ userId: 1, kind: 1, recordDate: -1 });

// One report per booking; uploading again replaces it.
HealthRecordSchema.index(
  { appointmentId: 1 },
  { unique: true, partialFilterExpression: { appointmentId: { $exists: true } } }
);

const HealthRecord = registerModel<IHealthRecord>(
  "HealthRecord",
  HealthRecordSchema
);

export default HealthRecord;
