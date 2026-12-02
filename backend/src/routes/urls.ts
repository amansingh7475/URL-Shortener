import { Router } from "express";
import { customAlphabet } from "nanoid";
import { env } from "../config/env";
import { optionalAuth, requireAuth } from "../middleware/auth";
import { Url } from "../models/url";
import mongoose from "mongoose";

const router = Router();
const createShortCode = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ", 6);
const maxAttempts = 5;

function isValidUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

router.post("/shorten", optionalAuth, async (request, response, next) => {
  const { originalUrl } = request.body as { originalUrl?: unknown };

  if (typeof originalUrl !== "string" || !isValidUrl(originalUrl.trim())) {
    response.status(400).json({ success: false, message: "Please provide a valid HTTP or HTTPS URL" });
    return;
  }

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      const shortCode = createShortCode();
      const url = await Url.create({
        originalUrl: originalUrl.trim(),
        shortCode,
        shortUrl: `${env.backendUrl}/${shortCode}`,
        userId: request.userId ?? null,
      });

      response.status(201).json({
        success: true,
        data: {
          originalUrl: url.originalUrl,
          shortCode: url.shortCode,
          shortUrl: url.shortUrl,
        },
      });
      return;
    } catch (error) {
      if ((error as { code?: number }).code === 11000 && attempt < maxAttempts - 1) {
        continue;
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
      Url.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select("originalUrl shortCode shortUrl createdAt isActive"),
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
