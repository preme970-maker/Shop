import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { Order, ORDER_STATUSES } from "../models/Order.js";
import { Product } from "../models/Product.js";
import { Settings } from "../models/Settings.js";
import { Coupon } from "../models/Coupon.js";
import { Customer } from "../models/Customer.js";
import { requireAdmin, optionalCustomer } from "../middleware/auth.js";
import { validateBody, validateObjectIdParam } from "../middleware/validate.js";
import { geocodeAddress, haversineKm } from "../utils/geo.js";
import { sendMail, renderOrderEmail, isEmailConfigured } from "../utils/email.js";
import { normalizeTunisiaCity, normalizeTunisiaCityList } from "../data/tunisiaCities.js";
import { clampInteger, escapeRegex } from "../utils/security.js";

const router = Router();
const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid product id");

const checkoutLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
});

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

async function rollbackStockChanges(changes) {
  for (const change of [...changes].reverse()) {
    if (change.type === "variant") {
      await Product.updateOne(
        {
          _id: change.productId,
          "variants.size": change.size,
          "variants.color": change.color,
        },
        { $inc: { "variants.$.stock": change.qty } },
      );
    } else {
      await Product.updateOne({ _id: change.productId }, { $inc: { stock: change.qty } });
    }
  }
}

async function applyStockChanges(changes) {
  const applied = [];
  for (const change of changes) {
    const result =
      change.type === "variant"
        ? await Product.updateOne(
            {
              _id: change.productId,
              isAvailable: true,
              variants: {
                $elemMatch: {
                  size: change.size,
                  color: change.color,
                  stock: { $gte: change.qty },
                },
              },
            },
            { $inc: { "variants.$.stock": -change.qty } },
          )
        : await Product.updateOne(
            { _id: change.productId, isAvailable: true, stock: { $gte: change.qty } },
            { $inc: { stock: -change.qty } },
          );

    if (result.modifiedCount !== 1) {
      await rollbackStockChanges(applied);
      throw httpError(400, `Not enough stock for "${change.name}"`);
    }
    applied.push(change);
  }
  return applied;
}

const checkoutInput = z.object({
  customerName: z.string().trim().min(1).max(120),
  customerEmail: z.string().trim().email().optional().or(z.literal("")).default(""),
  phone: z
    .string()
    .trim()
    .min(8, "Phone must be at least 8 digits")
    .max(30)
    .refine((p) => /^[\d\s\-+()]{8,}$/.test(p), "Invalid phone number format"),
  deliveryType: z.enum(["delivery", "pickup"]),
  address: z.string().trim().max(300).optional().default(""),
  city: z
    .string()
    .trim()
    .max(80)
    .optional()
    .default("")
    .transform((value, ctx) => {
      if (!value) return "";
      const city = normalizeTunisiaCity(value);
      if (!city) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Please choose a Tunisian city",
        });
        return z.NEVER;
      }
      return city;
    }),
  notes: z.string().trim().max(1000).optional().default(""),
  couponCode: z.string().trim().max(40).optional().default(""),
  items: z
    .array(
      z.object({
        productId: objectId,
        size: z.string().trim().max(30).optional().default(""),
        color: z.string().trim().max(40).optional().default(""),
        qty: z.number().int().positive().max(99),
      }),
    )
    .min(1),
});

