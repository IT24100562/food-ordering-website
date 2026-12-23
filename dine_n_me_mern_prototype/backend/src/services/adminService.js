import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import Admin from "../models/Admin.js";
import Category from "../models/Category.js";
import Coupon from "../models/Coupon.js";
import Food from "../models/Food.js";
import Order from "../models/Order.js";
import PaymentEvent from "../models/PaymentEvent.js";
import { removeFoodImageFile } from "../config/gridfs.js";
import HttpError from "../utils/httpError.js";
import { requireObjectId, validateCategoryName, validateCouponInput, validateFoodInput } from "../validators/adminValidator.js";
import { replaceFoodImage } from "./foodImageService.js";

const transitions = {
  received: new Set(["confirmed", "cancelled"]),
  confirmed: new Set(["preparing", "cancelled"]),
  preparing: new Set(["ready", "cancelled"]),
  ready: new Set(["out_for_delivery", "completed"]),
  out_for_delivery: new Set(["completed"]),
  completed: new Set(),
  cancelled: new Set()
};

function requireDatabase() {
  if (mongoose.connection.readyState !== 1) throw new HttpError(503, "This operation requires a MongoDB connection.");
}

export async function login(emailInput, passwordInput) {
  requireDatabase();
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new HttpError(503, "Admin authentication is not configured.");
  if (typeof emailInput !== "string" || emailInput.length > 254 || typeof passwordInput !== "string" || passwordInput.length > 200) {
    throw new HttpError(400, "Enter a valid email address and password.");
  }
  const email = emailInput.trim().toLowerCase();
  const admin = await Admin.findOne({ email, active: true }).select("+passwordHash");
  if (!admin || !(await bcrypt.compare(passwordInput, admin.passwordHash))) {
    throw new HttpError(401, "Invalid email or password.");
  }
  return {
    token: jwt.sign({ sub: admin.id, role: "admin" }, secret, { expiresIn: "1h", algorithm: "HS256" }),
    admin: { id: admin.id, email: admin.email, role: admin.role }
  };
}

export async function getFoodList() {
  requireDatabase();
  return Food.find().sort({ createdAt: -1 }).lean();
}

export async function createFood(input) {
  requireDatabase();
  return Food.create(await validateFoodInput(input));
}

export async function updateFood(id, input) {
  requireDatabase();
  requireObjectId(id, "Food");
  const update = await validateFoodInput(input, { partial: true });
  const food = await Food.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  if (!food) throw new HttpError(404, "Food item not found.");
  return food;
}

export async function deleteFood(id) {
  requireDatabase();
  requireObjectId(id, "Food");
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const food = await Food.findById(id).session(session);
      if (!food) throw new HttpError(404, "Food item not found.");
      if (food.imageFileId) await removeFoodImageFile(food.imageFileId, session);
      await food.deleteOne({ session });
    });
  } finally {
    await session.endSession();
  }
}

export async function uploadFoodImage(id, buffer, contentType) {
  requireDatabase();
  requireObjectId(id, "Food");
  return replaceFoodImage(id, buffer, contentType);
}

export async function getCategoryList() {
  requireDatabase();
  return Category.find().sort({ name: 1 }).lean();
}

export async function createCategory(input) {
  requireDatabase();
  const values = validateCategoryName(input?.name);
  return Category.create(values);
}

export async function updateCategory(id, input) {
  requireDatabase();
  requireObjectId(id, "Category");
  const values = validateCategoryName(input?.name);
  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const current = await Category.findById(id).session(session);
      if (!current) throw new HttpError(404, "Category not found.");
      const previousName = current.name;
      const category = await Category.findByIdAndUpdate(id, values, { new: true, runValidators: true, session });
      if (!category) throw new HttpError(404, "Category not found.");
      await Food.updateMany({ category: previousName }, { $set: { category: category.name } }, { session });
      updated = category;
    });
  } finally {
    await session.endSession();
  }
  return updated;
}

export async function deleteCategory(id) {
  requireDatabase();
  requireObjectId(id, "Category");
  const category = await Category.findById(id);
  if (!category) throw new HttpError(404, "Category not found.");
  if (await Food.exists({ category: category.name })) {
    throw new HttpError(409, "Move or delete foods in this category first.");
  }
  await category.deleteOne();
}

export async function getCouponList() {
  requireDatabase();
  return Coupon.find().sort({ createdAt: -1 }).lean();
}

export async function createCoupon(input) {
  requireDatabase();
  return Coupon.create(validateCouponInput(input));
}

export async function updateCoupon(id, input) {
  requireDatabase();
  requireObjectId(id, "Coupon");
  if (typeof input?.active !== "boolean") throw new HttpError(400, "Choose whether the coupon is active.");
  const coupon = await Coupon.findByIdAndUpdate(id, { active: input.active }, { new: true, runValidators: true });
  if (!coupon) throw new HttpError(404, "Coupon not found.");
  return coupon;
}

export async function deleteCoupon(id) {
  requireDatabase();
  requireObjectId(id, "Coupon");
  const coupon = await Coupon.findById(id);
  if (!coupon) throw new HttpError(404, "Coupon not found.");
  if (coupon.reservedCount > 0) throw new HttpError(409, "This coupon has active orders and cannot be deleted yet.");
  await coupon.deleteOne();
}

export async function getOrderList() {
  requireDatabase();
  return Order.find().sort({ createdAt: -1 }).limit(250).lean();
}

