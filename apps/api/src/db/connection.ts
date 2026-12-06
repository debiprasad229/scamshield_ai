import mongoose from "mongoose";
import { env } from "../config/env.js";

let connectionPromise: Promise<typeof mongoose> | null = null;

export function isDatabaseConfigured(): boolean {
  return Boolean(env.MONGODB_URI);
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

/**
 * Connects to MongoDB Atlas via Mongoose, reusing any existing or in-flight
 * connection across dev reloads. Never logs the connection string.
 */
export async function connectDatabase(): Promise<boolean> {
  if (!env.MONGODB_URI) {
    return false;
  }

  if (mongoose.connection.readyState === 1) {
    return true;
  }

  try {
    if (!connectionPromise) {
      connectionPromise = mongoose.connect(env.MONGODB_URI, {
        serverSelectionTimeoutMS: 5000,
        maxPoolSize: 10,
      });
    }

    await connectionPromise;
    return true;
  } catch (error) {
    connectionPromise = null;
    if (env.LOG_LEVEL !== "silent") {
      console.error(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          event: "mongodb_connection_failed",
          message: error instanceof Error ? error.message : "Unknown database error",
        }),
      );
    }
    return false;
  }
}

export async function disconnectDatabase(): Promise<void> {
  connectionPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
