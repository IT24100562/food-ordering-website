import { Router } from "express";
import * as orderController from "../controllers/orderController.js";
import asyncHandler from "../middleware/asyncHandler.js";
const router = Router();
router.post("/checkout/preview", asyncHandler(orderController.previewOrder));
router.post("/orders", asyncHandler(orderController.createOrder));
router.get("/orders/:id", asyncHandler(orderController.getOrder));
export default router;