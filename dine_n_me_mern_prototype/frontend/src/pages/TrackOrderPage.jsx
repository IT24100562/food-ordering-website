import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../services/api";

function TrackOrderPage() {
  const { state } = useLocation();
  const [orderId, setOrderId] = useState(state?.orderId || "");
  const [trackingToken, setTrackingToken] = useState(state?.trackingToken || "");
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function lookup(event) {
    event?.preventDefault();
    setLoading(true);
    setError("");
    setOrder(null);
    try {
      setOrder(await api.getOrder(orderId.trim(), trackingToken.trim()));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (state?.orderId && state?.trackingToken) lookup();
  }, [state?.orderId, state?.trackingToken]);

  return (
    <main className="container-narrow page-main order-tracking-page">
      <p className="eyebrow">Private order status</p>
      <h1>Track your order</h1>
      <p className="subtle-copy">Enter the order ID and private access code shown on your confirmation. We never expose orders using the ID alone.</p>
      <form className="glass panel-section tracking-form" onSubmit={lookup}>
        <label className="field-label" htmlFor="tracking-order-id">Order ID</label>
        <input id="tracking-order-id" className="field-control" value={orderId} onChange={(event) => setOrderId(event.target.value)} required autoComplete="off" />
        <label className="field-label" htmlFor="tracking-access-code">Private access code</label>
        <input id="tracking-access-code" className="field-control" type="password" value={trackingToken} onChange={(event) => setTrackingToken(event.target.value)} required autoComplete="off" />
        {error && <p className="error-message" role="alert">{error}</p>}
        <button className="btn-primary" type="submit" disabled={loading}>{loading ? "Looking up order..." : "Check status"}</button>
      </form>
      {order && <section className="glass panel-section tracking-result" aria-live="polite">
        <h2>Order status: {order.status.replaceAll("_", " ")}</h2>
        <p>Payment status: {order.paymentStatus.replaceAll("_", " ")}</p>
        <p>Fulfilment: {order.fulfillment}</p>
        <p>Order total: LKR {Number(order.total).toLocaleString("en-LK")}</p>
        <ul className="cart-list detailed">{order.items.map((item) => <li key={item.id}><span>{item.quantity} × {item.name}</span></li>)}</ul>
        <button type="button" className="btn-secondary" disabled={loading} onClick={() => lookup()}>
          {loading ? "Refreshing…" : "Refresh status"}
        </button>
      </section>}
    </main>
  );
}

export default TrackOrderPage;
