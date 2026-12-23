import test from "node:test";
import assert from "node:assert/strict";
import { getFoodImage, replaceFoodImage } from "./foodImageService.js";
import { MAX_FOOD_IMAGE_BYTES } from "../utils/foodImageTypes.js";

test("GridFS retrieval rejects malformed IDs before database access", async () => {
  await assert.rejects(getFoodImage("not-an-object-id"), { status: 400 });
});

test("GridFS upload rejects images above 5 MB before database access", async () => {
  await assert.rejects(
    replaceFoodImage("507f1f77bcf86cd799439011", Buffer.alloc(MAX_FOOD_IMAGE_BYTES + 1), "image/png"),
    { status: 413 }
  );
});

test("GridFS upload rejects mismatched image bytes before database access", async () => {
  await assert.rejects(
    replaceFoodImage("507f1f77bcf86cd799439011", Buffer.from("not an image"), "image/png"),
    { status: 400 }
  );
});
