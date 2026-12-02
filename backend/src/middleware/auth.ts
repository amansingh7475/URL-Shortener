import type { RequestHandler } from "express";
import { authCookieName, verifyToken } from "../config/auth";

export const requireAuth: RequestHandler = (request, response, next) => {
  const token = request.cookies?.[authCookieName] as string | undefined;

  if (!token) {
    response.status(401).json({ success: false, message: "Authentication required" });
    return;
  }

  try {
    request.userId = verifyToken(token);
    next();
  } catch {
    response.status(401).json({ success: false, message: "Invalid or expired authentication token" });
  }
};

export const optionalAuth: RequestHandler = (request, _response, next) => {
  const token = request.cookies?.[authCookieName] as string | undefined;
  if (token) {
    try {
      request.userId = verifyToken(token);
    } catch {
      // An invalid optional token should not prevent anonymous URL shortening.
    }
  }
  next();
};
