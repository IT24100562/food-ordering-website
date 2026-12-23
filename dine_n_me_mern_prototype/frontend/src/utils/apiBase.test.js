import test from "node:test";
import assert from "node:assert/strict";
import { normalizeApiBase } from "./apiBase.js";

test("API bases use one separator-safe normalized path", () => {
  assert.equal(normalizeApiBase(undefined), "/api");
  assert.equal(normalizeApiBase(" /api/ "), "/api");
  assert.equal(normalizeApiBase("https://api.example.test/api///"), "https://api.example.test/api");
  assert.equal(normalizeApiBase("/"), "/api");
});