router.post("/", checkoutLimiter, optionalCustomer, validateBody(checkoutInput), async (req, res) => {
  const settings = await Settings.getSingleton();
  const {
    customerName,
    customerEmail,
    phone,
    deliveryType,
    address,
    city,
    notes,
    items,
    couponCode,
  } = req.body;

  if (deliveryType === "delivery" && !settings.deliveryEnabled) {
    return res.status(400).json({ error: "Delivery is currently disabled" });
  }
  if (deliveryType === "pickup" && !settings.pickupEnabled) {
    return res.status(400).json({ error: "Pickup is currently disabled" });
  }

  const geo = { lat: null, lng: null, distanceKm: null };

  if (deliveryType === "delivery") {
    if (!address || !city) {
      return res.status(400).json({ error: "Address and city are required for delivery" });
    }
    const allowedAreas = normalizeTunisiaCityList(settings.deliveryAreas || []);
    if (allowedAreas.length > 0 && !allowedAreas.includes(city)) {
      return res.status(400).json({
        error: "Delivery is not available to this area. Please choose pickup.",
      });
    }
    if (settings.useDistanceCheck && settings.storeLat != null && settings.storeLng != null) {
      const located = await geocodeAddress(`${address}, ${city}, Tunisia`);
      if (!located) {
        return res.status(400).json({
          error:
            "We could not locate this address. Try a more specific address or pick a known area.",
        });
      }
      const distanceKm = haversineKm(
        { lat: settings.storeLat, lng: settings.storeLng },
        located,
      );
      if (distanceKm > settings.deliveryRadiusKm) {
        return res.status(400).json({
          error: `Address is ~${distanceKm.toFixed(1)} km from the store, beyond our ${settings.deliveryRadiusKm} km delivery zone. Please choose pickup.`,
        });
      }
      geo.lat = located.lat;
      geo.lng = located.lng;
      geo.distanceKm = Math.round(distanceKm * 100) / 100;
    }
  }

  const productDocs = await Product.find({
    _id: { $in: items.map((i) => i.productId) },
  });
  const productMap = new Map(productDocs.map((p) => [p._id.toString(), p]));

  const orderItems = [];
  const stockChanges = [];
  for (const item of items) {
    const product = productMap.get(item.productId);
    if (!product) {
      return res.status(400).json({ error: `Product not found: ${item.productId}` });
    }
    if (!product.isAvailable) {
      return res.status(400).json({ error: `"${product.name}" is not available` });
    }
    if (item.size && product.sizes.length > 0 && !product.sizes.includes(item.size)) {
      return res.status(400).json({ error: `Invalid size for "${product.name}"` });
    }
    if (item.color && product.colors.length > 0 && !product.colors.includes(item.color)) {
      return res.status(400).json({ error: `Invalid color for "${product.name}"` });
    }

    const usesVariants = product.variants && product.variants.length > 0;
    if (usesVariants) {
      const variant = product.findVariant(item.size, item.color);
      if (!variant) {
        return res.status(400).json({
          error: `"${product.name}" does not come in ${item.size || "-"} / ${item.color || "-"}`,
        });
      }
      if (variant.stock < item.qty) {
        return res.status(400).json({
          error: `Not enough stock for "${product.name}" in ${item.size || "-"} / ${item.color || "-"}`,
        });
      }
      stockChanges.push({
        type: "variant",
        productId: product._id,
        name: product.name,
        size: item.size,
        color: item.color,
        qty: item.qty,
      });
    } else if (product.stock < item.qty) {
      return res.status(400).json({ error: `Not enough stock for "${product.name}"` });
    } else {
      stockChanges.push({
        type: "product",
        productId: product._id,
        name: product.name,
        qty: item.qty,
      });
    }

    orderItems.push({
      product: product._id,
      name: product.name,
      price: product.price,
      size: item.size || "",
      color: item.color || "",
      qty: item.qty,
      image: product.images[0] || "",
      variantManaged: usesVariants,
    });
  }

  const subtotal = orderItems.reduce((sum, i) => sum + i.price * i.qty, 0);
  const deliveryFee = deliveryType === "delivery" ? settings.deliveryFee : 0;

  let discount = 0;
  let appliedCode = "";
  let coupon = null;
  if (couponCode) {
    coupon = await Coupon.findOne({ code: couponCode.toUpperCase() });
    if (!coupon) return res.status(400).json({ error: "Invalid coupon code" });
    const usable = coupon.isUsable(subtotal);
    if (!usable.ok) return res.status(400).json({ error: usable.reason });
    discount = coupon.computeDiscount(subtotal);
    appliedCode = coupon.code;
  }

  const total = Math.max(0, subtotal - discount + deliveryFee);

  let customerId = null;
  let resolvedEmail = customerEmail || "";
  if (req.customer) {
    customerId = req.customer.id;
    const dbCustomer = await Customer.findById(req.customer.id);
    if (dbCustomer) {
      resolvedEmail = resolvedEmail || dbCustomer.email;
    }
  }

  let appliedStock = [];
  let consumedCoupon = null;
  let order = null;
  try {
    appliedStock = await applyStockChanges(stockChanges);
    if (coupon) {
      const now = new Date();
      consumedCoupon = await Coupon.findOneAndUpdate(
        {
          _id: coupon._id,
          isActive: true,
          $and: [
            { $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] },
            {
              $or: [
                { maxUses: null },
                { $expr: { $lt: ["$usedCount", "$maxUses"] } },
              ],
            },
          ],
        },
        { $inc: { usedCount: 1 } },
        { new: true },
      );
      if (!consumedCoupon) {
        throw httpError(400, "Coupon is no longer available");
      }
    }

    order = await Order.create({
      customer: customerId,
      customerName,
      customerEmail: resolvedEmail,
      phone,
      deliveryType,
      address,
      city,
      notes,
      paymentMethod: deliveryType === "delivery" ? "cash_on_delivery" : "cash_on_pickup",
      items: orderItems,
      subtotal,
      deliveryFee,
      discount,
      couponCode: appliedCode,
      total,
      geo,
      activity: [{ kind: "order_placed", message: "Order placed" }],
      status: "new",
    });
  } catch (err) {
    if (!order) {
      await rollbackStockChanges(appliedStock);
      if (consumedCoupon) {
        await Coupon.updateOne({ _id: consumedCoupon._id, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } }).catch(() => {});
      }
    }
    throw err;
  }

  if (resolvedEmail && isEmailConfigured()) {
    const { subject, text } = renderOrderEmail(order, settings);
    sendMail({ to: resolvedEmail, subject, text }).catch(() => {});
  }
  if (settings.notifyEmail && isEmailConfigured()) {
    const text = `New order #${order._id} - ${order.customerName} (${order.phone}) - total ${order.total.toFixed(2)}`;
    sendMail({
      to: settings.notifyEmail,
      subject: `New order ${order._id}`,
      text,
    }).catch(() => {});
  }

  res.status(201).json({
    id: order._id,
    status: order.status,
    total: order.total,
    deliveryFee: order.deliveryFee,
    subtotal: order.subtotal,
    discount: order.discount,
    couponCode: order.couponCode,
  });
});

