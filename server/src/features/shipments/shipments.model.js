import mongoose from 'mongoose';
import { SHIPMENT_STATUSES } from './shipments.constants.js';

const shipmentSchema = new mongoose.Schema(
  {
    trackingNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    origin: {
      type: String,
      required: true,
      trim: true,
    },
    destination: {
      type: String,
      required: true,
      trim: true,
    },
    carrier: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: SHIPMENT_STATUSES,
      default: 'CREATED',
      required: true,
    },
    lastEventAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    isAtRisk: {
      type: Boolean,
      required: true,
      default: false,
    },
    product: {
      type: String,
      trim: true,
      default: null,
    },
    quantity: {
      type: Number,
      min: 1,
      default: null,
    },
    eta: {
      type: Date,
      default: null,
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

shipmentSchema.index({ status: 1, lastEventAt: -1 });
shipmentSchema.index({ isAtRisk: 1 });
shipmentSchema.index({ deletedAt: 1, lastEventAt: -1 });

const shipmentEventSchema = new mongoose.Schema(
  {
    shipmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shipment',
      required: true,
    },
    trackingNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    status: {
      type: String,
      enum: SHIPMENT_STATUSES,
      required: true,
    },
    location: {
      type: String,
      required: true,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    lat: {
      type: Number,
      min: -90,
      max: 90,
      default: null,
    },
    lng: {
      type: Number,
      min: -180,
      max: 180,
      default: null,
    },
    occurredAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

shipmentEventSchema.index({ shipmentId: 1, occurredAt: -1 });

export const Shipment = mongoose.models.Shipment || mongoose.model('Shipment', shipmentSchema);
export const ShipmentEvent =
  mongoose.models.ShipmentEvent || mongoose.model('ShipmentEvent', shipmentEventSchema);
