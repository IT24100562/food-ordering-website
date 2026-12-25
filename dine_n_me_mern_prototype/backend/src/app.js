import cors from "cors";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import menuRoutes from "./routes/menuRoutes.js";
import foodImageRoutes from "./routes/foodImageRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import { isDatabaseReady } from "./config/database.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

const app = express();
const allowedOrigins = (process.env.CORS_ORIGIN || "").split(",").map((origin) => origin.trim()).filter(Boolean);
if (process.env.NODE_ENV !== "production" && !allowedOrigins.includes("http://localhost:5173")) allowedOrigins.push("http://localhost:5173");
app.disable("x-powered-by");
if (process.env.VERCEL === "1" || process.env.NODE_ENV === "production") app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true
}));
app.use(express.urlencoded({ extended: false, limit: "20kb" }));
app.use(express.json({ limit: "20kb" }));
const apiRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === "/health",
  message: { message: "Too many API requests. Please wait and try again." }
});
app.use("/api", apiRateLimit);
const orderSubmissionLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many order attempts. Please wait and try again." }
});
const checkoutPreviewLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many checkout previews. Please wait and try again." }
});
const imageUploadLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many image uploads. Please wait and try again." }
});
app.get("/api/health", (_req, res) => {
  const database = isDatabaseReady();
  res.status(database ? 200 : 503).json({
    ok: database,
    database: database ? "connected" : "disconnected",
    timestamp: new Date().toISOString()
  });
});
app.use("/api", menuRoutes);
app.use("/api", foodImageRoutes);
app.use("/api/checkout/preview", checkoutPreviewLimit);
app.use("/api/orders", orderSubmissionLimit);
app.use("/api/payments/payhere/checkout", orderSubmissionLimit);
app.use("/api/admin/foods/:id/image", imageUploadLimit);
app.use("/api", orderRoutes);
app.use("/api", paymentRoutes);
app.use("/api", adminRoutes);
app.use(notFoundHandler);
app.use(errorHandler);
export default app;