router.get("/", requireAdmin, async (req, res) => {
  const { status, q, page = 1, limit = 50 } = req.query;
  const pageNum = clampInteger(page, { min: 1, max: 10_000, fallback: 1 });
  const limitNum = clampInteger(limit, { min: 1, max: 100, fallback: 50 });
  const skip = (pageNum - 1) * limitNum;
  const filter = {};
  if (status) filter.status = String(status);
  if (q) {
    const re = new RegExp(escapeRegex(String(q).trim().slice(0, 80)), "i");
    filter.$or = [{ customerName: re }, { phone: re }, { customerEmail: re }];
  }

  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    Order.countDocuments(filter),
  ]);

  res.json({
    items,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  });
});

router.get("/:id", requireAdmin, validateObjectIdParam(), async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ error: "Not found" });
  res.json(order);
});

const statusInput = z.object({
  status: z.enum(ORDER_STATUSES),
});

router.patch("/:id/status", requireAdmin, validateObjectIdParam(), validateBody(statusInput), async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ error: "Not found" });
  const previousStatus = order.status;
  order.status = req.body.status;
  order.activity.push({
    kind: "status_change",
    by: req.admin.username,
    message: `${previousStatus} -> ${req.body.status}`,
  });
  await order.save();

  if (req.body.status === "cancelled" && previousStatus !== "cancelled") {
    for (const item of order.items) {
      if (item.variantManaged) {
        await Product.updateOne(
          { _id: item.product, "variants.size": item.size, "variants.color": item.color },
          { $inc: { "variants.$.stock": item.qty } },
        );
      } else {
        await Product.updateOne({ _id: item.product }, { $inc: { stock: item.qty } });
        if (item.size || item.color) {
          await Product.updateOne(
            { _id: item.product, "variants.size": item.size, "variants.color": item.color },
            { $inc: { "variants.$.stock": item.qty } },
          );
        }
      }
    }
  }
  res.json(order);
});

const notesInput = z.object({ adminNotes: z.string().max(2000) });

router.patch("/:id/notes", requireAdmin, validateObjectIdParam(), validateBody(notesInput), async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ error: "Not found" });
  order.adminNotes = req.body.adminNotes;
  order.activity.push({
    kind: "notes_update",
    by: req.admin.username,
    message: "Updated admin notes",
  });
  await order.save();
  res.json(order);
});

export default router;
