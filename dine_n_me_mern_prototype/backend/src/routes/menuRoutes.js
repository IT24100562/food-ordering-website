import { Router } from "express";
import * as menuController from "../controllers/menuController.js";

const router = Router();

router.get("/restaurant", menuController.getRestaurant);
router.get("/categories", menuController.getCategories);
router.get("/menu", menuController.getMenu);
router.get("/menu/:id", menuController.getMenuItem);

export default router;
