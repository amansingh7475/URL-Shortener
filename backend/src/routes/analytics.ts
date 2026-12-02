import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth } from "../middleware/auth";
import { Click } from "../models/click";
import { Url } from "../models/url";

const router = Router();
const allowedDays = new Set([7, 30, 90]);
type BreakdownItem = { _id: string; count: number };
type DailyItem = { _id: string; clicks: number };
type AnalyticsFacets = { totalClicks: Array<{ total: number }>; dailyClicks: DailyItem[]; devices: BreakdownItem[]; browsers: BreakdownItem[]; referrers: BreakdownItem[]; countries: BreakdownItem[] };

function getDateRange(value: unknown): { days: number; startDate: Date } | null {
  const days = Number.parseInt(String(value ?? "30"), 10);
  if (!allowedDays.has(days)) return null;
  const startDate = new Date();
  startDate.setUTCHours(0, 0, 0, 0);
  startDate.setUTCDate(startDate.getUTCDate() - days + 1);
  return { days, startDate };
}

function ownerMatch(userId: string) {
  return { $match: { "url.userId": new mongoose.Types.ObjectId(userId) } };
}

function baseStages(userId: string, startDate: Date, urlId?: mongoose.Types.ObjectId) {
  return [
    { $match: { ...(urlId ? { urlId } : {}), clickedAt: { $gte: startDate } } },
    { $lookup: { from: "urls", localField: "urlId", foreignField: "_id", as: "url" } },
    { $unwind: "$url" },
    ownerMatch(userId),
  ];
}

router.get("/overview", requireAuth, async (request, response, next) => {
  const dateRange = getDateRange(request.query.days);
  if (!dateRange) {
    response.status(400).json({ success: false, message: "days must be one of 7, 30, or 90" });
    return;
  }

  try {
    const userId = request.userId as string;
    const [totalUrls, totalClicks, dailyClicks, devices, browsers, referrers, countries, topUrls] = await Promise.all([
      Url.countDocuments({ userId }),
      Click.aggregate([...baseStages(userId, dateRange.startDate), { $count: "total" }]),
      Click.aggregate([...baseStages(userId, dateRange.startDate), { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$clickedAt" } }, clicks: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      Click.aggregate([...baseStages(userId, dateRange.startDate), { $group: { _id: "$deviceType", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Click.aggregate([...baseStages(userId, dateRange.startDate), { $group: { _id: "$browser", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Click.aggregate([...baseStages(userId, dateRange.startDate), { $group: { _id: "$referrer", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 20 }]),
      Click.aggregate([...baseStages(userId, dateRange.startDate), { $match: { country: { $exists: true, $nin: [null, ""] } } }, { $group: { _id: "$country", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 20 }]),
      Click.aggregate([...baseStages(userId, dateRange.startDate), { $group: { _id: "$urlId", clicks: { $sum: 1 } } }, { $sort: { clicks: -1 } }, { $limit: 5 }, { $lookup: { from: "urls", localField: "_id", foreignField: "_id", as: "url" } }, { $unwind: "$url" }, { $project: { _id: 0, urlId: "$_id", clicks: 1, originalUrl: "$url.originalUrl", shortCode: "$url.shortCode", shortUrl: "$url.shortUrl" } }]),
    ]);

    response.json({
      success: true,
      data: {
        days: dateRange.days,
        totalUrls,
        totalClicks: totalClicks[0]?.total ?? 0,
        dailyClicks: dailyClicks.map((item) => ({ date: item._id, clicks: item.clicks })),
        devices: devices.map((item) => ({ name: item._id, count: item.count })),
        browsers: browsers.map((item) => ({ name: item._id, count: item.count })),
        referrers: referrers.map((item) => ({ name: item._id, count: item.count })),
        countries: countries.map((item) => ({ name: item._id, count: item.count })),
        topUrls,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get("/urls/:urlId", requireAuth, async (request, response, next) => {
  const urlId = request.params.urlId;
  const dateRange = getDateRange(request.query.days);
  if (!dateRange) {
    response.status(400).json({ success: false, message: "days must be one of 7, 30, or 90" });
    return;
  }
  if (typeof urlId !== "string" || !mongoose.isValidObjectId(urlId)) {
    response.status(400).json({ success: false, message: "Invalid URL ID" });
    return;
  }

  try {
    const url = await Url.findOne({ _id: urlId, userId: request.userId }).select("originalUrl shortCode shortUrl");
    if (!url) {
      response.status(404).json({ success: false, message: "URL not found" });
      return;
    }

    const facets = await Click.aggregate<AnalyticsFacets>([
      ...baseStages(request.userId as string, dateRange.startDate, new mongoose.Types.ObjectId(urlId)),
      { $facet: {
        totalClicks: [{ $count: "total" }],
        dailyClicks: [{ $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$clickedAt" } }, clicks: { $sum: 1 } } }, { $sort: { _id: 1 } }],
        devices: [{ $group: { _id: "$deviceType", count: { $sum: 1 } } }, { $sort: { count: -1 } }],
        browsers: [{ $group: { _id: "$browser", count: { $sum: 1 } } }, { $sort: { count: -1 } }],
        referrers: [{ $group: { _id: "$referrer", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 20 }],
        countries: [{ $match: { country: { $exists: true, $nin: [null, ""] } } }, { $group: { _id: "$country", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 20 }],
      } },
    ]);
    const { totalClicks = [], dailyClicks = [], devices = [], browsers = [], referrers = [], countries = [] } = facets[0] ?? {};

    response.json({
      success: true,
      data: {
        url,
        days: dateRange.days,
        totalClicks: totalClicks[0]?.total ?? 0,
        dailyClicks: dailyClicks.map((item) => ({ date: item._id, clicks: item.clicks })),
        devices: devices.map((item) => ({ name: item._id, count: item.count })),
        browsers: browsers.map((item) => ({ name: item._id, count: item.count })),
        referrers: referrers.map((item) => ({ name: item._id, count: item.count })),
        countries: countries.map((item) => ({ name: item._id, count: item.count })),
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
