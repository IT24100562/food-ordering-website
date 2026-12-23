import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createPayHereHash, payHereConfig, verifyPayHereNotification } from "./payhere.js";

const md5 = (value) => crypto.createHash("md5").update(value).digest("hex").toUpperCase();

test("PayHere checkout hash follows the documented uppercase MD5 construction", () => {
  const input = {
    merchantId: "test-merchant",
    orderId: "order-123",
    amount: 1250,
    currency: "LKR",
    merchantSecret: "test-only-secret"
  };
  const expected = md5(`${input.merchantId}${input.orderId}1250.00${input.currency}${md5(input.merchantSecret)}`);
  assert.equal(createPayHereHash(input), expected);
});

test("PayHere notification signature is verified and tampering is rejected", () => {
  const merchantSecret = "test-only-secret";
  const body = {
    merchant_id: "test-merchant",
    order_id: "order-123",
    payhere_amount: "1250.00",
    payhere_currency: "LKR",
    status_code: "2"
  };
  body.md5sig = md5(`${body.merchant_id}${body.order_id}${body.payhere_amount}${body.payhere_currency}${body.status_code}${md5(merchantSecret)}`);
  assert.equal(verifyPayHereNotification(body, merchantSecret), true);
  assert.equal(verifyPayHereNotification({ ...body, payhere_amount: "1251.00" }, merchantSecret), false);
  assert.equal(verifyPayHereNotification({ ...body, md5sig: "not-a-signature" }, merchantSecret), false);
});

test("PayHere is enabled only with merchant keys and a public HTTPS notification URL", () => {
  const base = {
    FRONTEND_URL: "https://restaurant.example",
    PAYHERE_MERCHANT_ID: "test-merchant",
    PAYHERE_MERCHANT_SECRET: "test-only-secret",
    PAYHERE_NOTIFY_URL: "https://restaurant.example/api/payments/payhere/notify",
    PAYHERE_SANDBOX: "true"
  };
  assert.equal(payHereConfig(base).enabled, true);
  assert.equal(payHereConfig({ ...base, PAYHERE_NOTIFY_URL: "http://localhost:5000/api/payments/payhere/notify" }).enabled, false);
});
