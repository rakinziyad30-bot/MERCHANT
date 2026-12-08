import "dotenv/config";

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

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 3000,
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  dbHost: process.env.DB_HOST || "localhost",
  dbPort: Number(process.env.DB_PORT) || 3306,
  dbUser: process.env.DB_USER || "root",
  dbPassword: process.env.DB_PASSWORD || "",
  dbName: process.env.DB_NAME || process.env.DB_MERCHANT || "merchant_db",
  jwtSecret: resolveJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
};
