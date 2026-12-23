import * as orderService from "../services/orderService.js";

export function previewOrder(req, res) {
  res.json(orderService.previewOrder(req.body));
}

export async function createOrder(req, res) {
  const order = await orderService.createOrder(req.body);
  res.status(201).json({
    id: order.id,
    status: order.status,
    fulfillment: order.fulfillment,
    items: order.items,
    subtotal: order.subtotal,
    serviceCharge: order.serviceCharge,
    deliveryFee: order.deliveryFee,
    total: order.total,
    createdAt: order.createdAt
  });
}

export async function getOrder(req, res) {
  const order = await orderService.getOrder(req.params.id);
  res.json({
    id: String(order._id),
    status: order.status,
    fulfillment: order.fulfillment,
    items: order.items,
    subtotal: order.subtotal,
    serviceCharge: order.serviceCharge,
    deliveryFee: order.deliveryFee,
    total: order.total,
    createdAt: order.createdAt
  });
}
