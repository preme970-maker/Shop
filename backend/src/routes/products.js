import { Router } from "express";
import { z } from "zod";
import { Product } from "../models/Product.js";
import { Category } from "../models/Category.js";
import { requireAdmin } from "../middleware/auth.js";
import { validateBody, validateObjectIdParam } from "../middleware/validate.js";
import { slugify } from "../utils/slug.js";
import { clampInteger, escapeRegex, isSafeHttpUrl } from "../utils/security.js";

const router = Router();

const variantInput = z.object({
  size: z.string().trim().max(30).optional().default(""),
  color: z.string().trim().max(40).optional().default(""),
  stock: z.number().int().nonnegative().default(0),
  sku: z.string().trim().max(80).optional().default(""),
});

const imageRef = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) => isSafeHttpUrl(value, { allowRelative: true }),
    "Image must be a relative path or an HTTPS URL",
  );

const productInput = z.object({
  name: z.string().trim().min(1).max(160),
  slug: z.string().trim().max(180).optional(),
  description: z.string().trim().max(4000).optional().default(""),
  price: z.number().nonnegative().max(100000),
  oldPrice: z.number().nonnegative().max(100000).nullable().optional(),
  category: z.string().trim().regex(/^[0-9a-fA-F]{24}$/).nullable().optional(),
  images: z.array(imageRef).max(12).optional().default([]),
  sizes: z.array(z.string().trim().max(30)).max(40).optional().default([]),
  colors: z.array(z.string().trim().max(40)).max(40).optional().default([]),
  stock: z.number().int().nonnegative().optional().default(0),
  variants: z.array(variantInput).optional().default([]),
  tags: z.array(z.string().trim().max(40)).max(40).optional().default([]),
  isAvailable: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  isNew: z.boolean().optional().default(false),
});

const csvImportInput = z.object({
  csv: z.string().min(1).max(500_000),
});

router.get("/", async (req, res) => {
  const {
    q,
    category,
    size,
    color,
    minPrice,
    maxPrice,
    available,
    featured,
    sort = "newest",
    page = "1",
    limit = "24",
  } = req.query;

  const filter = {};
  if (q) {
    filter.name = { $regex: escapeRegex(String(q).trim().slice(0, 80)), $options: "i" };
  }
  if (category) {
    const cat = await Category.findOne({ slug: String(category) });
    if (cat) filter.category = cat._id;
    else filter.category = null;
  }
  if (size) filter.sizes = String(size);
  if (color) filter.colors = String(color);
  if (minPrice || maxPrice) {
    filter.price = {};
    const min = Number(minPrice);
    const max = Number(maxPrice);
    if (Number.isFinite(min)) filter.price.$gte = min;
    if (Number.isFinite(max)) filter.price.$lte = max;
  }
  if (available === "true") {
    filter.isAvailable = true;
    filter.$or = [{ stock: { $gt: 0 } }, { "variants.stock": { $gt: 0 } }];
  }
  if (featured === "true") filter.isFeatured = true;

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    popular: { isFeatured: -1, createdAt: -1 },
  };
  const sortBy = sortMap[String(sort)] || sortMap.newest;

  const pageNum = clampInteger(page, { min: 1, max: 10_000, fallback: 1 });
  const limitNum = clampInteger(limit, { min: 1, max: 100, fallback: 24 });

  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate("category", "name slug")
      .sort(sortBy)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Product.countDocuments(filter),
  ]);

  res.json({
    items,
    total,
    page: pageNum,
    limit: limitNum,
    pages: Math.ceil(total / limitNum),
  });
});

router.get("/by-id/:id", requireAdmin, validateObjectIdParam(), async (req, res) => {
  const product = await Product.findById(req.params.id).populate("category", "name slug");
  if (!product) return res.status(404).json({ error: "Not found" });
  res.json(product);
});

router.get("/:slug", async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug }).populate(
    "category",
    "name slug",
  );
  if (!product) return res.status(404).json({ error: "Not found" });
  res.json(product);
});

