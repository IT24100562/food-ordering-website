import mongoose from "mongoose";
import Admin from "../models/Admin.js";
import Category from "../models/Category.js";
import Coupon from "../models/Coupon.js";
import Food from "../models/Food.js";
import Order from "../models/Order.js";
import PaymentEvent from "../models/PaymentEvent.js";

let connectionAttempt;
let indexesReady = false;

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn("MONGODB_URI is not configured; order persistence is unavailable.");
    return false;
  }
  if (mongoose.connection.readyState === 1 && indexesReady) return true;

  if (!connectionAttempt) {
    connectionAttempt = (async () => {
      if (mongoose.connection.readyState !== 1) {
        await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      }
      await Promise.all([
        Admin.createIndexes(),
        Category.createIndexes(),
        Coupon.createIndexes(),
        Food.createIndexes(),
        Order.createIndexes(),
        PaymentEvent.createIndexes()
      ]);
      indexesReady = true;
      console.log("Connected to MongoDB and verified order/payment indexes.");
      return true;
    })()
      .catch((error) => {
        indexesReady = false;
        console.error("MongoDB connection or index setup failed.", error.name);
        return false;
      })
      .finally(() => { connectionAttempt = undefined; });
  }
  return connectionAttempt;
}

export function isDatabaseReady() {
  return mongoose.connection.readyState === 1 && indexesReady;
}
