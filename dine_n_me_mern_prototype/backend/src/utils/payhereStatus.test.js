import test from "node:test";
import assert from "node:assert/strict";
import { resolvePayHereStatus } from "./payhereStatus.js";

test("successful PayHere payment confirms a received order and redeems its reserved coupon", () => {
  assert.deepEqual(resolvePayHereStatus({
    paymentStatus: "pending",
    status: "received",
    coupon: { code: "SAVE" },
    couponState: "reserved"
  }, 2, "payhere-1"), {
    paymentStatus: "paid",
    status: "confirmed",
    paymentReviewRequired: false,
    paymentId: "payhere-1",
    couponAction: "redeemed"
  });
});

test("cancelled and failed PayHere payments cancel the order and release its reservation", () => {
  for (const [statusCode, paymentStatus] of [[-1, "cancelled"], [-2, "failed"]]) {
    const result = resolvePayHereStatus({
      paymentStatus: "pending",
      status: "received",
      coupon: { code: "SAVE" },
      couponState: "reserved"
    }, statusCode, "payhere-1");
    assert.equal(result.paymentStatus, paymentStatus);
    assert.equal(result.status, "cancelled");
    assert.equal(result.couponAction, "released");
  }
});

test("a successful callback after a cancelled order is flagged for manual review", () => {
  const result = resolvePayHereStatus({
    paymentStatus: "cancelled",
    status: "cancelled",
    coupon: { code: "SAVE" },
    couponState: "released"
  }, 2, "payhere-1");
  assert.equal(result.paymentStatus, "paid");
  assert.equal(result.status, "cancelled");
  assert.equal(result.paymentReviewRequired, true);
  assert.equal(result.couponAction, "redeemed");
});

test("a chargeback updates payment state without reopening an order", () => {
  const result = resolvePayHereStatus({
    paymentStatus: "paid",
    status: "completed"
  }, -3, "payhere-1");
  assert.equal(result.paymentStatus, "charged_back");
  assert.equal(result.status, "completed");
  assert.equal(result.paymentReviewRequired, true);
});
