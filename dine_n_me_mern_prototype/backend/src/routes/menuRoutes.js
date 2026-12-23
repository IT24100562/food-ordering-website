import { Router } from "express";
import * as menuController from "../controllers/menuController.js";
import asyncHandler from "../middleware/asyncHandler.js";
const router = Router();
router.get("/restaurant", menuController.getRestaurant);
router.get("/categories", asyncHandler(menuController.getCategories));
router.get("/menu", asyncHandler(menuController.getMenu));
router.get("/menu/:id", asyncHandler(menuController.getMenuItem));
export default router;