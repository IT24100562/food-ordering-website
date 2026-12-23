export const DELIVERY_FEE = 350;

export function calculateOrderTotals(items, fulfillment) {
  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const serviceCharge = Math.round(subtotal * 0.05);
  const deliveryFee = fulfillment === "delivery" ? DELIVERY_FEE : 0;

  return {
    subtotal,
    serviceCharge,
    deliveryFee,
    total: subtotal + serviceCharge + deliveryFee
  };
}
