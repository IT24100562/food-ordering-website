import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { api } from "../services/api";
import { formatCurrency } from "../utils/currency";

function OrderConfirmationPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const trackingToken = state?.trackingToken || sessionStorage.getItem(`dinenme.order.${id}`) || "";
  const [order, setOrder] = useState(state?.order || null);
  const [loading, setLoading] = useState(!state?.order);
  const [error, setError] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const copyTrackingToken = async () => {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard access is unavailable in this browser.");
      await navigator.clipboard.writeText(trackingToken);
      setCopyMessage("Access code copied.");
    } catch (copyError) {
      setCopyMessage(copyError.message);
    }
  };
  const refreshOrder = async () => {
    if (!trackingToken) return;
    setLoading(true);
    setError("");
    try {
      setOrder(await api.getOrder(id, trackingToken));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (!trackingToken) { setError("This order can only be viewed from the confirmation link created when it was placed."); setLoading(false); return undefined; }
    if (state?.order?.id === id) {
      refreshOrder();
      return undefined;
    }
    let active = true;
    api.getOrder(id, trackingToken).then((result) => { if (active) setOrder(result); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, state, trackingToken]);
  return (
    <main className="container-narrow page-main order-confirmation">
      {loading && <p className="subtle-copy" role="status">Loading order confirmation...</p>}
      {error && <><h1>Unable to load this order</h1><p className="error-message" role="alert">{error}</p><Link to="/menu" className="btn-secondary">Return to menu</Link></>}
      {order && <section className="glass confirmation-panel">
        <p className="eyebrow">Order received</p><h1>Thank you for your order.</h1>
        <p className="subtle-copy">Keep this confirmation page or its browser session to view your order status.</p>
        <p><strong>Confirmation:</strong> {order.id}</p><p><strong>Fulfilment:</strong> {order.fulfillment}</p>
        <p><strong>Payment:</strong> {order.paymentMethod === "cash_at_pickup" ? "Cash at pickup" : order.paymentMethod === "payhere" ? "PayHere card payment" : "Cash on delivery"}</p>
        <p><strong>Payment status:</strong> {order.paymentStatus || (order.paymentMethod?.startsWith("cash") ? "unpaid" : "pending")}</p>
        <p><strong>Order status:</strong> {order.status}</p>
        <button type="button" className="btn-secondary" disabled={loading} onClick={refreshOrder}>{loading ? "Refreshing…" : "Refresh order status"}</button>
        {trackingToken && <div className="tracking-code-card"><p>Save this private tracking access code to check your order on another device:</p><code>{trackingToken}</code><button type="button" className="btn-secondary" onClick={copyTrackingToken}>Copy access code</button>{copyMessage && <small role="status">{copyMessage}</small>}</div>}
        <ul className="cart-list detailed">{order.items.map((item) => <li key={item.id}><span>{item.quantity} × {item.name}</span><strong>{formatCurrency(item.unitPrice * item.quantity)}</strong></li>)}</ul>
        <p className="checkout-total"><span>Total</span><strong>{formatCurrency(order.total)}</strong></p><Link to="/track-order" state={{ orderId: id, trackingToken }} className="btn-secondary">Track this order</Link><Link to="/menu" className="btn-primary">Back to menu</Link>
      </section>}
    </main>
  );
}
export default OrderConfirmationPage;