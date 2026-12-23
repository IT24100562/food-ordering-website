import test from "node:test";
import assert from "node:assert/strict";
import { validateCartItems, validateOrderInput } from "./orderValidator.js";
import { calculateOrderTotals } from "../utils/orderPricing.js";
import { createOrder } from "../services/orderService.js";

test("cart preview resolves prices from the server menu", () => {
  const preview = validateCartItems({
    fulfillment: "delivery",
    items: [{ id: "dish-1", quantity: 2, unitPrice: 1, total: 1 }]
  });

  assert.equal(preview.items[0].unitPrice, 2650);
  assert.equal(preview.items[0].subtotal, 5300);
  assert.equal(preview.subtotal, 5300);
  assert.equal(preview.deliveryFee, 350);
  assert.equal(preview.total, 5915);
});

test("invalid item quantities are rejected", () => {
  assert.throws(
    () => validateCartItems({ items: [{ id: "dish-1", quantity: 0 }] }),
    { status: 400 }
  );
});

test("malformed preview bodies are rejected as client errors", () => {
  assert.throws(() => validateCartItems(null), { status: 400 });
});

test("delivery orders require a valid delivery address", () => {
  assert.throws(
    () => validateOrderInput({
      customer: { name: "Alex", phone: "0771234567" },
      fulfillment: "delivery",
      items: [{ id: "dish-1", quantity: 1 }]
    }),
    { status: 400 }
  );
});

test("malformed customer payloads are rejected as client errors", () => {
  assert.throws(
    () => validateOrderInput({
      customer: null,
      fulfillment: "pickup",
      items: [{ id: "dish-1", quantity: 1 }]
    }),
    { status: 400 }
  );
});

test("pickup totals do not include a delivery fee", () => {
  assert.deepEqual(
    calculateOrderTotals([{ unitPrice: 1000, quantity: 1 }], "pickup"),
    { subtotal: 1000, serviceCharge: 50, deliveryFee: 0, total: 1050 }
  );
});

test("order creation fails clearly while persistence is unavailable", async () => {
  await assert.rejects(
    createOrder({
      customer: { name: "Alex", phone: "0771234567", address: "Kandy Road, Vavuniya" },
      fulfillment: "delivery",
      items: [{ id: "dish-1", quantity: 1 }]
    }),
    { status: 503, message: "Order placement is unavailable until MongoDB is connected." }
  );
});
