import "../src/utils/env.js";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { Admin } from "../src/models/Admin.js";

const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/local_clothing_shop";
const username = (process.env.ADMIN_USERNAME || "admin").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || "";

if (password === "admin123" || password.length < 15) {
  throw new Error("ADMIN_PASSWORD must be a non-default value with at least 15 characters.");
}

try {
  await mongoose.connect(uri);
  const admin = await Admin.findOne({ username });
  if (!admin) throw new Error(`Admin user "${username}" was not found.`);
  admin.passwordHash = await bcrypt.hash(password, 12);
  await admin.save();
  console.log(`Password reset for admin "${username}".`);
} finally {
  await mongoose.disconnect();
}
