import test from "node:test";
import assert from "node:assert/strict";
import { validateCategoryName, validateCouponInput, validateFoodInput } from "./adminValidator.js";

test("category names produce safe, normalized slugs", () => {
  assert.deepEqual(validateCategoryName("Chef Specials"), {
    name: "Chef Specials",
    slug: "chef-specials"
  });
  assert.throws(() => validateCategoryName("!@#$"));
});

test("coupon validation rejects invalid percentages and expired dates", () => {
  const future = new Date(Date.now() + 86400000).toISOString();
  assert.throws(() => validateCouponInput({
    code: "TOO-MUCH",
    type: "percentage",
    value: 101,
    expiresAt: future
  }), { status: 400 });
  assert.throws(() => validateCouponInput({
    code: "EXPIRED",
    type: "fixed",
    value: 50,
    expiresAt: "2000-01-01"
  }), { status: 400 });
});

test("food image validation accepts legacy, GridFS, and HTTPS references", async () => {
  const imagePaths = [
    "/uploads/foods/1777864647973-340172656.jpeg",
    "/api/food-images/6b2c0e5d5d583227cb1983e4",
    "https://images.example.com/food/dish.jpeg"
  ];

  for (const image of imagePaths) {
    assert.equal((await validateFoodInput({ image }, { partial: true })).image, image);
  }
});

test("food image validation rejects unsafe or arbitrary relative paths", async () => {
  const unsafePaths = [
    "/uploads/foods/../secret.jpg",
    "/uploads/foods/meal..jpg",
    "/uploads/foods/nested/meal.jpg",
    "/uploads/foods/meal.jpg?download=1",
    "/uploads/foods/meal.jpg#preview",
    "/uploads/foods/%2e%2e/secret.jpg",
    "/other/meal.jpg",
    "uploads/foods/meal.jpg"
  ];

  for (const image of unsafePaths) {
    await assert.rejects(validateFoodInput({ image }, { partial: true }), { status: 400 });
  }
});
