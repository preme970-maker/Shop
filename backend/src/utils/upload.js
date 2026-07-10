import fs from "node:fs";
import fsPromises from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { fileTypeFromBuffer } from "file-type";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = path.resolve(__dirname, "../../uploads");
const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_PIXELS = 18_000_000;

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

function badUpload(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

function safeFilename(extension = ".webp") {
  return `${randomUUID()}${extension}`;
}

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(badUpload("Only JPG, PNG, and WebP image uploads are allowed"));
    }
    cb(null, true);
  },
});

export const UPLOADS_PATH = UPLOAD_DIR;

export function isCloudinaryConfigured() {
  return !!process.env.CLOUDINARY_URL;
}

if (isCloudinaryConfigured()) {
  // The SDK auto-configures from CLOUDINARY_URL.
  cloudinary.config({ secure: true });
}

export async function persistUpload(file, { publicBaseUrl }) {
  if (!file?.buffer) throw badUpload("No file uploaded");
  const type = await fileTypeFromBuffer(file.buffer);
  if (!type || !ALLOWED_MIME_TYPES.has(type.mime)) {
    throw badUpload("Uploaded file content is not a supported image");
  }

  const pipeline = sharp(file.buffer, {
    limitInputPixels: MAX_IMAGE_PIXELS,
  }).rotate();
  const metadata = await pipeline.metadata();
  if (!metadata.width || !metadata.height) {
    throw badUpload("Uploaded image could not be read");
  }

  const sanitized = await pipeline
    .resize({ width: 1800, height: 2400, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 86 })
    .toBuffer();

  const filename = safeFilename(".webp");
  if (isCloudinaryConfigured()) {
    try {
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: "local-clothing-shop",
            resource_type: "image",
            format: "webp",
          },
          (err, uploadResult) => {
            if (err) reject(err);
            else resolve(uploadResult);
          },
        );
        stream.end(sanitized);
      });
      return { url: result.secure_url, provider: "cloudinary", publicId: result.public_id };
    } catch (err) {
      console.warn("[upload] Cloudinary upload failed, falling back to local:", err.message);
    }
  }
  const fullPath = path.join(UPLOAD_DIR, filename);
  await fsPromises.writeFile(fullPath, sanitized, { flag: "wx", mode: 0o644 });
  const url = `${publicBaseUrl.replace(/\/$/, "")}/uploads/${filename}`;
  return { url, provider: "local", width: metadata.width, height: metadata.height };
}
