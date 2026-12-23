import * as menuService from "../services/menuService.js";
import HttpError from "../utils/httpError.js";

export function getRestaurant(_req, res) {
  res.json(menuService.getRestaurant());
}

export function getCategories(_req, res) {
  res.json(menuService.getCategories());
}

export function getMenu(req, res) {
  res.json(menuService.getMenu(String(req.query.category || "All")));
}

export function getMenuItem(req, res) {
  const item = menuService.getMenuItem(req.params.id);
  if (!item) {
    throw new HttpError(404, "Menu item not found.");
  }
  res.json(item);
}
