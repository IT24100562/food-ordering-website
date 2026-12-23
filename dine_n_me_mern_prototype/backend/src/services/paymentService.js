import mongoose from "mongoose";
import Coupon from "../models/Coupon.js";
import Order from "../models/Order.js";
import PaymentEvent from "../models/PaymentEvent.js";
import HttpError from "../utils/httpError.js";
import { createOrder } from "./orderService.js";
import {
  assertPayHereConfigured,
  createPayHereHash,
  isPayHereConfigured,
  verifyPayHereNotification
} from "../utils/payhere.js";
import { resolvePayHereStatus } from "../utils/payhereStatus.js";

function firstAndLastName(name) {
  const [first, ...rest] = name.trim().split(/\s+/);
  return { first_name: first.slice(0, 60), last_name: (rest.join(" ") || "Customer").slice(0, 60) };
}

export function getPaymentOptions() {
  return { payHere: isPayHereConfigured(), cash: true };
}

export async function createPayHereCheckout(payload) {
  const config = assertPayHereConfigured();
  if (payload?.paymentMethod !== "payhere") throw new HttpError(400, "Choose PayHere to start online checkout.");
  const { order, trackingToken } = await createOrder(payload, { allowPayHere: true });
  const name = firstAndLastName(order.customer.name);
  const address = order.fulfillment === "delivery"
    ? order.customer.address
    : "Dine n me pickup";
  const city = order.fulfillment === "delivery" ? order.customer.city : "Vavuniya";
  const amount = Number(order.total).toFixed(2);
  const orderId = String(order._id);
  const fields = {
    merchant_id: config.merchantId,
    return_url: config.returnUrl,
    cancel_url: config.cancelUrl,
    notify_url: config.notifyUrl,
    ...name,
    email: order.customer.email,
    phone: order.customer.phone,
    address,
    city,
    country: "Sri Lanka",
    order_id: orderId,
    items: order.items.map((item) => `${item.quantity}x ${item.name}`).join(", ").slice(0, 250),
    currency: "LKR",
    amount,
    hash: createPayHereHash({
      merchantId: config.merchantId,
      orderId,
      amount,
      currency: "LKR",
      merchantSecret: config.merchantSecret
    })
  };
  return { actionUrl: config.actionUrl, orderId, trackingToken, fields };
}

async function updateCouponState(order, targetState, session) {
  if (!order.coupon?.code || order.couponState === "redeemed") return;
  const coupon = await Coupon.findOne({ code: order.coupon.code }).session(session);
  if (!coupon) {
    order.paymentReviewRequired = true;
    order.couponState = targetState;
    return;
  }
  if (order.couponState === "reserved") coupon.reservedCount = Math.max(0, (coupon.reservedCount || 0) - 1);
  if (targetState === "redeemed") coupon.usedCount += 1;
  await coupon.save({ session });
  order.couponState = targetState;
}

export async function handlePayHereNotification(body) {
  const config = assertPayHereConfigured();
  if (!verifyPayHereNotification(body, config.merchantSecret) || body.merchant_id !== config.merchantId) {
    throw new HttpError(400, "The payment notification signature is invalid.");
  }
  if (!mongoose.isValidObjectId(body.order_id)) throw new HttpError(400, "The payment order reference is invalid.");
  const paymentId = String(body.payment_id || "").trim();
  const statusCode = Number(body.status_code);
  const amount = Number(body.payhere_amount);
  if (!paymentId || paymentId.length > 100 || ![-3, -2, -1, 0, 2].includes(statusCode) || !Number.isFinite(amount)) {
    throw new HttpError(400, "The payment notification is incomplete.");
  }

  const session = await mongoose.startSession();
  let duplicate = false;
  try {
    await session.withTransaction(async () => {
      const order = await Order.findById(body.order_id).session(session);
      if (!order || order.paymentMethod !== "payhere") {
        throw new HttpError(404, "The payment order was not found.");
      }
      if (body.payhere_currency !== "LKR" || amount.toFixed(2) !== Number(order.total).toFixed(2)) {
        throw new HttpError(400, "The payment amount does not match the order.");
      }

      if (order.paymentId && order.paymentId !== paymentId) {
        throw new HttpError(409, "A different PayHere transaction is already recorded for this order.");
      }
      const event = await PaymentEvent.findOne({ paymentId }).session(session);
      if (event && String(event.orderId) !== String(order._id)) {
        throw new HttpError(409, "This PayHere transaction is already associated with another order.");
      }
      if (event?.statusCode === statusCode) {
        duplicate = true;
        return;
      }
      await PaymentEvent.create([{
        paymentId,
        orderId: order._id,
        statusCode,
        amount,
        currency: body.payhere_currency,
        method: String(body.method || "").slice(0, 40)
      }], { session });

      const next = resolvePayHereStatus(order, statusCode, paymentId);
      if (next.couponAction) await updateCouponState(order, next.couponAction, session);
      order.paymentStatus = next.paymentStatus;
      order.paymentId = next.paymentId;
      order.status = next.status;
      order.paymentReviewRequired = next.paymentReviewRequired;
      await order.save({ session });
    });
  } catch (error) {
    if (error.code === 11000) {
      const event = await PaymentEvent.findOne({ paymentId, statusCode }).lean();
      if (event && String(event.orderId) === String(body.order_id) && event.statusCode === statusCode) {
        return { ok: true, duplicate: true };
      }
    }
    throw error;
  } finally {
    await session.endSession();
  }
  return { ok: true, duplicate };
}
