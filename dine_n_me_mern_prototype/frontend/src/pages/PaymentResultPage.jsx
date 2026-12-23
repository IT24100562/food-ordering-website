import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api } from "../services/api";
import { formatCurrency } from "../utils/currency";

function PaymentResultPage() {
  const { pathname } = useLocation();
  const cancelled = pathname.endsWith("/cancel");
  const orderId = sessionStorage.getItem("dinenme.pendingPaymentOrder") || "";
  const trackingToken = orderId ? sessionStorage.getItem(`dinenme.order.${orderId}`) : "";
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const [loading, setLoading] = useState(Boolean(orderId && trackingToken));
  const [refresh, setRefresh] = useState(0);
  const copyTrackingToken = async () => {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard access is unavailable in this browser.");
      await navigator.clipboard.writeText(trackingToken);
      setCopyMessage("Access code copied.");
    } catch (copyError) {
      setCopyMessage(copyError.message);
    }
  };

  useEffect(() => {
    if (!orderId || !trackingToken) {
      setLoading(false);
      setError("This browser session does not contain the secure order tracking details.");
      return undefined;
    }
    let active = true;
    api.getOrder(orderId, trackingToken)
      .then((result) => { if (active) { setOrder(result); setError(""); } })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [orderId, trackingToken, refresh]);

  const paymentPending = order?.paymentStatus === "pending";
  return (
    <main className="container-narrow page-main order-confirmation">
      <section className="glass confirmation-panel">
        <p className="eyebrow">{cancelled ? "Checkout returned" : "Payment update"}</p>
        <h1>{cancelled ? "Your order is being checked." : "Verifying your payment."}</h1>
        <p className="subtle-copy">The payment status comes only from PayHere’s verified server notification, not from this browser redirect.</p>
        {loading && <p role="status" className="subtle-copy">Checking order status…</p>}
        {error && <p role="alert" className="error-message">{error}</p>}
        {order && <>
          <p><strong>Order:</strong> {order.id}</p>
          <p><strong>Order status:</strong> {order.status.replaceAll("_", " ")}</p>
          <p><strong>Payment status:</strong> {(order.paymentStatus || "pending").replaceAll("_", " ")}</p>
          <p><strong>Total:</strong> {formatCurrency(order.total)}</p>
          {paymentPending && <p className="subtle-copy" role="status">PayHere has not yet confirmed this payment. You can refresh this status shortly.</p>}
          {trackingToken && <div className="tracking-code-card"><p>Private order tracking access code:</p><code>{trackingToken}</code><button type="button" className="btn-secondary" onClick={copyTrackingToken}>Copy access code</button>{copyMessage && <small role="status">{copyMessage}</small>}</div>}
          <Link to="/track-order" state={{ orderId, trackingToken }} className="btn-secondary">Track this order</Link>
        </>}
        {!loading && order && <button type="button" className="btn-secondary" onClick={() => { setLoading(true); setRefresh((value) => value + 1); }}>Refresh status</button>}
        <p><Link to="/menu" className="btn-primary">Return to menu</Link></p>
      </section>
    </main>
  );
}

export default PaymentResultPage;
