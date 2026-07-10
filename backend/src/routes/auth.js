import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { Admin, ADMIN_ROLES } from "../models/Admin.js";
import { validateBody, validateObjectIdParam } from "../middleware/validate.js";
import { requireAdmin, requireOwner } from "../middleware/auth.js";
import { JWT_ALGORITHM, JWT_ISSUER } from "../utils/security.js";

const router = Router();

const loginSchema = z.object({
  username: z.string().trim().min(1).max(80),
  password: z.string().min(1).max(72),
});

router.post("/login", validateBody(loginSchema), async (req, res) => {
  const { username, password } = req.body;
  const admin = await Admin.findOne({ username: username.toLowerCase() });
  if (!admin) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const ok = await bcrypt.compare(password, admin.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const token = jwt.sign(
    {
      sub: admin._id.toString(),
      username: admin.username,
      role: "admin",
      adminRole: admin.role || "owner",
    },
    process.env.JWT_SECRET,
    {
      algorithm: JWT_ALGORITHM,
      audience: "admin",
      expiresIn: "7d",
      issuer: JWT_ISSUER,
    },
  );
  return res.json({
    token,
    admin: { id: admin._id, username: admin.username, role: admin.role || "owner" },
  });
});

router.get("/me", requireAdmin, (req, res) => {
  res.json({ admin: req.admin });
});

const userSchema = z.object({
  username: z.string().trim().min(2).max(80),
  password: z.string().min(15).max(72),
  role: z.enum(ADMIN_ROLES).optional(),
});
const userUpdateSchema = z.object({
  password: z.string().min(15).max(72).optional(),
  role: z.enum(ADMIN_ROLES).optional(),
});

router.get("/users", requireAdmin, requireOwner, async (_req, res) => {
  const users = await Admin.find().sort({ createdAt: 1 }).select("username role createdAt");
  res.json(users);
});

router.post("/users", requireAdmin, requireOwner, validateBody(userSchema), async (req, res) => {
  const username = req.body.username.toLowerCase();
  const exists = await Admin.findOne({ username });
  if (exists) return res.status(400).json({ error: "Username already taken" });
  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const created = await Admin.create({
    username,
    passwordHash,
    role: req.body.role || "staff",
  });
  res.status(201).json({ id: created._id, username: created.username, role: created.role });
});

router.put(
  "/users/:id",
  requireAdmin,
  requireOwner,
  validateObjectIdParam(),
  validateBody(userUpdateSchema),
  async (req, res) => {
    const target = await Admin.findById(req.params.id);
    if (!target) return res.status(404).json({ error: "Not found" });
    if (req.body.password) {
      target.passwordHash = await bcrypt.hash(req.body.password, 12);
    }
    if (req.body.role) {
      if (target.role === "owner" && req.body.role !== "owner") {
        const owners = await Admin.countDocuments({ role: "owner" });
        if (owners <= 1) {
          return res.status(400).json({ error: "Cannot demote the last owner" });
        }
      }
      target.role = req.body.role;
    }
    await target.save();
    res.json({ id: target._id, username: target.username, role: target.role });
  },
);

router.delete("/users/:id", requireAdmin, requireOwner, validateObjectIdParam(), async (req, res) => {
  if (req.params.id === req.admin.id) {
    return res.status(400).json({ error: "Cannot delete your own account" });
  }
  const target = await Admin.findById(req.params.id);
  if (!target) return res.status(404).json({ error: "Not found" });
  if (target.role === "owner") {
    const owners = await Admin.countDocuments({ role: "owner" });
    if (owners <= 1) {
      return res.status(400).json({ error: "Cannot delete the last owner" });
    }
  }
  await target.deleteOne();
  res.json({ ok: true });
});

export default router;
