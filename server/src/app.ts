import cors from "cors";
import express from "express";
import "./types/express";
import { env } from "./config/env";
import { assignmentRoutes } from "./routes/assignmentRoutes";
import { cabRoutes } from "./routes/cabRoutes";
import { driverRoutes } from "./routes/driverRoutes";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler";
import { employeeRoutes } from "./routes/employeeRoutes";
import { authRoutes } from "./routes/authRoutes";
import { permissionRoutes } from "./routes/permissionRoutes";
import { rosterAssignmentRoutes } from "./routes/rosterAssignmentRoutes";
import { rosterRoutes } from "./routes/rosterRoutes";
import { routeRoutes } from "./routes/routeRoutes";
import { shiftRoutes } from "./routes/shiftRoutes";
import { transportRoutes } from "./routes/transportRoutes";
import { userRoutes } from "./routes/userRoutes";
import { deviceRoutes } from "./routes/deviceRoutes";
import { checkValhallaHealth } from "./services/tripRouteFinalizationService";

export const app = express();

app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({ success: true, message: "Server is healthy." });
});

app.get("/health/valhalla", async (_req, res) => {
  const available = await checkValhallaHealth();
  res.status(available ? 200 : 503).json({ success: available, service: "valhalla" });
});

app.use("/api/auth", authRoutes);
app.use("/api/devices", deviceRoutes);
app.use("/api/users", userRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/drivers", driverRoutes);
app.use("/api/cabs", cabRoutes);
app.use("/api/routes", routeRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/shifts", shiftRoutes);
app.use("/api/rosters", rosterRoutes);
app.use("/api/roster-assignments", rosterAssignmentRoutes);
app.use("/api/permissions", permissionRoutes);
app.use("/api/transport", transportRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
