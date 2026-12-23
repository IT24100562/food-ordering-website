import * as orderService from "../services/orderService.js";

export async function previewOrder(req, res) {
  res.json(await orderService.previewOrder(req.body));
}
export async function createOrder(req, res) {
  const { order, trackingToken } = await orderService.createOrder(req.body);
  res.status(201).json({
    id: order.id, trackingToken, status: order.status, fulfillment: order.fulfillment,
    paymentMethod: order.paymentMethod, items: order.items, subtotal: order.subtotal,
    paymentStatus: order.paymentStatus, coupon: order.coupon, discount: order.discount,
    serviceCharge: order.serviceCharge, deliveryFee: order.deliveryFee,
    total: order.total, createdAt: order.createdAt
  });
}
export async function getOrder(req, res) {
  const order = await orderService.getOrder(req.params.id, req.get("x-order-tracking-token"));
  res.json({
    id: String(order._id), status: order.status, fulfillment: order.fulfillment,
    paymentMethod: order.paymentMethod, items: order.items, subtotal: order.subtotal,
    paymentStatus: order.paymentStatus, coupon: order.coupon, discount: order.discount,
    serviceCharge: order.serviceCharge, deliveryFee: order.deliveryFee,
    total: order.total, createdAt: order.createdAt
  });
}