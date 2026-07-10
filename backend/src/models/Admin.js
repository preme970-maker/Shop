import mongoose from "mongoose";

const { Schema } = mongoose;

export const ADMIN_ROLES = ["owner", "staff"];

const AdminSchema = new Schema(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ADMIN_ROLES, default: "staff" },
  },
  { timestamps: true },
);

export const Admin = mongoose.model("Admin", AdminSchema);
