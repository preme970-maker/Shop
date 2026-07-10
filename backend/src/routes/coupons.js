import { Router } from "express";
import { z } from "zod";
import { Coupon } from "../models/Coupon.js";
import { requireAdmin } from "../middleware/auth.js";
import { validateBody, validateObjectIdParam } from "../middleware/validate.js";

const router = Router();

const couponInput = z.object({
  code: z.string().min(2),
  type: z.enum(["percent", "fixed"]),
  value: z.number().nonnegative(),
  minSubtotal: z.number().nonnegative().optional().default(0),
  expiresAt: z.string().datetime().optional().nullable(),
  maxUses: z.number().int().nonnegative().nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

router.get("/", requireAdmin, async (_req, res) => {
  const items = await Coupon.find().sort({ createdAt: -1 });
  res.json(items);
});

router.post("/", requireAdmin, validateBody(couponInput), async (req, res) => {
  const data = req.body;
  const coupon = await Coupon.create({
    ...data,
    code: data.code.toUpperCase(),
    expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
  });
  res.status(201).json(coupon);
});

router.put("/:id", requireAdmin, validateObjectIdParam(), validateBody(couponInput.partial()), async (req, res) => {
  const update = { ...req.body };
  if (update.code) update.code = update.code.toUpperCase();
  if (update.expiresAt) update.expiresAt = new Date(update.expiresAt);
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!coupon) return res.status(404).json({ error: "Not found" });
  res.json(coupon);
});

router.delete("/:id", requireAdmin, validateObjectIdParam(), async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) return res.status(404).json({ error: "Not found" });
  res.json({ ok: true });
});

const validateInput = z.object({
  code: z.string().min(1),
  subtotal: z.number().nonnegative(),
});

router.post("/validate", validateBody(validateInput), async (req, res) => {
  const { code, subtotal } = req.body;
  const coupon = await Coupon.findOne({ code: code.toUpperCase() });
  if (!coupon) return res.status(404).json({ error: "Invalid coupon code" });
  const usable = coupon.isUsable(subtotal);
  if (!usable.ok) return res.status(400).json({ error: usable.reason });
  const discount = coupon.computeDiscount(subtotal);
  res.json({
    code: coupon.code,
    type: coupon.type,
    value: coupon.value,
    discount,
  });
});

export default router;