export async function updateOrderStatus(id, nextStatus) {
  requireDatabase();
  requireObjectId(id, "Order");
  const order = await Order.findById(id);
  if (!order) throw new HttpError(404, "Order not found.");
  if (order.paymentMethod === "payhere" && order.paymentStatus !== "paid") {
    throw new HttpError(409, "Online orders cannot enter fulfillment until PayHere confirms payment.");
  }
  if (!transitions[order.status]?.has(nextStatus)) throw new HttpError(409, "That order status transition is not allowed.");
  if (nextStatus === "out_for_delivery" && order.fulfillment !== "delivery") {
    throw new HttpError(409, "Pickup orders cannot be marked out for delivery.");
  }
  if (nextStatus === "completed" && order.fulfillment === "delivery" && order.status !== "out_for_delivery") {
    throw new HttpError(409, "Delivery orders must be out for delivery before completion.");
  }
  if (nextStatus === "cancelled" && ["paid", "charged_back"].includes(order.paymentStatus)) {
    throw new HttpError(409, "A paid order cannot be cancelled without resolving its payment first.");
  }
  if (nextStatus === "cancelled" && order.couponState === "reserved") {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const freshOrder = await Order.findById(id).session(session);
        if (!freshOrder || !transitions[freshOrder.status]?.has(nextStatus) ||
          ["paid", "charged_back"].includes(freshOrder.paymentStatus)) {
          throw new HttpError(409, "The order status changed; refresh and try again.");
        }
        await releaseCouponReservation(freshOrder, session);
        freshOrder.status = nextStatus;
        await freshOrder.save({ session });
        order.status = freshOrder.status;
      });
    } finally {
      await session.endSession();
    }
  } else {
    const updated = await Order.findOneAndUpdate(
      { _id: id, status: order.status },
      { $set: { status: nextStatus } },
      { new: true, runValidators: true }
    );
    if (!updated) throw new HttpError(409, "The order status changed; refresh and try again.");
    return updated;
  }
  return order;
}

async function releaseCouponReservation(order, session) {
  if (!order.coupon?.code || order.couponState !== "reserved") return;
  const coupon = await Coupon.findOne({ code: order.coupon.code }).session(session);
  if (!coupon) throw new HttpError(500, "The order coupon record is unavailable.");
  coupon.reservedCount = Math.max(0, (coupon.reservedCount || 0) - 1);
  await coupon.save({ session });
  order.couponState = "released";
}

export async function markCashOrderPaid(id) {
  requireDatabase();
  requireObjectId(id, "Order");
  const order = await Order.findById(id);
  if (!order) throw new HttpError(404, "Order not found.");
  if (!["cash_on_delivery", "cash_at_pickup"].includes(order.paymentMethod)) {
    throw new HttpError(409, "Only cash orders can be marked as collected manually.");
  }
  if (order.status !== "completed") throw new HttpError(409, "Complete fulfillment before recording cash collection.");
  if (order.paymentStatus === "paid") return order;
  if (order.paymentStatus !== "unpaid") throw new HttpError(409, "This order cannot be marked as paid.");
  if (order.couponState === "reserved") {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const freshOrder = await Order.findById(id).session(session);
        if (!freshOrder || freshOrder.status !== "completed" || freshOrder.paymentStatus !== "unpaid") {
          throw new HttpError(409, "The order changed; refresh and try again.");
        }
        if (freshOrder.coupon?.code && freshOrder.couponState === "reserved") {
          const coupon = await Coupon.findOne({ code: freshOrder.coupon.code }).session(session);
          if (!coupon) throw new HttpError(500, "The order coupon record is unavailable.");
          coupon.reservedCount = Math.max(0, (coupon.reservedCount || 0) - 1);
          coupon.usedCount += 1;
          await coupon.save({ session });
          freshOrder.couponState = "redeemed";
        }
        freshOrder.paymentStatus = "paid";
        freshOrder.cashCollectedAt = new Date();
        await freshOrder.save({ session });
        order.paymentStatus = freshOrder.paymentStatus;
        order.cashCollectedAt = freshOrder.cashCollectedAt;
      });
    } finally {
      await session.endSession();
    }
  } else {
    const updated = await Order.findOneAndUpdate(
      { _id: id, status: "completed", paymentStatus: "unpaid", paymentMethod: { $in: ["cash_on_delivery", "cash_at_pickup"] } },
      { $set: { paymentStatus: "paid", cashCollectedAt: new Date() } },
      { new: true, runValidators: true }
    );
    if (updated) return updated;
    const latest = await Order.findById(id);
    if (latest?.paymentStatus === "paid") return latest;
    throw new HttpError(409, "The order changed; refresh and try again.");
  }
  return order;
}

export async function getAnalytics() {
  requireDatabase();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const [totalOrders, todayOrders, paidSales, popularFoods, paymentEvents] = await Promise.all([
    Order.countDocuments(),
    Order.countDocuments({ createdAt: { $gte: startOfDay } }),
    Order.aggregate([
      { $match: { paymentStatus: "paid", status: { $ne: "cancelled" } } },
      { $group: { _id: null, total: { $sum: "$total" } } }
    ]),
    Order.aggregate([
      { $match: { status: "completed" } },
      { $unwind: "$items" },
      { $group: { _id: "$items.name", quantity: { $sum: "$items.quantity" } } },
      { $sort: { quantity: -1 } },
      { $limit: 5 }
    ]),
    PaymentEvent.countDocuments()
  ]);
  return {
    totalOrders,
    todayOrders,
    totalSales: paidSales[0]?.total || 0,
    popularFoods,
    paymentEvents
  };
}
