import test from "node:test";
import assert from "node:assert/strict";
import { validateImageBuffer } from "./imageUpload.js";

function runValidation(buffer) {
  let nextError;
  const mimetype = buffer?.[0] === 0xff
    ? "image/jpeg"
    : buffer?.toString("ascii", 8, 12) === "WEBP"
      ? "image/webp"
      : "image/png";
  validateImageBuffer({ file: buffer ? { buffer, mimetype } : undefined }, {}, (error) => { nextError = error; });
  return nextError;
}

test("image upload validation accepts supported file signatures", () => {
  assert.equal(runValidation(Buffer.from([0xff, 0xd8, 0xff, 0x00])), undefined);
  assert.equal(runValidation(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), undefined);
  assert.equal(runValidation(Buffer.from("RIFFxxxxWEBP", "ascii")), undefined);
});

test("image upload validation rejects missing and disguised file content", () => {
  assert.equal(runValidation(undefined).status, 400);
  assert.equal(runValidation(Buffer.from("not an image")).status, 400);
  let nextError;
  validateImageBuffer({
    file: { buffer: Buffer.from([0xff, 0xd8, 0xff]), mimetype: "image/png" }
  }, {}, (error) => { nextError = error; });
  assert.equal(nextError.status, 400);
});
