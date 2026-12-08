import "dotenv/config";
import path from "node:path";

const isProduction = process.env.NODE_ENV === "production";

function resolveJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (isProduction) {
    throw new Error("JWT_SECRET environment variable must be set (min 16 chars) in production.");
  }
  console.warn(
    "[MERCHANT] JWT_SECRET is not set in .env; using an ephemeral development secret. Set JWT_SECRET in server/.env for persistent sessions across restarts."
  );
  return "merchant-dev-only-jwt-secret-change-me";
}

function parseClientOrigins(raw: string): string[] {
  return raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

const rawClientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 3000,
  clientOrigin: rawClientOrigin,
  clientOrigins: parseClientOrigins(rawClientOrigin),
  dbHost: process.env.DB_HOST || process.env.MYSQLHOST || "localhost",
  dbPort: Number(process.env.DB_PORT || process.env.MYSQLPORT) || 3306,
  dbUser: process.env.DB_USER || process.env.MYSQLUSER || "root",
  dbPassword: process.env.DB_PASSWORD ?? process.env.MYSQLPASSWORD ?? "",
  dbName:
    process.env.DB_NAME ||
    process.env.DB_MERCHANT ||
    process.env.MYSQLDATABASE ||
    "merchant_db",
  dbSsl: process.env.DB_SSL === "true",
  dbSslRejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false",
  uploadDir: process.env.UPLOAD_DIR?.trim()
    ? path.resolve(process.env.UPLOAD_DIR.trim())
    : path.resolve(process.cwd(), "uploads"),
  jwtSecret: resolveJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
};
