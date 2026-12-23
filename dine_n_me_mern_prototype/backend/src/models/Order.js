import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema({
  id: { type: String, required: true }, name: { type: String, required: true },
  unitPrice: { type: Number, required: true, min: 0 }, quantity: { type: Number, required: true, min: 1 }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  items: { type: [orderItemSchema], required: true },
  customer: {
    name: { type: String, required: true, trim: true }, phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true }, address: { type: String, trim: true },
    city: { type: String, trim: true, maxlength: 80 }, notes: { type: String, trim: true }
  },
  fulfillment: { type: String, enum: ["delivery", "pickup"], required: true },
  paymentMethod: { type: String, enum: ["cash_on_delivery", "cash_at_pickup", "payhere"] },
  paymentStatus: {
    type: String,
    enum: ["unpaid", "pending", "paid", "failed", "cancelled", "refunded", "charged_back"],
    default: "unpaid"
  },
  paymentId: { type: String, default: "" },
  paymentReviewRequired: { type: Boolean, default: false },
  cashCollectedAt: { type: Date },
  trackingTokenHash: { type: String, select: false },
  coupon: {
    code: { type: String, trim: true, uppercase: true },
    discount: { type: Number, min: 0, default: 0 }
  },
  couponState: { type: String, enum: ["reserved", "redeemed", "released"], default: undefined },
  idempotencyKeyHash: { type: String, select: false },
  requestFingerprint: { type: String, select: false },
  paymentExpiresAt: { type: Date },
  subtotal: { type: Number, required: true, min: 0 },
  serviceCharge: { type: Number, required: true, min: 0 },
  deliveryFee: { type: Number, required: true, min: 0 },
  discount: { type: Number, required: true, min: 0, default: 0 },
  total: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ["received", "confirmed", "preparing", "ready", "out_for_delivery", "completed", "cancelled"], default: "received" }
}, { timestamps: true });

orderSchema.index({ createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ idempotencyKeyHash: 1 }, { unique: true, sparse: true });

export default mongoose.model("Order", orderSchema);