import "dotenv/config";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import menuRoutes from "./routes/menuRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import { isDatabaseReady } from "./config/database.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

const app = express();
const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (process.env.NODE_ENV !== "production" && !allowedOrigins.includes("http://localhost:5173")) {
  allowedOrigins.push("http://localhost:5173");
}

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  }
}));
app.use(express.json({ limit: "20kb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    database: isDatabaseReady() ? "connected" : "disconnected",
    timestamp: new Date().toISOString()
  });
});
app.use("/api", menuRoutes);
app.use("/api", orderRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
