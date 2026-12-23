export const DELIVERY_FEE = 350;

export function calculateOrderTotals(items, fulfillment, requestedDiscount = 0) {
  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const discount = Math.min(subtotal, Math.max(0, Number(requestedDiscount) || 0));
  const taxableSubtotal = subtotal - discount;
  const serviceCharge = Math.round(taxableSubtotal * 0.05);
  const deliveryFee = fulfillment === "delivery" ? DELIVERY_FEE : 0;

  return {
    subtotal,
    discount,
    serviceCharge,
    deliveryFee,
    total: taxableSubtotal + serviceCharge + deliveryFee
  };
}
