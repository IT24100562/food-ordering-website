import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as adminController from "../controllers/adminController.js";
import { requireAdmin } from "../middleware/adminAuth.js";
import { imageUpload, validateImageBuffer } from "../middleware/imageUpload.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();
const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many sign-in attempts. Please wait and try again." }
});

router.post("/admin/login", loginLimit, asyncHandler(adminController.login));
router.use("/admin", asyncHandler(requireAdmin));
router.get("/admin/me", adminController.getCurrentAdmin);
router.post("/admin/logout", adminController.logout);

router.get("/admin/foods", asyncHandler(adminController.listFoods));
router.post("/admin/foods", asyncHandler(adminController.createFood));
router.patch("/admin/foods/:id", asyncHandler(adminController.updateFood));
router.delete("/admin/foods/:id", asyncHandler(adminController.deleteFood));
router.post(
  "/admin/foods/:id/image",
  imageUpload,
  validateImageBuffer,
  asyncHandler(adminController.uploadFoodImage)
);

router.get("/admin/categories", asyncHandler(adminController.listCategories));
router.post("/admin/categories", asyncHandler(adminController.createCategory));
router.patch("/admin/categories/:id", asyncHandler(adminController.updateCategory));
router.delete("/admin/categories/:id", asyncHandler(adminController.deleteCategory));

router.get("/admin/coupons", asyncHandler(adminController.listCoupons));
router.post("/admin/coupons", asyncHandler(adminController.createCoupon));
router.patch("/admin/coupons/:id", asyncHandler(adminController.updateCoupon));
router.delete("/admin/coupons/:id", asyncHandler(adminController.deleteCoupon));

router.get("/admin/orders", asyncHandler(adminController.listOrders));
router.patch("/admin/orders/:id/status", asyncHandler(adminController.updateOrderStatus));
router.post("/admin/orders/:id/mark-cash-paid", asyncHandler(adminController.markCashOrderPaid));
router.get("/admin/analytics", asyncHandler(adminController.analytics));

export default router;
