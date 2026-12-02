import { Router } from "express";
import { isDatabaseReady } from "../config/database";

const router = Router();

router.get("/", (_request, response) => {
  const databaseReady = isDatabaseReady();
  response.status(databaseReady ? 200 : 503).json({ success: databaseReady, message: databaseReady ? "API is healthy" : "Database unavailable", database: databaseReady ? "connected" : "disconnected", timestamp: new Date().toISOString() });
});

export default router;
