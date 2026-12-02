import dotenv from "dotenv";

dotenv.config();

if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET must be configured in production");
}
if (process.env.NODE_ENV === "production" && !process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI must be configured in production");
}

export const env = {
  port: Number(process.env.PORT ?? 5000),
  mongodbUri: process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/url-shortener",
  frontendUrl: process.env.FRONTEND_URL ?? "http://localhost:3000",
  backendUrl: process.env.BACKEND_URL ?? "http://localhost:5000",
  jwtSecret: process.env.JWT_SECRET ?? "development-only-change-me",
  nodeEnv: process.env.NODE_ENV ?? "development",
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS ?? 900000),
  authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX ?? 10),
  shortenRateLimitMax: Number(process.env.SHORTEN_RATE_LIMIT_MAX ?? 30),
  unlockRateLimitMax: Number(process.env.UNLOCK_RATE_LIMIT_MAX ?? 10),
  mongoServerSelectionTimeoutMs: Number(process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS ?? 5000),
};
