import app from "./app";
import { connectDatabase, disconnectDatabase } from "./config/database";
import { env } from "./config/env";
import type { Server } from "node:http";

let httpServer: Server | undefined;
let shuttingDown = false;

async function shutdown(exitCode = 0): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;

  try {
    if (httpServer?.listening) {
      await new Promise<void>((resolve) => httpServer?.close(() => resolve()));
    }
    await disconnectDatabase();
  } catch (error) {
    console.error("Error while shutting down", error);
    exitCode = 1;
  } finally {
    process.exitCode = exitCode;
  }
}

async function startServer(): Promise<void> {
  await connectDatabase();

  httpServer = app.listen(env.port, () => {
    console.log(`API listening on port ${env.port}`);
  });

  httpServer.once("error", async (error: NodeJS.ErrnoException) => {
    if (error.code === "EADDRINUSE") {
      console.error(`Port ${env.port} is already in use. Reuse the existing backend instance or stop only the process listening on port ${env.port}.`);
    } else {
      console.error("HTTP server error", error);
    }
    await shutdown(1);
  });

  process.once("SIGINT", () => void shutdown());
  process.once("SIGTERM", () => void shutdown());
}

void startServer().catch(async (error) => {
  console.error("Unable to start server", error);
  await shutdown(1);
});
