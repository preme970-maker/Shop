import "./utils/env.js";
import "express-async-errors";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import mongoose from "mongoose";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import authRoutes from "./routes/auth.js";
import customerAuthRoutes from "./routes/customerAuth.js";
import productRoutes from "./routes/products.js";
import categoryRoutes from "./routes/categories.js";
import orderRoutes from "./routes/orders.js";
import settingsRoutes from "./routes/settings.js";
import couponRoutes from "./routes/coupons.js";
import reviewRoutes from "./routes/reviews.js";
import uploadRoutes from "./routes/uploads.js";
import analyticsRoutes from "./routes/analytics.js";
import newsletterRoutes from "./routes/newsletter.js";
import { Admin } from "./models/Admin.js";
import { Settings } from "./models/Settings.js";
import { UPLOADS_PATH } from "./utils/upload.js";
import { setCacheHeaders, setNoCacheHeaders } from "./middleware/cache.js";
import { isSafeHttpUrl, isWeakSecret } from "./utils/security.js";

const PORT = Number(process.env.PORT) || 4000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/local_clothing_shop";
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";
const NODE_ENV = process.env.NODE_ENV || "development";
const isProduction = NODE_ENV === "production";
const corsOrigins = CORS_ORIGIN.split(",").map((s) => s.trim()).filter(Boolean);
let httpServer;
let isShuttingDown = false;

if (isWeakSecret(process.env.JWT_SECRET)) {
  throw new Error("FATAL: JWT_SECRET must be set to a long random string of at least 32 characters.");
}

if (
  !process.env.ADMIN_PASSWORD ||
  process.env.ADMIN_PASSWORD === "admin123" ||
  process.env.ADMIN_PASSWORD.length < 15
) {
  throw new Error("FATAL: ADMIN_PASSWORD must be a strong non-default value with at least 15 characters.");
}

function isProductionOrigin(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.origin === value;
  } catch {
    return false;
  }
}

if (isProduction) {
  if (corsOrigins.length === 0 || corsOrigins.some((origin) => !isProductionOrigin(origin))) {
    throw new Error("FATAL: CORS_ORIGIN must contain only exact HTTPS production origin(s).");
  }
  if (!isSafeHttpUrl(process.env.PUBLIC_BASE_URL)) {
    throw new Error("FATAL: PUBLIC_BASE_URL must be an HTTPS URL in production.");
  }
}

mongoose.set("strictQuery", true);

export const app = express();
app.disable("x-powered-by");
app.set("trust proxy", isProduction ? 1 : false);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || corsOrigins.includes(origin)) return callback(null, true);
      const err = new Error("Not allowed by CORS");
      err.status = 403;
      return callback(err);
    },
    credentials: false,
  }),
);
app.use(compression());
app.use(express.json({ limit: "1mb" }));
if (!isProduction) app.use(morgan("dev"));

const readLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
});

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

app.get("/api/health", (_req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  const status = databaseConnected ? "ok" : "degraded";
  res.status(databaseConnected ? 200 : 503).json({
    ok: databaseConnected,
    status,
    database: databaseConnected ? "connected" : "disconnected",
  });
});
app.use("/uploads", setCacheHeaders(86400), express.static(UPLOADS_PATH, { maxAge: "1d" }));
app.use("/api/auth", authLimiter, setNoCacheHeaders(), authRoutes);
app.use("/api/customer", authLimiter, setNoCacheHeaders(), customerAuthRoutes);
app.use("/api/products", readLimiter, setCacheHeaders(3600), productRoutes);
app.use("/api/categories", readLimiter, setCacheHeaders(3600), categoryRoutes);
app.use("/api/orders", setNoCacheHeaders(), orderRoutes);
app.use("/api/settings", readLimiter, setCacheHeaders(3600), settingsRoutes);
app.use("/api/coupons", readLimiter, setNoCacheHeaders(), couponRoutes);
app.use("/api/reviews", readLimiter, setCacheHeaders(600), reviewRoutes);
app.use("/api/uploads", uploadLimiter, setNoCacheHeaders(), uploadRoutes);
app.use("/api/analytics", setNoCacheHeaders(), analyticsRoutes);
app.use("/api/newsletter", setNoCacheHeaders(), newsletterRoutes);

app.use((err, _req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.code === "LIMIT_FILE_SIZE" ? 413 : err.status || 500;
  const message =
    err.code === "LIMIT_FILE_SIZE"
      ? "Image upload must be 5 MB or smaller"
      : err.message || "Internal server error";
  const publicMessage = status >= 500 ? "Internal server error" : message;

  // Log errors properly
  if (status >= 500) {
    console.error(`[error] ${status} ${message}`, err);
  } else if (status >= 400) {
    console.warn(`[warn] ${status} ${message}`);
  }

  // Send structured error response
  res.status(status).json({
    error: publicMessage,
    status: status,
    // Only include details in development
    ...(NODE_ENV === "development" && { details: err.stack }),
  });
});

async function ensureBootstrap() {
  await Settings.getSingleton();
  const username = (process.env.ADMIN_USERNAME || "admin").toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const existing = await Admin.findOne({ username });
  if (!existing) {
    const passwordHash = await bcrypt.hash(password, 12);
    await Admin.create({ username, passwordHash, role: "owner" });
    console.log(`[bootstrap] Created default owner "${username}"`);
  } else if (!existing.role) {
    existing.role = "owner";
    await existing.save();
  }
  const ownerCount = await Admin.countDocuments({ role: "owner" });
  if (ownerCount === 0) {
    await Admin.updateOne({ username }, { $set: { role: "owner" } });
  }
}

async function start() {
  await mongoose.connect(MONGODB_URI);
  console.log(`[db] Connected to ${MONGODB_URI}`);
  await ensureBootstrap();
  httpServer = app.listen(PORT, () => console.log(`[api] Listening on port ${PORT}`));
}

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`[api] Received ${signal}; shutting down`);

  const forceExit = setTimeout(() => process.exit(1), 10_000);
  forceExit.unref();

  try {
    if (httpServer) {
      await new Promise((resolve, reject) => {
        httpServer.close((err) => (err ? reject(err) : resolve()));
      });
    }
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("Failed during graceful shutdown", err);
    process.exit(1);
  }
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

start().catch((err) => {
  console.error("Failed to start server", err);
  process.exit(1);
});
