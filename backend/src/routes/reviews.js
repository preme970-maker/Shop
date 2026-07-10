import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { Review } from "../models/Review.js";
import { Product } from "../models/Product.js";
import { requireAdmin } from "../middleware/auth.js";
import { validateBody, validateObjectIdParam } from "../middleware/validate.js";
import { clampInteger } from "../utils/security.js";

const router = Router();

const reviewInput = z.object({
  customerName: z.string().trim().min(1).max(120),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().default(""),
});

const reviewWriteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
});

router.get("/product/:slug", async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug });
  if (!product) return res.status(404).json({ error: "Not found" });

  const page = clampInteger(req.query.page, { min: 1, max: 10_000, fallback: 1 });
  const limit = clampInteger(req.query.limit, { min: 1, max: 50, fallback: 10 });
  const skip = (page - 1) * limit;

  const [reviews, total] = await Promise.all([
    Review.find({ product: product._id, isApproved: true })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments({ product: product._id, isApproved: true }),
  ]);

  const avg =
    reviews.length === 0
      ? null
      : Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10;

  res.json({
    items: reviews,
    average: avg,
    count: total,
    pagination: {
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  });
});

router.post("/product/:slug", reviewWriteLimiter, validateBody(reviewInput), async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug });
  if (!product) return res.status(404).json({ error: "Not found" });
  const review = await Review.create({ ...req.body, product: product._id });
  res.status(201).json(review);
});

router.get("/", requireAdmin, async (req, res) => {
  const filter = {};
  if (req.query.approved === "false") filter.isApproved = false;
  if (req.query.approved === "true") filter.isApproved = true;

  const page = clampInteger(req.query.page, { min: 1, max: 10_000, fallback: 1 });
  const limit = clampInteger(req.query.limit, { min: 1, max: 100, fallback: 25 });
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Review.find(filter)
      .populate("product", "name slug images")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments(filter),
  ]);

  res.json({
    items,
    pagination: {
      page,
      limit,
      pages: Math.ceil(total / limit),
      total,
    },
  });
});

const moderateInput = z.object({ isApproved: z.boolean() });

router.patch("/:id", requireAdmin, validateObjectIdParam(), validateBody(moderateInput), async (req, res) => {
  const r = await Review.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!r) return res.status(404).json({ error: "Not found" });
  res.json(r);
});

router.delete("/:id", requireAdmin, validateObjectIdParam(), async (req, res) => {
  const r = await Review.findByIdAndDelete(req.params.id);
  if (!r) return res.status(404).json({ error: "Not found" });
  res.json({ ok: true });
});

export default router;
