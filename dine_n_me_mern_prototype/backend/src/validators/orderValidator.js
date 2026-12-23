import { menu as fallbackMenu } from "../data/mockData.js";
import Coupon from "../models/Coupon.js";
import Food from "../models/Food.js";
import { isDatabaseReady } from "../config/database.js";
import HttpError from "../utils/httpError.js";
import { calculateOrderTotals } from "../utils/orderPricing.js";

const phonePattern = /^[+]?[\d\s()-]{7,20}$/;
const paymentMethods = new Set(["cash_on_delivery", "cash_at_pickup", "payhere"]);

function validPhone(value) {
  return typeof value === "string" &&
    phonePattern.test(value.trim()) &&
    (value.match(/\d/g) || []).length >= 7 &&
    (value.match(/\d/g) || []).length <= 15;
}

async function getAvailableMenu() {
  if (isDatabaseReady()) {
    const stored = await Food.find({ available: true }).select("name price").lean();
    return stored.map((food) => ({ id: String(food._id), name: food.name, price: food.price }));
  }
  if (process.env.NODE_ENV === "production") {
    throw new HttpError(503, "Order estimates are temporarily unavailable.");
  }
  return fallbackMenu;
}

export function normalizeItems(items, catalogue) {
  const errors = [];
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    throw new HttpError(400, "Add between 1 and 50 menu items.");
  }

  const requested = new Map();
  for (const entry of items) {
    if (!entry || typeof entry.id !== "string" || !entry.id.trim()) {
      errors.push("One or more selected menu items are unavailable.");
      continue;
    }
    if (!Number.isInteger(entry.quantity) || entry.quantity < 1 || entry.quantity > 20) {
      errors.push("Each item quantity must be between 1 and 20.");
      continue;
    }
    requested.set(entry.id, (requested.get(entry.id) || 0) + entry.quantity);
  }

  const normalized = [];
  for (const [id, quantity] of requested) {
    const dish = catalogue.find((item) => item.id === id);
    if (!dish) {
      errors.push("One or more selected menu items are unavailable.");
      continue;
    }
    if (quantity > 20) {
      errors.push("The total quantity of each item cannot exceed 20.");
      continue;
    }
    normalized.push({ id: dish.id, name: dish.name, unitPrice: dish.price, quantity });
  }
  if (errors.length) throw new HttpError(400, errors[0]);
  return normalized;
}

async function resolveCoupon(code, subtotal) {
  const normalizedCode = typeof code === "string" ? code.trim().toUpperCase() : "";
  if (!normalizedCode) return null;
  if (normalizedCode.length > 40 || !isDatabaseReady()) {
    throw new HttpError(400, "That coupon code is not available.");
  }
  const coupon = await Coupon.findOne({
    code: normalizedCode,
    active: true,
    expiresAt: { $gt: new Date() },
    $or: [
      { usageLimit: 0 },
      {       $expr: {
        $lt: [
          { $add: [{ $ifNull: ["$usedCount", 0] }, { $ifNull: ["$reservedCount", 0] }] },
          "$usageLimit"
        ]
      } }
    ]
  }).lean();
  if (!coupon || subtotal < coupon.minimumOrder) {
    throw new HttpError(400, "That coupon is invalid, expired, or does not meet its minimum order.");
  }
  const value = coupon.type === "percentage"
    ? Math.round(subtotal * coupon.value / 100)
    : coupon.value;
  const discount = Math.min(subtotal, coupon.discountLimit ? Math.min(value, coupon.discountLimit) : value);
  return { id: String(coupon._id), code: coupon.code, discount };
}

function validateFulfillment(fulfillment, paymentMethod) {
  if (!["delivery", "pickup"].includes(fulfillment)) {
    throw new HttpError(400, "Choose delivery or pickup.");
  }
  if (!paymentMethods.has(paymentMethod)) {
    throw new HttpError(400, "Choose a supported payment method.");
  }
  if (fulfillment === "delivery" && paymentMethod === "cash_at_pickup") {
    throw new HttpError(400, "Choose cash on delivery for delivery orders.");
  }
  if (fulfillment === "pickup" && paymentMethod === "cash_on_delivery") {
    throw new HttpError(400, "Choose cash at pickup for pickup orders.");
  }
}

export async function validateOrderInput(body = {}) {
  const payload = body && typeof body === "object" ? body : {};
  const { fulfillment, items, paymentMethod } = payload;
  const customer = payload.customer && typeof payload.customer === "object" ? payload.customer : {};
  const notes = payload.notes ?? customer.notes ?? "";

  validateFulfillment(fulfillment, paymentMethod);
  if (typeof customer.name !== "string" || customer.name.trim().length < 2 || customer.name.trim().length > 80) {
    throw new HttpError(400, "Enter a name between 2 and 80 characters.");
  }
  if (!validPhone(customer.phone)) {
    throw new HttpError(400, "Enter a valid contact phone number.");
  }
  const email = customer.email ?? "";
  if (typeof email !== "string" || (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))) {
    throw new HttpError(400, "Enter a valid email address.");
  }
  if (paymentMethod === "payhere" && !email.trim()) {
    throw new HttpError(400, "An email address is required for online payment.");
  }
  if (fulfillment === "delivery" && (typeof customer.address !== "string" || customer.address.trim().length < 5 || customer.address.trim().length > 200)) {
    throw new HttpError(400, "Enter a delivery address between 5 and 200 characters.");
  }
  if (fulfillment === "delivery" && (typeof customer.city !== "string" || customer.city.trim().length < 2 || customer.city.trim().length > 80)) {
    throw new HttpError(400, "Enter a delivery city between 2 and 80 characters.");
  }
  if (typeof notes !== "string" || notes.length > 500) {
    throw new HttpError(400, "Order notes must be 500 characters or fewer.");
  }

  const catalogue = await getAvailableMenu();
  const normalizedItems = normalizeItems(items, catalogue);
  const subtotal = normalizedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const coupon = await resolveCoupon(payload.couponCode, subtotal);
  return {
    items: normalizedItems,
    customer: {
      name: customer.name.trim(),
      phone: customer.phone.trim(),
      email: email.trim().toLowerCase() || undefined,
      address: customer.address?.trim() || undefined,
      city: customer.city?.trim() || undefined,
      notes: notes.trim() || undefined
    },
    fulfillment,
    paymentMethod,
    coupon,
    ...calculateOrderTotals(normalizedItems, fulfillment, coupon?.discount || 0)
  };
}

export async function validateCartItems(body = {}) {
  const payload = body && typeof body === "object" ? body : {};
  if (!["delivery", "pickup"].includes(payload.fulfillment)) {
    throw new HttpError(400, "Choose delivery or pickup.");
  }
  const catalogue = await getAvailableMenu();
  const items = normalizeItems(payload.items, catalogue).map((item) => ({
    ...item,
    subtotal: item.unitPrice * item.quantity
  }));
  const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
  const coupon = await resolveCoupon(payload.couponCode, subtotal);
  return {
    items,
    coupon: coupon ? { code: coupon.code, discount: coupon.discount } : null,
    ...calculateOrderTotals(items, payload.fulfillment, coupon?.discount || 0)
  };
}
