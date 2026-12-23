import { Router } from "express";
import * as paymentController from "../controllers/paymentController.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();

router.get("/payment-options", paymentController.getPaymentOptions);
router.post("/payments/payhere/checkout", asyncHandler(paymentController.createPayHereCheckout));
router.post("/payments/payhere/notify", asyncHandler(paymentController.receivePayHereNotification));

export default router;
