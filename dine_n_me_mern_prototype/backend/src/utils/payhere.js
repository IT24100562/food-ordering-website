import crypto from "node:crypto";
import HttpError from "./httpError.js";

const md5 = (value) => crypto.createHash("md5").update(String(value), "utf8").digest("hex").toUpperCase();

export function payHereConfig(env = process.env) {
  const frontendUrl = env.FRONTEND_URL?.trim();
  const notifyUrl = env.PAYHERE_NOTIFY_URL?.trim();
  const merchantId = env.PAYHERE_MERCHANT_ID?.trim();
  const merchantSecret = env.PAYHERE_MERCHANT_SECRET;
  const notifyIsPublicHttps = (() => {
    try {
      const url = new URL(notifyUrl);
      return url.protocol === "https:" && !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    } catch {
      return false;
    }
  })();
  const frontendIsValid = (() => {
    try {
      const url = new URL(frontendUrl);
      return ["http:", "https:"].includes(url.protocol) &&
        !url.username && !url.password && url.pathname === "/" && !url.search && !url.hash;
    } catch {
      return false;
    }
  })();

  return {
    enabled: Boolean(merchantId && merchantSecret && notifyIsPublicHttps && frontendIsValid),
    merchantId,
    merchantSecret,
    notifyUrl,
    returnUrl: frontendIsValid ? new URL("/payment/return", frontendUrl).toString() : "",
    cancelUrl: frontendIsValid ? new URL("/payment/cancel", frontendUrl).toString() : "",
    actionUrl: env.PAYHERE_SANDBOX === "false"
      ? "https://www.payhere.lk/pay/checkout"
      : "https://sandbox.payhere.lk/pay/checkout",
    sandbox: env.PAYHERE_SANDBOX !== "false"
  };
}

export function createPayHereHash({ merchantId, orderId, amount, currency, merchantSecret }) {
  const formattedAmount = Number(amount).toFixed(2);
  return md5(`${merchantId}${orderId}${formattedAmount}${currency}${md5(merchantSecret)}`);
}

export function verifyPayHereNotification(body, merchantSecret) {
  if (!body || typeof body !== "object") return false;
  const required = ["merchant_id", "order_id", "payhere_amount", "payhere_currency", "status_code", "md5sig"];
  if (required.some((key) => typeof body[key] !== "string" || !body[key])) return false;
  const expected = md5(
    `${body.merchant_id}${body.order_id}${body.payhere_amount}${body.payhere_currency}${body.status_code}${md5(merchantSecret)}`
  );
  const received = body.md5sig.trim().toUpperCase();
  if (!/^[A-F0-9]{32}$/.test(received)) return false;
  return crypto.timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(received, "hex"));
}

export function assertPayHereConfigured() {
  const config = payHereConfig();
  if (!config.enabled) {
    throw new HttpError(503, "Online payments are not configured. Contact the restaurant or choose cash payment.");
  }
  return config;
}

export function isPayHereConfigured() {
  return payHereConfig().enabled;
}
