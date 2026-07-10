import mongoose from "mongoose";

const { Schema } = mongoose;

const ReviewSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    customerName: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: "", maxlength: 1000 },
    isApproved: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// Add indexes for frequently queried fields
ReviewSchema.index({ product: 1, isApproved: 1, createdAt: -1 }); // for displaying approved reviews
ReviewSchema.index({ isApproved: 1 }); // for admin moderation

export const Review = mongoose.model("Review", ReviewSchema);
