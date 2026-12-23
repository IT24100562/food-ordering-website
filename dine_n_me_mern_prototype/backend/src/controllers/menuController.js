import * as menuService from "../services/menuService.js";
import HttpError from "../utils/httpError.js";

export function getRestaurant(_req, res) {
  res.json(menuService.getRestaurant());
}

export async function getCategories(_req, res) {
  res.json(await menuService.getCategories());
}

export async function getMenu(req, res) {
  res.json(await menuService.getMenu(
    String(req.query.category || "All"),
    String(req.query.q || "")
  ));
}

export async function getMenuItem(req, res) {
  const item = await menuService.getMenuItem(req.params.id);
  if (!item) throw new HttpError(404, "Menu item not found.");
  res.json(item);
}