import mongoose from "mongoose";

const { Schema } = mongoose;

const VariantSchema = new Schema(
  {
    size: { type: String, default: "" },
    color: { type: String, default: "" },
    stock: { type: Number, default: 0, min: 0 },
    sku: { type: String, default: "" },
  },
  { _id: false },
);

const ProductSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    oldPrice: { type: Number, default: null, min: 0 },
    category: { type: Schema.Types.ObjectId, ref: "Category", default: null },
    images: { type: [String], default: [] },
    sizes: { type: [String], default: [] },
    colors: { type: [String], default: [] },
    stock: { type: Number, default: 0, min: 0 },
    variants: { type: [VariantSchema], default: [] },
    tags: { type: [String], default: [] },
    isAvailable: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    isNew: { type: Boolean, default: false },
  },
  { timestamps: true, suppressReservedKeysWarning: true },
);

ProductSchema.index({ name: "text", description: "text", tags: "text" });
// Add indexes for frequently queried fields
ProductSchema.index({ category: 1 }); // for category filtering
ProductSchema.index({ price: 1 }); // for price filtering
ProductSchema.index({ isFeatured: 1 }); // for featured products
ProductSchema.index({ isNew: 1, createdAt: -1 }); // for new arrivals
ProductSchema.index({ isAvailable: 1 }); // for availability filter

ProductSchema.methods.findVariant = function findVariant(size, color) {
  if (!this.variants || this.variants.length === 0) return null;
  const s = (size || "").trim().toLowerCase();
  const c = (color || "").trim().toLowerCase();
  return (
    this.variants.find(
      (v) =>
        (v.size || "").trim().toLowerCase() === s &&
        (v.color || "").trim().toLowerCase() === c,
    ) || null
  );
};

ProductSchema.methods.totalVariantStock = function totalVariantStock() {
  if (!this.variants || this.variants.length === 0) return null;
  return this.variants.reduce((sum, v) => sum + (v.stock || 0), 0);
};

export const Product = mongoose.model("Product", ProductSchema);
