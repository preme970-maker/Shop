import { Router } from "express";
import { z } from "zod";
import { Category } from "../models/Category.js";
import { requireAdmin } from "../middleware/auth.js";
import { validateBody, validateObjectIdParam } from "../middleware/validate.js";
import { slugify } from "../utils/slug.js";
import { isSafeHttpUrl } from "../utils/security.js";

const router = Router();

const categoryInput = z.object({
  name: z.string().min(1),
  slug: z.string().optional(),
  image: z.string().trim().refine((value) => !value || isSafeHttpUrl(value, { allowRelative: true }), "Image must be a relative path or HTTPS URL").optional().default(""),
  isActive: z.boolean().optional().default(true),
});

router.get("/", async (_req, res) => {
  const items = await Category.find().sort({ createdAt: 1 });
  res.json(items);
});

router.post("/", requireAdmin, validateBody(categoryInput), async (req, res) => {
  const data = req.body;
  const slug = slugify(data.slug || data.name);
  const category = await Category.create({ ...data, slug });
  res.status(201).json(category);
});

router.put("/:id", requireAdmin, validateObjectIdParam(), validateBody(categoryInput.partial()), async (req, res) => {
  const update = { ...req.body };
  if (update.name && !update.slug) update.slug = slugify(update.name);
  if (update.slug) update.slug = slugify(update.slug);
  const cat = await Category.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!cat) return res.status(404).json({ error: "Not found" });
  res.json(cat);
});

router.delete("/:id", requireAdmin, validateObjectIdParam(), async (req, res) => {
  const cat = await Category.findByIdAndDelete(req.params.id);
  if (!cat) return res.status(404).json({ error: "Not found" });
  res.json({ ok: true });
});

export default router;
