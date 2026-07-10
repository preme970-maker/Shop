import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import { upload, persistUpload, isCloudinaryConfigured } from "../utils/upload.js";

const router = Router();

router.post("/", requireAdmin, upload.single("image"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const publicBaseUrl =
    process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get("host")}`;
  const result = await persistUpload(req.file, { publicBaseUrl });
  res.status(201).json(result);
});

router.get("/status", requireAdmin, (_req, res) => {
  res.json({ cloudinary: isCloudinaryConfigured() });
});

export default router;
