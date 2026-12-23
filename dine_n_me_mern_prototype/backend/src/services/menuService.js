import { categories as fallbackCategories, menu as fallbackMenu, restaurant } from "../data/mockData.js";
import Food from "../models/Food.js";
import Category from "../models/Category.js";
import { isDatabaseReady } from "../config/database.js";
import HttpError from "../utils/httpError.js";
import mongoose from "mongoose";

function mapFood(food) {
  return {
    id: String(food._id),
    name: food.name,
    category: food.category,
    description: food.description || "",
    price: food.price,
    image: food.imageFileId
      ? `/api/food-images/${food.imageFileId}`
      : food.image || "",
    prepTime: food.prepTime || "20 min",
    spicyLevel: food.spicyLevel || "None",
    available: food.available !== false
  };
}

function requireCatalogueDatabase() {
  if (process.env.NODE_ENV === "production" && !isDatabaseReady()) {
    throw new HttpError(503, "The menu is temporarily unavailable.");
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function getRestaurant() {
  return restaurant;
}

export async function getCategories() {
  requireCatalogueDatabase();
  if (isDatabaseReady()) {
    const [categories, foodCategories] = await Promise.all([
      Category.find().sort({ name: 1 }).select("name").lean(),
      Food.distinct("category", { available: true })
    ]);
    return [...new Set([...categories.map((item) => item.name), ...foodCategories])]
      .sort((a, b) => a.localeCompare(b));
  }
  return fallbackCategories;
}

export async function getMenu(category = "All", search = "") {
  requireCatalogueDatabase();
  let items = fallbackMenu;
  if (isDatabaseReady()) {
    const filter = { available: true };
    if (category && String(category).toLowerCase() !== "all") {
      filter.category = String(category).trim();
    }
    const query = String(search || "").trim().slice(0, 100);
    if (query) {
      const matcher = new RegExp(escapeRegex(query), "i");
      filter.$or = [{ name: matcher }, { description: matcher }];
    }
    const stored = await Food.find(filter).sort({ name: 1 }).limit(100).lean();
    items = stored.map(mapFood);
  } else if (category && String(category).toLowerCase() !== "all") {
    items = fallbackMenu.filter((item) => item.category.toLowerCase() === String(category).toLowerCase());
  }
  if (!isDatabaseReady() && search) {
    const matcher = new RegExp(escapeRegex(String(search).trim().slice(0, 100)), "i");
    items = items.filter((item) => matcher.test(item.name) || matcher.test(item.description));
  }
  return items;
}

export async function getMenuItem(id) {
  requireCatalogueDatabase();
  if (isDatabaseReady()) {
    if (!mongoose.isValidObjectId(id)) throw new HttpError(400, "Menu item ID is invalid.");
    const stored = await Food.findOne({ _id: id, available: true }).lean();
    return stored ? mapFood(stored) : undefined;
  }
  return fallbackMenu.find((item) => item.id === id);
}
