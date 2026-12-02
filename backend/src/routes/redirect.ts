import { Router } from "express";
import { env } from "../config/env";
import { Click } from "../models/click";
import { Url } from "../models/url";
import { getClickMetadata } from "../utils/clickMetadata";

const router = Router();

router.get("/:shortCode", async (request, response, next) => {
  try {
    const url = await Url.findOne({ shortCode: request.params.shortCode, isActive: true });

    if (!url) {
      response.status(404).json({ success: false, message: "Short URL not found" });
      return;
    }

    if (url.expiresAt && url.expiresAt.getTime() <= Date.now()) {
      response.status(410).json({ success: false, message: "This short URL has expired" });
      return;
    }

    if (url.isPasswordProtected || url.passwordHash) {
      response.redirect(302, `${env.frontendUrl}/unlock/${encodeURIComponent(url.shortCode)}`);
      return;
    }

    void Click.create({ urlId: url._id, shortCode: url.shortCode, ...getClickMetadata(request) }).catch((error) => {
      console.error("Unable to record click analytics", error);
    });
    response.redirect(302, url.originalUrl);
  } catch (error) {
    next(error);
  }
});

export default router;
