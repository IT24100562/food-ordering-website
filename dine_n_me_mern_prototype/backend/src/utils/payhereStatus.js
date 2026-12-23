export function resolvePayHereStatus(order, statusCode, paymentId) {
  const next = {
    paymentStatus: order.paymentStatus,
    status: order.status,
    paymentReviewRequired: Boolean(order.paymentReviewRequired),
    paymentId: order.paymentId || "",
    couponAction: null
  };

  if (statusCode === 2) {
    if (["failed", "cancelled"].includes(order.paymentStatus) || order.status === "cancelled") {
      next.paymentReviewRequired = true;
    }
    if (order.paymentStatus !== "paid") {
      next.paymentStatus = "paid";
      next.paymentId = paymentId;
      if (order.status === "received") next.status = "confirmed";
      if (order.coupon?.code && order.couponState !== "redeemed") next.couponAction = "redeemed";
    }
  } else if (statusCode === -3) {
    next.paymentStatus = "charged_back";
    next.paymentId = paymentId;
    next.paymentReviewRequired = true;
  } else if (order.paymentStatus === "pending") {
    if (statusCode === -1) next.paymentStatus = "cancelled";
    if (statusCode === -2) next.paymentStatus = "failed";
    if (statusCode === -1 || statusCode === -2) {
      if (order.coupon?.code && order.couponState === "reserved") next.couponAction = "released";
      if (order.status === "received") next.status = "cancelled";
    }
  }
  return next;
}
