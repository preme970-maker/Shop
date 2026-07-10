import mongoose from "mongoose";

const { Schema } = mongoose;

const CouponSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: { type: String, enum: ["percent", "fixed"], required: true },
    value: { type: Number, required: true, min: 0 },
    minSubtotal: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, default: null },
    maxUses: { type: Number, default: null, min: 0 },
    usedCount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

CouponSchema.methods.isUsable = function isUsable(subtotal) {
  if (!this.isActive) return { ok: false, reason: "Coupon is not active" };
  if (this.expiresAt && this.expiresAt.getTime() < Date.now()) {
    return { ok: false, reason: "Coupon has expired" };
  }
  if (this.maxUses !== null && this.usedCount >= this.maxUses) {
    return { ok: false, reason: "Coupon has reached its usage limit" };
  }
  if (subtotal < this.minSubtotal) {
    return { ok: false, reason: `Minimum subtotal of ${this.minSubtotal} required` };
  }
  return { ok: true };
};

CouponSchema.methods.computeDiscount = function computeDiscount(subtotal) {
  if (this.type === "percent") {
    return Math.min(subtotal, Math.round(((subtotal * this.value) / 100) * 100) / 100);
  }
  return Math.min(subtotal, this.value);
};

export const Coupon = mongoose.model("Coupon", CouponSchema);
