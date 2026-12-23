import { Router } from "express";
import { serveFoodImage } from "../controllers/foodImageController.js";
import asyncHandler from "../middleware/asyncHandler.js";

const router = Router();
router.get("/food-images/:id", asyncHandler(serveFoodImage));

export default router;
