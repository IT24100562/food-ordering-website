import test from "node:test";
import assert from "node:assert/strict";
import { normalizeItems, validateCartItems, validateOrderInput } from "./orderValidator.js";
import { calculateOrderTotals } from "../utils/orderPricing.js";
import { createOrder } from "../services/orderService.js";

test("cart preview resolves prices from the server menu", async () => {
  const preview = await validateCartItems({ fulfillment: "delivery", items: [{ id: "dish-1", quantity: 2, unitPrice: 1, total: 1 }] });
  assert.equal(preview.items[0].unitPrice, 2650);
  assert.equal(preview.items[0].subtotal, 5300);
  assert.equal(preview.subtotal, 5300);
  assert.equal(preview.deliveryFee, 350);
  assert.equal(preview.total, 5915);
});

test("duplicate item lines are consolidated with prices from the server", async () => {
  const preview = await validateCartItems({
    fulfillment: "pickup",
    items: [{ id: "dish-1", quantity: 1 }, { id: "dish-1", quantity: 2 }]
  });
  assert.equal(preview.items.length, 1);
  assert.equal(preview.items[0].quantity, 3);
  assert.equal(preview.subtotal, 7950);
});

test("duplicate item lines cannot exceed the per-item quantity limit", async () => {
  await assert.rejects(validateCartItems({
    fulfillment: "pickup",
    items: [{ id: "dish-1", quantity: 20 }, { id: "dish-1", quantity: 1 }]
  }), { status: 400 });
});

test("invalid item quantities are rejected", async () => {
  await assert.rejects(validateCartItems({ fulfillment: "delivery", items: [{ id: "dish-1", quantity: 0 }] }), { status: 400 });
});

test("checkout rejects saved IDs absent from the available server catalogue", () => {
  const catalogue = [{ id: "current-id", name: "Current dish", price: 1200 }];
  const items = normalizeItems([{ id: "current-id", quantity: 1, unitPrice: 1 }], catalogue);

  assert.deepEqual(items, [{ id: "current-id", name: "Current dish", unitPrice: 1200, quantity: 1 }]);
  assert.throws(() => normalizeItems([{ id: "retired-id", quantity: 1 }], catalogue), {
    status: 400,
    message: "One or more selected menu items are unavailable."
  });
});

test("malformed preview bodies are rejected as client errors", async () => {
  await assert.rejects(validateCartItems(null), { status: 400 });
});

test("delivery orders require a valid delivery address", async () => {
  await assert.rejects(validateOrderInput({
    customer: { name: "Alex", phone: "0771234567" }, fulfillment: "delivery",
    paymentMethod: "cash_on_delivery", items: [{ id: "dish-1", quantity: 1 }]
  }), { status: 400 });
});

test("malformed customer payloads are rejected as client errors", async () => {
  await assert.rejects(validateOrderInput({
    customer: null, fulfillment: "pickup", paymentMethod: "cash_at_pickup",
    items: [{ id: "dish-1", quantity: 1 }]
  }), { status: 400 });
});

test("phone numbers must include actual digits and email fields must be strings", async () => {
  const base = {
    fulfillment: "pickup",
    paymentMethod: "cash_at_pickup",
    items: [{ id: "dish-1", quantity: 1 }]
  };
  await assert.rejects(validateOrderInput({
    ...base,
    customer: { name: "Alex Rider", phone: "-------" }
  }), { status: 400 });
  await assert.rejects(validateOrderInput({
    ...base,
    customer: { name: "Alex Rider", phone: "0771234567", email: 123 }
  }), { status: 400 });
});

test("pickup totals do not include a delivery fee", () => {
  assert.deepEqual(calculateOrderTotals([{ unitPrice: 1000, quantity: 1 }], "pickup"),
    { subtotal: 1000, discount: 0, serviceCharge: 50, deliveryFee: 0, total: 1050 });
});

test("coupon discounts are applied before the service charge", () => {
  assert.deepEqual(calculateOrderTotals([{ unitPrice: 2000, quantity: 1 }], "delivery", 500),
    { subtotal: 2000, discount: 500, serviceCharge: 75, deliveryFee: 350, total: 1925 });
});

test("checkout preserves notes sent from the customer form", async () => {
  const order = await validateOrderInput({
    customer: { name: "Alex Rider", phone: "0771234567", notes: "No onions, please" },
    fulfillment: "pickup",
    paymentMethod: "cash_at_pickup",
    items: [{ id: "dish-1", quantity: 1 }]
  });
  assert.equal(order.customer.notes, "No onions, please");
});

test("order creation fails clearly while persistence is unavailable", async () => {
  await assert.rejects(createOrder({
    customer: { name: "Alex", phone: "0771234567", address: "Kandy Road, Vavuniya" },
    fulfillment: "delivery", paymentMethod: "cash_on_delivery", items: [{ id: "dish-1", quantity: 1 }]
  }), { status: 503, message: "Order placement is unavailable until MongoDB is connected." });
});