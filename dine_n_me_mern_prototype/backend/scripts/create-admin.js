import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Admin from "../src/models/Admin.js";

dotenv.config({
  path: fileURLToPath(new URL("../.env", import.meta.url))
});

const { MONGODB_URI, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

if (!MONGODB_URI || !ADMIN_EMAIL || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ADMIN_EMAIL) || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
  console.error("Set MONGODB_URI, a valid ADMIN_EMAIL, and a unique ADMIN_PASSWORD (minimum 12 characters) in backend/.env before provisioning.");
  process.exit(1);
}

try {
  await mongoose.connect(MONGODB_URI);
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await Admin.findOneAndUpdate(
    { email: ADMIN_EMAIL.toLowerCase().trim() },
    {
      $set: { passwordHash, active: true, role: "admin" },
      $setOnInsert: { email: ADMIN_EMAIL.toLowerCase().trim() }
    },
    { upsert: true, new: true, runValidators: true }
  );
  console.log("Admin account provisioned/updated.");
} catch (error) {
  console.error("Admin provisioning failed:", error.name);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}