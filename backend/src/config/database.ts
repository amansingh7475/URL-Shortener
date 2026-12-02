import mongoose from "mongoose";
import { env } from "./env";

export async function connectDatabase(): Promise<void> {
  mongoose.connection.on("error", (error) => console.error("MongoDB connection error", error.message));
  mongoose.connection.on("disconnected", () => console.error("MongoDB disconnected"));
  await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: env.mongoServerSelectionTimeoutMs });
  console.log("MongoDB connected");
}

export function isDatabaseReady(): boolean {
  return mongoose.connection.readyState === 1;
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
