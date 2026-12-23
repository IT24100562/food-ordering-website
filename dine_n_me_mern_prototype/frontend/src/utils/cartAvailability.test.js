import test from "node:test";
import assert from "node:assert/strict";
import { resolveCartAvailability } from "./cartAvailability.js";

test("saved items absent from the current menu remain visible for explicit removal", () => {
  const result = resolveCartAvailability(
    [{ id: "current-id", quantity: 2 }, { id: "legacy-id", quantity: 1 }],
    [{ id: "current-id", name: "Current dish", price: 1200 }]
  );

  assert.deepEqual(result.availableItems, [
    { id: "current-id", name: "Current dish", price: 1200, quantity: 2 }
  ]);
  assert.deepEqual(result.unavailableItems, [{ id: "legacy-id", quantity: 1 }]);
});

test("all items from a retired catalogue are surfaced as unavailable", () => {
  const result = resolveCartAvailability([{ id: "legacy-id", quantity: 1 }], []);

  assert.deepEqual(result.availableItems, []);
  assert.deepEqual(result.unavailableItems, [{ id: "legacy-id", quantity: 1 }]);
});
