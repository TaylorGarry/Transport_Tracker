import { app } from "./app";
import mongoose from "mongoose";
import { connectDatabase } from "./config/database";
import { env } from "./config/env";
import { disconnectTaskManagerDB } from "./config/taskManagerDB";
import { startTransportQrExpiryService } from "./services/transportQrExpiryService";
import { recoverPendingTripRouteFinalizations } from "./services/tripRouteFinalizationService";
import type { Server } from "node:http";

let httpServer: Server | undefined;
let qrExpiryTimer: NodeJS.Timeout | undefined;
let shuttingDown = false;

const shutdown = (signal: NodeJS.Signals) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[shutdown] Received ${signal}; stopping HTTP server and background work.`);
  if (qrExpiryTimer) clearInterval(qrExpiryTimer);
  const forceClose = setTimeout(() => {
    httpServer?.closeAllConnections();
    if (!httpServer) process.exit(0);
  }, 3_000);
  if (!httpServer) {
    void Promise.allSettled([mongoose.disconnect(), disconnectTaskManagerDB()]).then(() => {
      clearTimeout(forceClose);
      console.log("[shutdown] Backend connections closed before listen.");
    });
    return;
  }
  httpServer?.close(() => {
    clearTimeout(forceClose);
    void Promise.allSettled([mongoose.disconnect(), disconnectTaskManagerDB()]).then(() => {
      console.log("[shutdown] Backend connections closed.");
    });
  });
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

const start = async (): Promise<void> => {
  await connectDatabase();
  httpServer = app.listen(env.port, () => {
    console.log(`Server running on port ${env.port}`);
    qrExpiryTimer = startTransportQrExpiryService();
    void recoverPendingTripRouteFinalizations().catch((error) => console.error("Failed to recover trip route finalizations", error));
  });
};

start().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
