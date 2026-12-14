import { existsSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Loads backend/.env without adding a dotenv dependency.
 * npm scripts run with the backend directory as the working directory.
 */
const envFile = resolve(process.cwd(), ".env");

if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}
