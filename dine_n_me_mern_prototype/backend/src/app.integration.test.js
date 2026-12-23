import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-only-signing-secret-not-for-production";

const { default: app } = await import("./app.js");
const server = createServer(app);
let baseUrl;

before(async () => {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

async function request(path, options) {
  return fetch(`${baseUrl}${path}`, options);
}

test("public restaurant, categories, searchable menu, and details endpoints respond", async () => {
  const [restaurantResponse, categoriesResponse, menuResponse, searchResponse, itemResponse] = await Promise.all([
    request("/restaurant"),
    request("/categories"),
    request("/menu"),
    request("/menu?q=burger"),
    request("/menu/dish-1")
  ]);
  assert.equal(restaurantResponse.status, 200);
  assert.equal(categoriesResponse.status, 200);
  assert.equal(menuResponse.status, 200);
  assert.equal(searchResponse.status, 200);
  assert.equal(itemResponse.status, 200);
  assert.equal((await categoriesResponse.json()).length, 5);
  assert.equal((await searchResponse.json()).length, 1);
  assert.equal((await itemResponse.json()).name, "Flame Grilled Chicken Platter");
});

test("checkout preview uses server prices and accepts pickup", async () => {
  const response = await request("/checkout/preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fulfillment: "pickup",
      items: [{ id: "dish-1", quantity: 1, unitPrice: 1, total: 1 }]
    })
  });
  const preview = await response.json();
  assert.equal(response.status, 200);
  assert.equal(preview.subtotal, 2650);
  assert.equal(preview.deliveryFee, 0);
});

test("admin operations and order submission fail explicitly without persistence", async () => {
  const adminResponse = await request("/admin/orders");
  assert.equal(adminResponse.status, 503);
  assert.match((await adminResponse.json()).message, /MongoDB/);

  const orderResponse = await request("/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({})
  });
  assert.equal(orderResponse.status, 503);
  assert.match((await orderResponse.json()).message, /MongoDB/);
});

test("health and online payment options disclose unavailable dependencies without accepting a payment", async () => {
  const [healthResponse, optionsResponse, checkoutResponse] = await Promise.all([
    request("/health"),
    request("/payment-options"),
    request("/payments/payhere/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    })
  ]);
  assert.equal(healthResponse.status, 503);
  assert.equal((await healthResponse.json()).database, "disconnected");
  assert.equal(optionsResponse.status, 200);
  assert.equal((await optionsResponse.json()).payHere, false);
  assert.equal(checkoutResponse.status, 503);
});

test("food image retrieval rejects malformed IDs without requiring MongoDB", async () => {
  const response = await request("/food-images/not-an-object-id");
  assert.equal(response.status, 400);
});
