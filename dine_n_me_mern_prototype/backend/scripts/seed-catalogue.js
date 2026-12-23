import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import Category from "../src/models/Category.js";
import Food from "../src/models/Food.js";
import { categories, menu } from "../src/data/mockData.js";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

if (!process.env.MONGODB_URI) {
  console.error("Set MONGODB_URI in backend/.env before seeding the catalogue.");
  process.exitCode = 1;
} else {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    for (const name of categories) {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      await Category.updateOne({ name }, { $setOnInsert: { name, slug } }, { upsert: true });
    }
    for (const item of menu) {
      await Food.updateOne(
        { name: item.name },
        {
          $setOnInsert: {
            name: item.name,
            category: item.category,
            description: item.description,
            price: item.price,
            image: item.image,
            prepTime: item.prepTime,
            spicyLevel: item.spicyLevel,
            available: true
          }
        },
        { upsert: true }
      );
    }
    console.log("Catalogue seed completed; existing items were left unchanged.");
  } catch (error) {
    console.error("Catalogue seed failed:", error.name);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
