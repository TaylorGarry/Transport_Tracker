import { app } from "./app";
import { connectDatabase } from "./config/database";
import { env } from "./config/env";
import { startTransportQrExpiryService } from "./services/transportQrExpiryService";
// import { startAutomaticOtpService } from "./services/automaticOtpService";

const start = async (): Promise<void> => {
  await connectDatabase();
  app.listen(env.port, () => {
    console.log(`Server running on port ${env.port}`);
    console.log("Server runtime fingerprint", {
      pid: process.pid,
      parentPid: process.ppid,
      cwd: process.cwd(),
      entryFile: __filename,
      nodeVersion: process.version,
      startedAt: new Date().toISOString(),
    });
    startTransportQrExpiryService();
    // Legacy OTP generation is paused while the QR flow is active.
    // startAutomaticOtpService();
  });
};

start().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
