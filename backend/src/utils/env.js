import dotenv from "dotenv";
import dns from "node:dns";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, "../..");
const workspaceRoot = path.resolve(backendRoot, "..");

// Local Atlas credentials are intentionally outside backend/ and ignored by Git.
// Load them first so a normal local .env cannot accidentally replace the cloud URI.
dotenv.config({ path: path.join(workspaceRoot, "atlas-credentials.env") });
dotenv.config({ path: path.join(backendRoot, ".env") });

const mongoDnsServers = (process.env.MONGODB_DNS_SERVERS || "")
  .split(",")
  .map((server) => server.trim())
  .filter(Boolean);

if (mongoDnsServers.length > 0) {
  dns.setServers(mongoDnsServers);
}
