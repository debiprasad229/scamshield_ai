import { APP_NAME } from "@scamshield/shared";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./db/connection.js";

const app = createApp();

void connectDatabase().then((connected) => {
  console.info(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      service: APP_NAME,
      event: connected ? "mongodb_connected" : "mongodb_not_connected",
    }),
  );
});

const server = app.listen(env.PORT, () => {
  console.info(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      service: APP_NAME,
      event: "server_started",
      environment: env.NODE_ENV,
      port: env.PORT,
      apiPrefix: env.API_PREFIX,
    }),
  );
});

function shutdown(signal: string): void {
  console.info(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      service: APP_NAME,
      event: "shutdown_initiated",
      signal,
    }),
  );

  server.close((err) => {
    void disconnectDatabase().finally(() => {
      if (err) {
        console.error("Error during server shutdown:", err.message);
        process.exit(1);
      }
      process.exit(0);
    });
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
