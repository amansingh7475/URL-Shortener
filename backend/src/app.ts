import cors from "cors";
import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import healthRouter from "./routes/health";
import authRouter from "./routes/auth";
import analyticsRouter from "./routes/analytics";
import redirectRouter from "./routes/redirect";
import urlsRouter from "./routes/urls";

const app = express();

app.use(helmet());
app.use(cors({ origin: env.frontendUrl, credentials: true }));
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());
app.use((request, response, next) => {
  if (request.method !== "GET" && request.method !== "HEAD" && request.method !== "OPTIONS") {
    const origin = request.get("origin");
    if (origin && origin !== env.frontendUrl) {
      response.status(403).json({ success: false, message: "Request origin is not allowed" });
      return;
    }
  }
  next();
});
app.use(morgan("dev"));
app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/urls", urlsRouter);
app.use("/", redirectRouter);
app.use((_request, response) => response.status(404).json({ success: false, message: "Route not found" }));
app.use(errorHandler);

export default app;
