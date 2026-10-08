import { app } from "./app";
import { connectDatabase } from "./config/database";
import { env } from "./config/env";
import { startAutomaticOtpService } from "./services/automaticOtpService";

const start = async (): Promise<void> => {
  await connectDatabase();
  // app.listen(env.port, () => {
  //   console.log(`Server running on port ${env.port}`);
  //   console.log("[OTP_TRACE] Server runtime fingerprint", {
  //     pid: process.pid,
  //     parentPid: process.ppid,
  //     cwd: process.cwd(),
  //     entryFile: __filename,
  //     nodeVersion: process.version,
  //     startedAt: new Date().toISOString(),
  //   });
  //   startAutomaticOtpService();
  //   console.log("Automatic OTP scheduler started (15 minutes before pickup/drop time).");
  // });

  app.listen(env.port, () => {
  console.log(`Server running on port ${env.port}`);

  console.log("[OTP_TRACE] Server runtime fingerprint", {
    pid: process.pid,
    parentPid: process.ppid,
    cwd: process.cwd(),
    entryFile: __filename,
    nodeVersion: process.version,
    startedAt: new Date().toISOString(),
    clientUrlFromProcess: process.env.CLIENT_URL,
    clientUrlFromConfig: env.clientUrl,
  });

  startAutomaticOtpService();

  console.log(
    "Automatic OTP scheduler started (15 minutes before pickup/drop time)."
  );
});

};

start().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
