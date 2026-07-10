import jwt from "jsonwebtoken";
import { JWT_ALGORITHM, JWT_ISSUER } from "../utils/security.js";

function verifyToken(token, audience) {
  return jwt.verify(token, process.env.JWT_SECRET, {
    algorithms: [JWT_ALGORITHM],
    audience,
    issuer: JWT_ISSUER,
  });
}

export function requireAdmin(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: "Missing token" });
  }
  try {
    const payload = verifyToken(token, "admin");
    if (!payload || payload.role !== "admin") {
      return res.status(403).json({ error: "Forbidden" });
    }
    req.admin = {
      id: payload.sub,
      username: payload.username,
      adminRole: payload.adminRole || "staff",
    };
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
}

export function requireOwner(req, res, next) {
  if (!req.admin || req.admin.adminRole !== "owner") {
    return res.status(403).json({ error: "Owner role required" });
  }
  return next();
}

export function optionalCustomer(req, _res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return next();
  try {
    const payload = verifyToken(token, "customer");
    if (payload && payload.role === "customer") {
      req.customer = { id: payload.sub, email: payload.email };
    }
  } catch {
    /* ignore */
  }
  return next();
}

export function requireCustomer(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: "Missing token" });
  }
  try {
    const payload = verifyToken(token, "customer");
    if (!payload || payload.role !== "customer") {
      return res.status(403).json({ error: "Forbidden" });
    }
    req.customer = { id: payload.sub, email: payload.email };
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
}
