import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { NewsletterSubscriber } from "../models/NewsletterSubscriber.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();

const newsletterLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
});

const subscribeInput = z.object({
  email: z.string().trim().email().max(254),
});

router.post("/", newsletterLimiter, validateBody(subscribeInput), async (req, res) => {
  const email = req.body.email.toLowerCase();
  await NewsletterSubscriber.updateOne(
    { email },
    { $setOnInsert: { email } },
    { upsert: true },
  );
  res.status(201).json({ ok: true });
});

export default router;
