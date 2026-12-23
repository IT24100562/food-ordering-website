import * as paymentService from "../services/paymentService.js";

export function getPaymentOptions(_req, res) {
  res.json(paymentService.getPaymentOptions());
}

export async function createPayHereCheckout(req, res) {
  res.status(201).json(await paymentService.createPayHereCheckout(req.body));
}

export async function receivePayHereNotification(req, res) {
  await paymentService.handlePayHereNotification(req.body);
  res.status(200).send("OK");
}
