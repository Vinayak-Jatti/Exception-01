import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    leadTimeDays: {
      type: Number,
      required: true,
      min: 1,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true, versionKey: false }
);

productSchema.index({ deletedAt: 1, name: 1 });

const inventoryItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      unique: true,
    },
    onHand: {
      type: Number,
      required: true,
      min: 0,
    },
    safetyStock: {
      type: Number,
      required: true,
      min: 0,
    },
    dailyDemand: {
      type: Number,
      required: true,
      min: 0,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true, versionKey: false }
);

inventoryItemSchema.index({ deletedAt: 1 });

export const Product = mongoose.models.Product || mongoose.model('Product', productSchema);
export const InventoryItem =
  mongoose.models.InventoryItem || mongoose.model('InventoryItem', inventoryItemSchema);
