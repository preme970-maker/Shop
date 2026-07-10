import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, "../..");
const workspaceRoot = path.resolve(backendRoot, "..");

// Local Atlas credentials are intentionally outside backend/ and ignored by Git.
// Load them first so a normal local .env cannot accidentally replace the cloud URI.
dotenv.config({ path: path.join(workspaceRoot, "atlas-credentials.env") });
dotenv.config({ path: path.join(backendRoot, ".env") });
