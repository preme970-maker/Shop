import { Router } from "express";
import mongoose from "mongoose";
import { Order } from "../models/Order.js";
import { Product } from "../models/Product.js";
import { Settings } from "../models/Settings.js";
import { requireAdmin } from "../middleware/auth.js";

const router = Router();

router.get("/dashboard", requireAdmin, async (_req, res) => {
  const settings = await Settings.getSingleton();
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const allOrders = await Order.find().select("status total createdAt items").lean();
  const dailyMap = new Map();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    dailyMap.set(key, { date: key, orders: 0, revenue: 0 });
  }
  for (const o of allOrders) {
    if (o.createdAt < since) continue;
    const key = new Date(o.createdAt).toISOString().slice(0, 10);
    if (!dailyMap.has(key)) continue;
    const day = dailyMap.get(key);
    day.orders += 1;
    if (o.status === "delivered") day.revenue += o.total;
  }

  const statusCounts = {};
  for (const o of allOrders) {
    statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
  }

  const topAgg = await Order.aggregate([
    { $match: { status: { $in: ["delivered", "out_for_delivery", "preparing", "confirmed"] } } },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.product",
        name: { $first: "$items.name" },
        qty: { $sum: "$items.qty" },
        revenue: { $sum: { $multiply: ["$items.qty", "$items.price"] } },
      },
    },
    { $sort: { qty: -1 } },
    { $limit: 5 },
  ]);

  const topProducts = topAgg
    .filter((t) => mongoose.isValidObjectId(t._id))
    .map((t) => ({ id: String(t._id), name: t.name, qty: t.qty, revenue: t.revenue }));

  const lowStock = await Product.find({
    isAvailable: true,
    stock: { $lte: settings.lowStockThreshold || 3 },
  })
    .sort({ stock: 1 })
    .limit(10)
    .select("name slug stock images");

  res.json({
    daily: Array.from(dailyMap.values()),
    statusCounts,
    topProducts,
    lowStock,
    totals: {
      orders: allOrders.length,
      revenue: allOrders.filter((o) => o.status === "delivered").reduce((s, o) => s + o.total, 0),
    },
  });
});

export default router;
