import mongoose from "mongoose";
import Category from "../models/Category.js";
import HttpError from "../utils/httpError.js";

export async function validateFoodInput(input, { partial = false } = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new HttpError(400, "Provide valid food details.");
  }
  const allowed = ["name", "description", "category", "price", "image", "prepTime", "spicyLevel", "available"];
  if (Object.keys(input).some((key) => !allowed.includes(key))) {
    throw new HttpError(400, "The food request contains unsupported fields.");
  }
  const result = {};
  if (!partial || "name" in input) {
    if (typeof input.name !== "string" || input.name.trim().length < 2 || input.name.trim().length > 120) {
      throw new HttpError(400, "Food name must be between 2 and 120 characters.");
    }
    result.name = input.name.trim();
  }
  if (!partial || "description" in input) {
    if (input.description !== undefined && (typeof input.description !== "string" || input.description.length > 1200)) {
      throw new HttpError(400, "Food description must be 1,200 characters or fewer.");
    }
    result.description = String(input.description || "").trim();
  }
  if (!partial || "category" in input) {
    if (typeof input.category !== "string" || input.category.trim().length < 1 || input.category.trim().length > 80) {
      throw new HttpError(400, "Choose a valid food category.");
    }
    const category = await Category.findOne({ name: input.category.trim() }).select("_id").lean();
    if (!category) throw new HttpError(400, "Choose an existing food category.");
    result.category = input.category.trim();
  }
  if (!partial || "price" in input) {
    if (input.price === "" || input.price === null || input.price === undefined) {
      throw new HttpError(400, "Food price must be provided.");
    }
    const price = Number(input.price);
    if (!Number.isFinite(price) || price < 0 || price > 10000000) {
      throw new HttpError(400, "Food price must be a valid non-negative amount.");
    }
    result.price = price;
  }
  for (const key of ["image", "prepTime", "spicyLevel"]) {
    if (key in input) {
      const max = key === "image" ? 2048 : 40;
      if (typeof input[key] !== "string" || input[key].length > max) {
        throw new HttpError(400, `The ${key} value is invalid.`);
      }
      if (key === "image") {
        const image = input[key].trim();
        const gridFsPath = /^\/api\/food-images\/[a-f\d]{24}$/i.test(image);
        const legacyUploadPath =
          /^\/uploads\/foods\/[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(image) &&
          !image.includes("..");
        if (image && !gridFsPath && !legacyUploadPath) {
          let url;
          try { url = new URL(image); } catch { throw new HttpError(400, "Food image must be a valid GridFS path, legacy upload path, or HTTPS URL."); }
          if (url.protocol !== "https:") throw new HttpError(400, "Food image must use HTTPS.");
        }
        result[key] = image;
        continue;
      }
      result[key] = input[key].trim();
    } else if (!partial && key !== "image") {
      result[key] = key === "prepTime" ? "20 min" : "None";
    }
  }
  if ("available" in input) {
    if (typeof input.available !== "boolean") throw new HttpError(400, "Availability must be true or false.");
    result.available = input.available;
  } else if (!partial) {
    result.available = true;
  }
  return result;
}

export function requireObjectId(value, label) {
  if (!mongoose.isValidObjectId(value)) throw new HttpError(400, `${label} ID is invalid.`);
  return value;
}

export function validateCategoryName(value) {
  if (typeof value !== "string" || value.trim().length < 2 || value.trim().length > 80) {
    throw new HttpError(400, "Category name must be between 2 and 80 characters.");
  }
  const name = value.trim();
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) throw new HttpError(400, "Category name must contain at least one letter or number.");
  return { name, slug };
}

export function validateCouponInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new HttpError(400, "Provide valid coupon details.");
  const allowed = ["code", "type", "value", "minimumOrder", "usageLimit", "expiresAt", "discountLimit"];
  if (Object.keys(input).some((key) => !allowed.includes(key))) throw new HttpError(400, "The coupon request contains unsupported fields.");
  const code = typeof input.code === "string" ? input.code.trim().toUpperCase() : "";
  const value = Number(input.value);
  const minimumOrder = Number(input.minimumOrder ?? 0);
  const usageLimit = Number(input.usageLimit ?? 0);
  const expiresAt = /^\d{4}-\d{2}-\d{2}$/.test(String(input.expiresAt || ""))
    ? new Date(`${input.expiresAt}T23:59:59.999Z`)
    : new Date(input.expiresAt);
  if (!/^[A-Z0-9_-]{3,40}$/.test(code)) throw new HttpError(400, "Coupon code must contain 3 to 40 letters, numbers, hyphens or underscores.");
  if (!["percentage", "fixed"].includes(input.type)) throw new HttpError(400, "Choose a valid coupon discount type.");
  if (!Number.isFinite(value) || value <= 0 || (input.type === "percentage" && value > 100)) {
    throw new HttpError(400, "Coupon discount value is invalid.");
  }
  if (!Number.isFinite(minimumOrder) || minimumOrder < 0 || !Number.isInteger(usageLimit) || usageLimit < 0) {
    throw new HttpError(400, "Coupon minimum order or usage limit is invalid.");
  }
  if (minimumOrder > 10000000 || value > 10000000) {
    throw new HttpError(400, "Coupon values exceed the supported limit.");
  }
  if (Number.isNaN(expiresAt.valueOf()) || expiresAt <= new Date()) {
    throw new HttpError(400, "Coupon expiry must be a future date.");
  }
  const discountLimit = input.discountLimit === undefined || input.discountLimit === ""
    ? undefined
    : Number(input.discountLimit);
  if (discountLimit !== undefined && (!Number.isFinite(discountLimit) || discountLimit <= 0)) {
    throw new HttpError(400, "Coupon maximum discount must be a positive amount.");
  }
  return { code, type: input.type, value, minimumOrder, usageLimit, expiresAt, discountLimit, active: true };
}
