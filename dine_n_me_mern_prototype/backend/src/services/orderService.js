import crypto from "node:crypto";
import mongoose from "mongoose";
import Coupon from "../models/Coupon.js";
import Order from "../models/Order.js";
import HttpError from "../utils/httpError.js";
import { validateCartItems, validateOrderInput } from "../validators/orderValidator.js";
import { isDatabaseReady } from "../config/database.js";

function requireDatabase() {
  if (!isDatabaseReady()) throw new HttpError(503, "Order placement is unavailable until MongoDB is connected.");
}

export async function previewOrder(body) {
  if (isDatabaseReady()) await expireStalePayHereCheckouts();
  return validateCartItems(body);
}

export async function expireStalePayHereCheckouts() {
  if (!isDatabaseReady()) return;
  const now = new Date();
  const expired = await Order.find({
    paymentMethod: "payhere",
    paymentStatus: "pending",
    $or: [
      { paymentExpiresAt: { $lte: now } },
      { paymentExpiresAt: { $exists: false }, createdAt: { $lte: new Date(now.getTime() - 30 * 60 * 1000) } }
    ]
  }).limit(100).select("_id coupon couponState");
  if (!expired.length) return;

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      for (const candidate of expired) {
        const order = await Order.findOne({
          _id: candidate._id,
          paymentMethod: "payhere",
          paymentStatus: "pending"
        }).session(session);
        if (!order) continue;
        if (order.couponState === "reserved" && order.coupon?.code) {
          const coupon = await Coupon.findOne({ code: order.coupon.code }).session(session);
          if (!coupon) throw new HttpError(500, "An expired order coupon could not be released.");
          coupon.reservedCount = Math.max(0, (coupon.reservedCount || 0) - 1);
          await coupon.save({ session });
          order.couponState = "released";
        }
        order.paymentStatus = "cancelled";
        if (order.status === "received") order.status = "cancelled";
        await order.save({ session });
      }
    });
  } finally {
    await session.endSession();
  }
}

export async function createOrder(body, { allowPayHere = false } = {}) {
  requireDatabase();
  await expireStalePayHereCheckouts();
  const trackingToken = body?.trackingToken;
  if (typeof trackingToken !== "string" || !/^[a-f0-9]{64}$/i.test(trackingToken)) {
    throw new HttpError(400, "The order request key is invalid. Refresh checkout and try again.");
  }
  const orderData = await validateOrderInput(body);
  if (orderData.paymentMethod === "payhere" && !allowPayHere) {
    throw new HttpError(400, "Use the secure online checkout endpoint for PayHere payments.");
  }
  const idempotencyKeyHash = crypto.createHash("sha256").update(trackingToken).digest("hex");
  const requestFingerprint = crypto.createHash("sha256").update(JSON.stringify({
    items: orderData.items,
    customer: orderData.customer,
    fulfillment: orderData.fulfillment,
    paymentMethod: orderData.paymentMethod,
    coupon: orderData.coupon?.code || ""
  })).digest("hex");

  async function getMatchingOrder() {
    const existing = await Order.findOne({ idempotencyKeyHash }).select("+requestFingerprint").lean();
    if (!existing) return undefined;
    if (existing.requestFingerprint !== requestFingerprint) {
      throw new HttpError(409, "This checkout request was already used with different order details.");
    }
    existing.id = String(existing._id);
    return { order: existing, trackingToken };
  }

  const previous = await getMatchingOrder();
  if (previous) return previous;

  const initialPaymentStatus = orderData.paymentMethod === "payhere" ? "pending" : "unpaid";
  const document = {
    ...orderData,
    coupon: orderData.coupon ? { code: orderData.coupon.code, discount: orderData.coupon.discount } : undefined,
    paymentStatus: initialPaymentStatus,
    paymentExpiresAt: initialPaymentStatus === "pending" ? new Date(Date.now() + 30 * 60 * 1000) : undefined,
    trackingTokenHash: crypto.createHash("sha256").update(trackingToken).digest("hex"),
    idempotencyKeyHash,
    requestFingerprint
  };

  let order;
  try {
    if (orderData.coupon) {
      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          const coupon = await Coupon.findOneAndUpdate({
            _id: orderData.coupon.id,
            active: true,
            expiresAt: { $gt: new Date() },
            minimumOrder: { $lte: orderData.subtotal },
            $or: [
              { usageLimit: 0 },
              {
                $expr: {
                  $lt: [
                    { $add: [{ $ifNull: ["$usedCount", 0] }, { $ifNull: ["$reservedCount", 0] }] },
                    "$usageLimit"
                  ]
                }
              }
            ]
          }, { $inc: { reservedCount: 1 } }, { new: true, session });
          if (!coupon) throw new HttpError(409, "That coupon was just used or has expired. Review your order and try again.");
          document.couponState = "reserved";
          const [created] = await Order.create([document], { session });
          order = created;
        });
      } finally {
        await session.endSession();
      }
    } else {
      order = await Order.create(document);
    }
  } catch (error) {
    if (error.code === 11000) {
      const duplicate = await getMatchingOrder();
      if (duplicate) return duplicate;
    }
    throw error;
  }
  return { order, trackingToken };
}

export async function getOrder(id, trackingToken) {
  requireDatabase();
  await expireStalePayHereCheckouts();
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, "Order ID is invalid.");
  if (typeof trackingToken !== "string" || !/^[a-f0-9]{64}$/i.test(trackingToken)) {
    throw new HttpError(401, "A valid order tracking token is required.");
  }
  const order = await Order.findById(id).select("+trackingTokenHash").lean();
  if (!order) throw new HttpError(404, "Order not found.");
  const supplied = crypto.createHash("sha256").update(trackingToken).digest();
  const expected = Buffer.from(order.trackingTokenHash || "", "hex");
  if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) {
    throw new HttpError(403, "Order tracking access denied.");
  }
  delete order.trackingTokenHash;
  return order;
}
