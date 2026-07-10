import { Router } from "express";
import { z } from "zod";
import { Settings } from "../models/Settings.js";
import { requireAdmin, requireOwner } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { normalizeTunisiaCityList } from "../data/tunisiaCities.js";
import { isSafeHttpUrl } from "../utils/security.js";

const router = Router();

router.get("/", async (_req, res) => {
  const settings = await Settings.getSingleton();
  res.json(settings);
});

const deliveryAreasInput = z
  .array(z.string())
  .superRefine((values, ctx) => {
    for (const [index, value] of values.entries()) {
      if (normalizeTunisiaCityList([value]).length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [index],
          message: "Please choose a Tunisian city",
        });
      }
    }
  })
  .transform((values) => normalizeTunisiaCityList(values));

const text = (max) => z.string().trim().max(max);
const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) => !value || isSafeHttpUrl(value, { allowRelative: true }),
    "Must be empty, a relative path, or an HTTPS URL",
  )
  .optional();
const optionalExternalUrl = z
  .string()
  .trim()
  .refine((value) => !value || isSafeHttpUrl(value), "Must be empty or an HTTPS URL")
  .optional();
const color = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional();

const settingsInput = z.object({
  businessName: text(120).optional(),
  marketTagline: text(180).optional(),
  marketLocation: text(160).optional(),
  marketRadiusMiles: z.number().min(1).max(100).optional(),
  phone: text(40).optional(),
  whatsapp: text(40).optional(),
  address: text(240).optional(),
  heroTitle: text(160).optional(),
  heroSubtitle: text(300).optional(),
  heroImage: optionalUrl,
  communityTitle: text(120).optional(),
  communityText: text(500).optional(),
  newsletterTitle: text(120).optional(),
  newsletterSubtitle: text(300).optional(),
  deliveryAreas: deliveryAreasInput.optional(),
  deliveryFee: z.number().nonnegative().max(100000).optional(),
  deliveryEnabled: z.boolean().optional(),
  pickupEnabled: z.boolean().optional(),
  deliveryNotice: text(500).optional(),
  useDistanceCheck: z.boolean().optional(),
  storeLat: z.number().min(-90).max(90).nullable().optional(),
  storeLng: z.number().min(-180).max(180).nullable().optional(),
  deliveryRadiusKm: z.number().nonnegative().max(500).optional(),
  lowStockThreshold: z.number().int().nonnegative().max(10000).optional(),
  primaryColor: color,
  accentColor: color,
  logoUrl: optionalUrl,
  socialFacebook: optionalExternalUrl,
  socialInstagram: optionalExternalUrl,
  socialTiktok: optionalExternalUrl,
  notifyEmail: z.string().trim().email().or(z.literal("")).optional(),
});

router.put("/", requireAdmin, requireOwner, validateBody(settingsInput), async (req, res) => {
  const settings = await Settings.getSingleton();
  Object.assign(settings, req.body);
  await settings.save();
  res.json(settings);
});

export default router;
