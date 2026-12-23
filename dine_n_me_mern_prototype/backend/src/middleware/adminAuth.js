import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import { isDatabaseReady } from "../config/database.js";

const COOKIE_NAME = "dinenme_admin";

function readCookie(header, name) {
  const entry = String(header || "").split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  if (!entry) return "";
  try {
    return decodeURIComponent(entry.slice(name.length + 1));
  } catch {
    return "";
  }
}

export function adminCookieOptions() {
  const production = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: production,
    sameSite: production ? "none" : "lax",
    path: "/api/admin",
    maxAge: 60 * 60 * 1000
  };
}

export function clearAdminCookie(res) {
  const { maxAge: _maxAge, ...options } = adminCookieOptions();
  res.clearCookie(COOKIE_NAME, options);
}

export function setAdminCookie(res, token) {
  res.cookie(COOKIE_NAME, token, adminCookieOptions());
}

export async function requireAdmin(req, res, next) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    return res.status(503).json({ message: "Admin authentication is not configured." });
  }
  if (!isDatabaseReady()) return res.status(503).json({ message: "Admin access is unavailable until MongoDB is connected." });

  const token = readCookie(req.headers.cookie, COOKIE_NAME);
  if (!token) return res.status(401).json({ message: "Admin authentication required." });

  try {
    const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
    if (payload.role !== "admin" || typeof payload.sub !== "string") {
      return res.status(403).json({ message: "Admin access required." });
    }

    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && req.get("x-admin-request") !== "1") {
      return res.status(403).json({ message: "The admin request could not be verified." });
    }

    const admin = await Admin.findOne({ _id: payload.sub, role: "admin", active: true }).select("_id").lean();
    if (!admin) return res.status(401).json({ message: "Admin account is inactive or no longer exists." });
    req.admin = payload;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError" || error.name === "NotBeforeError") {
      return res.status(401).json({ message: "Session expired. Please sign in again." });
    }
    return next(error);
  }
}
