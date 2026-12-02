import type { CookieOptions, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "./env";

export const authCookieName = "url_shortener_token";
const tokenLifetimeMs = 7 * 24 * 60 * 60 * 1000;

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.nodeEnv === "production",
  sameSite: "lax",
  maxAge: tokenLifetimeMs,
  path: "/",
};

export function createToken(userId: string): string {
  return jwt.sign({ userId }, env.jwtSecret, { expiresIn: "7d" });
}

export function setAuthCookie(response: Response, token: string): void {
  response.cookie(authCookieName, token, cookieOptions);
}

export function clearAuthCookie(response: Response): void {
  response.clearCookie(authCookieName, { ...cookieOptions, maxAge: undefined });
}

export function verifyToken(token: string): string {
  const payload = jwt.verify(token, env.jwtSecret);
  if (typeof payload !== "object" || !payload.userId || typeof payload.userId !== "string") {
    throw new Error("Invalid token payload");
  }
  return payload.userId;
}
