import { categories, menu, restaurant } from "../data/mockData.js";

export function getRestaurant() {
  return restaurant;
}

export function getCategories() {
  return categories;
}

export function getMenu(category = "All") {
  if (!category || category.toLowerCase() === "all") {
    return menu;
  }
  return menu.filter((item) => item.category.toLowerCase() === category.toLowerCase());
}

export function getMenuItem(id) {
  return menu.find((item) => item.id === id);
}
