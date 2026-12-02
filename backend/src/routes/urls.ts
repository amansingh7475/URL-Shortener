import bcrypt from "bcryptjs";
import { Router } from "express";
import { customAlphabet } from "nanoid";
import { env } from "../config/env";
import { shortenRateLimiter, unlockRateLimiter } from "../config/rateLimit";
import { optionalAuth, requireAuth } from "../middleware/auth";
import { Click } from "../models/click";
import { Url } from "../models/url";
import { getClickMetadata } from "../utils/clickMetadata";
import mongoose from "mongoose";

const router = Router();
const createShortCode = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ", 6);
const maxAttempts = 5;
const reservedCodes = new Set(["api", "login", "register", "dashboard", "admin", "auth", "health", "urls", "analytics", "unlock"]);

function isValidUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isValidCustomCode(value: string): boolean {
  return /^[A-Za-z0-9_-]{3,32}$/.test(value) && !reservedCodes.has(value.toLowerCase());
}

function getExpiration(value: unknown): Date | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") return undefined;
  const expiration = new Date(value);
  return Number.isNaN(expiration.getTime()) || expiration.getTime() <= Date.now() ? undefined : expiration;
}

router.post("/shorten", shortenRateLimiter, optionalAuth, async (request, response, next) => {
  const { originalUrl, customCode, expiresAt, password } = request.body as { originalUrl?: unknown; customCode?: unknown; expiresAt?: unknown; password?: unknown };

  if (typeof originalUrl !== "string" || !isValidUrl(originalUrl.trim())) {
    response.status(400).json({ success: false, message: "Please provide a valid HTTP or HTTPS URL" });
    return;
  }

  const requestedCode = customCode === undefined || customCode === null || customCode === "" ? null : typeof customCode === "string" ? customCode.trim() : "invalid";
  if (requestedCode === "invalid" || (requestedCode && !isValidCustomCode(requestedCode))) {
    response.status(400).json({ success: false, message: "Custom code must be 3-32 characters using letters, numbers, hyphens or underscores, and cannot be reserved" });
    return;
  }
  const expiration = getExpiration(expiresAt);
  if (expiresAt !== undefined && expiration === undefined) {
    response.status(400).json({ success: false, message: "Expiration must be a valid future date" });
    return;
  }
  if (password !== undefined && (typeof password !== "string" || password.length < 8)) {
    response.status(400).json({ success: false, message: "Protected URL passwords must be at least 8 characters" });
    return;
  }
  try {
    if (requestedCode && await Url.exists({ shortCode: requestedCode })) {
      response.status(409).json({ success: false, message: "That custom code is already in use" });
      return;
    }
  } catch (error) {
    next(error);
    return;
  }

  const passwordHash = typeof password === "string" && password.length > 0 ? await bcrypt.hash(password, 12) : undefined;
  const attempts = requestedCode ? 1 : maxAttempts;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const shortCode = requestedCode ?? createShortCode();
      const url = await Url.create({
        originalUrl: originalUrl.trim(),
        shortCode,
        shortUrl: `${env.backendUrl}/${shortCode}`,
        userId: request.userId ?? null,
        expiresAt: expiration,
        passwordHash,
        isPasswordProtected: Boolean(passwordHash),
      });

      response.status(201).json({
        success: true,
        data: {
          originalUrl: url.originalUrl,
          shortCode: url.shortCode,
          shortUrl: url.shortUrl,
          expiresAt: url.expiresAt,
          isPasswordProtected: url.isPasswordProtected,
        },
      });
      return;
    } catch (error) {
      if ((error as { code?: number }).code === 11000 && !requestedCode && attempt < maxAttempts - 1) {
        continue;
      }
      if ((error as { code?: number }).code === 11000) {
        response.status(409).json({ success: false, message: "That custom code is already in use" });
        return;
      }
      next(error);
      return;
    }
  }
});

router.get("/", requireAuth, async (request, response, next) => {
  const page = Math.max(Number.parseInt(String(request.query.page ?? "1"), 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(String(request.query.limit ?? "10"), 10) || 10, 1), 100);
  const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
  const filter: { userId: string; $or?: Array<Record<string, { $regex: string; $options: string }>> } = { userId: request.userId as string };

  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { originalUrl: { $regex: escapedSearch, $options: "i" } },
      { shortCode: { $regex: escapedSearch, $options: "i" } },
    ];
  }

  try {
    const [urls, total] = await Promise.all([
      Url.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select("originalUrl shortCode shortUrl createdAt isActive expiresAt isPasswordProtected"),
      Url.countDocuments(filter),
    ]);
    response.json({
      success: true,
      data: { urls, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
    });
  } catch (error) {
    next(error);
  }
});

router.post("/:shortCode/unlock", unlockRateLimiter, async (request, response, next) => {
  const { password } = request.body as { password?: unknown };
  if (typeof password !== "string" || password.length === 0) {
    response.status(400).json({ success: false, message: "A password is required" });
    return;
  }

  try {
    const url = await Url.findOne({ shortCode: request.params.shortCode, isActive: true }).select("+passwordHash originalUrl shortCode expiresAt isPasswordProtected");
    if (!url) {
      response.status(404).json({ success: false, message: "Short URL not found" });
      return;
    }
    if (url.expiresAt && url.expiresAt.getTime() <= Date.now()) {
      response.status(410).json({ success: false, message: "This short URL has expired" });
      return;
    }
    if (!url.passwordHash || !await bcrypt.compare(password, url.passwordHash)) {
      response.status(401).json({ success: false, message: "Incorrect password" });
      return;
    }

    void Click.create({ urlId: url._id, shortCode: url.shortCode, ...getClickMetadata(request) }).catch((error) => console.error("Unable to record click analytics", error));
    response.json({ success: true, data: { redirectUrl: url.originalUrl } });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", requireAuth, async (request, response, next) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    response.status(400).json({ success: false, message: "Invalid URL ID" });
    return;
  }

  try {
    const deletedUrl = await Url.findOneAndDelete({ _id: request.params.id, userId: request.userId });
    if (!deletedUrl) {
      response.status(404).json({ success: false, message: "URL not found" });
      return;
    }
    response.json({ success: true, message: "URL deleted successfully" });
  } catch (error) {
    next(error);
  }
});

export default router;
