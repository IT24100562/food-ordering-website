import { menu } from "../data/mockData.js";
import HttpError from "../utils/httpError.js";
import { calculateOrderTotals } from "../utils/orderPricing.js";

const phonePattern = /^[+]?[\d\s()-]{7,20}$/;

export function validateOrderInput(body = {}) {
  const { fulfillment, items, notes = "" } = body || {};
  const customer = body?.customer && typeof body.customer === "object" ? body.customer : {};
  const errors = [];

  if (!["delivery", "pickup"].includes(fulfillment)) {
    errors.push("Choose delivery or pickup.");
  }
  if (typeof customer.name !== "string" || customer.name.trim().length < 2 || customer.name.trim().length > 80) {
    errors.push("Enter a name between 2 and 80 characters.");
  }
  if (typeof customer.phone !== "string" || !phonePattern.test(customer.phone.trim())) {
    errors.push("Enter a valid contact phone number.");
  }
  if (customer.email && (
    typeof customer.email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())
  )) {
    errors.push("Enter a valid email address.");
  }
  if (fulfillment === "delivery" && (
    typeof customer.address !== "string" ||
    customer.address.trim().length < 5 ||
    customer.address.trim().length > 200
  )) {
    errors.push("Enter a delivery address between 5 and 200 characters.");
  }
  if (typeof notes !== "string" || notes.length > 500) {
    errors.push("Order notes must be 500 characters or fewer.");
  }
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    errors.push("Add between 1 and 50 menu items.");
  }

  const normalizedItems = [];
  if (Array.isArray(items)) {
    for (const entry of items) {
      const dish = menu.find((item) => item.id === entry?.id);
      if (!dish) {
        errors.push("One or more selected menu items are unavailable.");
        continue;
      }
      if (!Number.isInteger(entry.quantity) || entry.quantity < 1 || entry.quantity > 20) {
        errors.push("Each item quantity must be between 1 and 20.");
        continue;
      }
      normalizedItems.push({
        id: dish.id,
        name: dish.name,
        unitPrice: dish.price,
        quantity: entry.quantity
      });
    }
  }

  if (errors.length) {
    throw new HttpError(400, errors[0]);
  }

  const normalizedCustomer = {
    name: customer.name.trim(),
    phone: customer.phone.trim(),
    email: customer.email?.trim().toLowerCase() || undefined,
    address: customer.address?.trim() || undefined,
    notes: notes.trim() || undefined
  };

  return {
    items: normalizedItems,
    customer: normalizedCustomer,
    fulfillment,
    ...calculateOrderTotals(normalizedItems, fulfillment)
  };
}

export function validateCartItems(body = {}) {
  const payload = body && typeof body === "object" ? body : {};
  if (!Array.isArray(payload.items) || payload.items.length === 0 || payload.items.length > 50) {
    throw new HttpError(400, "Add between 1 and 50 menu items.");
  }
  if (payload.fulfillment !== undefined && !["delivery", "pickup"].includes(payload.fulfillment)) {
    throw new HttpError(400, "Choose delivery or pickup.");
  }

  const items = payload.items.map((entry) => {
    const dish = menu.find((item) => item.id === entry?.id);
    if (!dish || !Number.isInteger(entry.quantity) || entry.quantity < 1 || entry.quantity > 20) {
      throw new HttpError(400, "Cart items must include a valid menu item and quantity (1-20).");
    }
    return {
      id: dish.id,
      name: dish.name,
      unitPrice: dish.price,
      quantity: entry.quantity,
      subtotal: dish.price * entry.quantity
    };
  });

  return {
    items,
    ...calculateOrderTotals(items, payload.fulfillment === "delivery" ? "delivery" : "pickup")
  };
}
