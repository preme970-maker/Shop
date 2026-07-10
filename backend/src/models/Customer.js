import mongoose from "mongoose";

const { Schema } = mongoose;

const CustomerSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, default: "", trim: true },
    address: { type: String, default: "" },
    city: { type: String, default: "" },
  },
  { timestamps: true },
);

export const Customer = mongoose.model("Customer", CustomerSchema);
