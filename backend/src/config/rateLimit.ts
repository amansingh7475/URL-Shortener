import rateLimit from "express-rate-limit";
import { env } from "./env";

function createLimiter(max: number, message: string) {
  return rateLimit({
    windowMs: env.rateLimitWindowMs,
    limit: max,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, message },
  });
}

export const authRateLimiter = createLimiter(env.authRateLimitMax, "Too many authentication attempts. Please try again later.");
export const shortenRateLimiter = createLimiter(env.shortenRateLimitMax, "Too many URL creation attempts. Please try again later.");
export const unlockRateLimiter = createLimiter(env.unlockRateLimitMax, "Too many password attempts. Please try again later.");