router.post("/", requireAdmin, validateBody(productInput), async (req, res) => {
  const data = req.body;
  const slug = slugify(data.slug || data.name);
  const product = await Product.create({ ...data, slug });
  res.status(201).json(product);
});

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') {
        inQuotes = false;
      } else {
        cell += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (c === "\r") {
      // skip
    } else {
      cell += c;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.trim().length > 0));
}

router.post("/import-csv", requireAdmin, validateBody(csvImportInput), async (req, res) => {
  const rows = parseCsv(req.body.csv);
  if (rows.length < 2) {
    return res.status(400).json({ error: "CSV must include a header row and at least one product" });
  }
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const required = ["name", "price"];
  for (const r of required) {
    if (!header.includes(r)) {
      return res.status(400).json({ error: `Missing required column: ${r}` });
    }
  }
  const idxOf = (key) => header.indexOf(key);
  const cats = await Category.find().select("name slug");
  const catBySlug = new Map(cats.map((c) => [c.slug, c]));
  const catByName = new Map(cats.map((c) => [c.name.toLowerCase(), c]));

  const created = [];
  const errors = [];
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const get = (key) => {
      const i = idxOf(key);
      return i >= 0 ? (row[i] || "").trim() : "";
    };
    try {
      const name = get("name");
      const priceRaw = get("price");
      if (!name || !priceRaw) {
        errors.push({ row: r + 1, error: "Missing name or price" });
        continue;
      }
      const price = Number(priceRaw);
      if (Number.isNaN(price) || price < 0) {
        errors.push({ row: r + 1, error: "Invalid price" });
        continue;
      }
      const slug = slugify(get("slug") || name);
      const sizes = get("sizes")
        .split("|")
        .map((s) => s.trim())
        .filter(Boolean);
      const colors = get("colors")
        .split("|")
        .map((s) => s.trim())
        .filter(Boolean);
      const tags = get("tags")
        .split("|")
        .map((s) => s.trim())
        .filter(Boolean);
      const stock = Number(get("stock") || 0) || 0;
      const oldPriceRaw = get("oldprice");
      const oldPrice = oldPriceRaw ? Number(oldPriceRaw) : null;
      const images = get("images")
        .split("|")
        .map((s) => s.trim())
        .filter(Boolean);
      if (!images.every((image) => isSafeHttpUrl(image, { allowRelative: true }))) {
        errors.push({ row: r + 1, error: "Images must be relative paths or HTTPS URLs" });
        continue;
      }

      let category = null;
      const catRaw = get("category");
      if (catRaw) {
        const found =
          catBySlug.get(slugify(catRaw)) || catByName.get(catRaw.toLowerCase());
        if (found) category = found._id;
      }

      const description = get("description");
      const isFeatured = ["1", "true", "yes"].includes(get("featured").toLowerCase());
      const isNew = ["1", "true", "yes"].includes(get("new").toLowerCase());

      const product = await Product.create({
        name,
        slug,
        description,
        price,
        oldPrice,
        category,
        images,
        sizes,
        colors,
        stock,
        tags,
        isAvailable: true,
        isFeatured,
        isNew,
      });
      created.push({ id: product._id, name, slug });
    } catch (err) {
      errors.push({ row: r + 1, error: err.message });
    }
  }
  res.json({ created: created.length, errors, items: created });
});

router.put("/:id", requireAdmin, validateObjectIdParam(), validateBody(productInput.partial()), async (req, res) => {
  const update = { ...req.body };
  if (update.name && !update.slug) update.slug = slugify(update.name);
  if (update.slug) update.slug = slugify(update.slug);
  const product = await Product.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!product) return res.status(404).json({ error: "Not found" });
  res.json(product);
});

router.delete("/:id", requireAdmin, validateObjectIdParam(), async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ error: "Not found" });
  res.json({ ok: true });
});

export default router;
