import mongoose from "mongoose";

const paymentEventSchema = new mongoose.Schema({
  paymentId: { type: String, required: true, trim: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
  statusCode: { type: Number, required: true },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, required: true, trim: true },
  method: { type: String, default: "" }
}, { timestamps: true });

paymentEventSchema.index({ paymentId: 1, statusCode: 1 }, { unique: true });

export default mongoose.model("PaymentEvent", paymentEventSchema);
