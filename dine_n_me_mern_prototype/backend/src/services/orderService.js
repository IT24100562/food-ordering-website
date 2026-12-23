import mongoose from "mongoose";
import Order from "../models/Order.js";
import HttpError from "../utils/httpError.js";
import { validateCartItems, validateOrderInput } from "../validators/orderValidator.js";
import { isDatabaseReady } from "../config/database.js";

function requireDatabase() {
  if (!isDatabaseReady()) {
    throw new HttpError(503, "Order placement is unavailable until MongoDB is connected.");
  }
}

export function previewOrder(body) {
  return validateCartItems(body);
}

export async function createOrder(body) {
  requireDatabase();
  const orderData = validateOrderInput(body);
  const order = await Order.create(orderData);
  return order;
}

export async function getOrder(id) {
  requireDatabase();
  if (!mongoose.isValidObjectId(id)) {
    throw new HttpError(400, "Order ID is invalid.");
  }
  const order = await Order.findById(id).lean();
  if (!order) {
    throw new HttpError(404, "Order not found.");
  }
  return order;
}
