import mongoose from "mongoose";

const { Schema } = mongoose;

export const ORDER_STATUSES = [
  "new",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

const OrderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    size: { type: String, default: "" },
    color: { type: String, default: "" },
    qty: { type: Number, required: true, min: 1 },
    image: { type: String, default: "" },
    variantManaged: { type: Boolean, default: false },
  },
  { _id: false },
);

const ActivityEntrySchema = new Schema(
  {
    at: { type: Date, default: Date.now },
    by: { type: String, default: "" },
    kind: { type: String, default: "" },
    message: { type: String, default: "" },
  },
  { _id: false },
);

const OrderSchema = new Schema(
  {
    customer: { type: Schema.Types.ObjectId, ref: "Customer", default: null, index: true },
    customerName: { type: String, required: true, trim: true },
    customerEmail: { type: String, default: "", trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    deliveryType: { type: String, enum: ["delivery", "pickup"], required: true },
    address: { type: String, default: "" },
    city: { type: String, default: "" },
    notes: { type: String, default: "" },
    adminNotes: { type: String, default: "" },
    activity: { type: [ActivityEntrySchema], default: [] },
    paymentMethod: { type: String, enum: ["cash_on_delivery", "cash_on_pickup"], required: true },
    items: { type: [OrderItemSchema], required: true, validate: (v) => v.length > 0 },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, required: true, min: 0, default: 0 },
    discount: { type: Number, default: 0, min: 0 },
    couponCode: { type: String, default: "" },
    total: { type: Number, required: true, min: 0 },
    geo: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      distanceKm: { type: Number, default: null },
    },
    status: { type: String, enum: ORDER_STATUSES, default: "new" },
  },
  { timestamps: true },
);

// Add indexes for frequently queried fields
OrderSchema.index({ customer: 1, createdAt: -1 }); // for customer order history
OrderSchema.index({ createdAt: -1 }); // for admin order list (newest first)
OrderSchema.index({ status: 1 }); // for status filtering
OrderSchema.index({ customerEmail: 1 }); // for finding order by email

export const Order = mongoose.model("Order", OrderSchema);
