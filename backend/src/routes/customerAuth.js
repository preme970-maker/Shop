import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { Customer } from "../models/Customer.js";
import { Order } from "../models/Order.js";
import { validateBody } from "../middleware/validate.js";
import { requireCustomer } from "../middleware/auth.js";
import { normalizeTunisiaCity } from "../data/tunisiaCities.js";
import { JWT_ALGORITHM, JWT_ISSUER } from "../utils/security.js";

const router = Router();

const registerSchema = z.object({
  email: z.string().trim().email("Invalid email address").max(254),
  password: z
    .string()
    .min(12, "Password must be at least 12 characters")
    .max(72, "Password must be at most 72 characters"),
  name: z.string().trim().min(1, "Name is required").max(120),
  phone: z
    .string()
    .optional()
    .default("")
    .refine((p) => !p || /^[\d\s\-+()]{8,}$/.test(p), "Invalid phone number (minimum 8 digits)"),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(72),
});

const profileSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(300).optional(),
  city: z
    .string()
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
    })
    .optional(),
});

function signCustomer(customer) {
  return jwt.sign(
    { sub: customer._id.toString(), email: customer.email, role: "customer" },
    process.env.JWT_SECRET,
    {
      algorithm: JWT_ALGORITHM,
      audience: "customer",
      expiresIn: "30d",
      issuer: JWT_ISSUER,
    },
  );
}

function publicProfile(c) {
  return {
    id: c._id,
    email: c.email,
    name: c.name,
    phone: c.phone || "",
    address: c.address || "",
    city: c.city || "",
    createdAt: c.createdAt,
  };
}

router.post("/register", validateBody(registerSchema), async (req, res) => {
  const email = req.body.email.toLowerCase();
  const exists = await Customer.findOne({ email });
  if (exists) return res.status(400).json({ error: "Email already registered" });
  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const customer = await Customer.create({
    email,
    passwordHash,
    name: req.body.name,
    phone: req.body.phone || "",
  });
  const token = signCustomer(customer);
  res.status(201).json({ token, customer: publicProfile(customer) });
});

router.post("/login", validateBody(loginSchema), async (req, res) => {
  const email = req.body.email.toLowerCase();
  const customer = await Customer.findOne({ email });
  if (!customer) return res.status(401).json({ error: "Invalid credentials" });
  const ok = await bcrypt.compare(req.body.password, customer.passwordHash);
  if (!ok) return res.status(401).json({ error: "Invalid credentials" });
  const token = signCustomer(customer);
  res.json({ token, customer: publicProfile(customer) });
});

router.get("/me", requireCustomer, async (req, res) => {
  const customer = await Customer.findById(req.customer.id);
  if (!customer) return res.status(404).json({ error: "Not found" });
  res.json({ customer: publicProfile(customer) });
});

router.put("/me", requireCustomer, validateBody(profileSchema), async (req, res) => {
  const customer = await Customer.findById(req.customer.id);
  if (!customer) return res.status(404).json({ error: "Not found" });
  for (const key of ["name", "phone", "address", "city"]) {
    if (req.body[key] != null) customer[key] = req.body[key];
  }
  await customer.save();
  res.json({ customer: publicProfile(customer) });
});

router.get("/me/orders", requireCustomer, async (req, res) => {
  const orders = await Order.find({ customer: req.customer.id })
    .sort({ createdAt: -1 })
    .limit(100);
  res.json(orders);
});

export default router;
