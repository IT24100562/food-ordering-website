import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { api } from "../services/api";
import { formatCurrency } from "../utils/currency";

function OrderConfirmationPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const [order, setOrder] = useState(state?.order || null);
  const [loading, setLoading] = useState(!state?.order);
  const [error, setError] = useState("");

  useEffect(() => {
    if (state?.order?.id === id) return undefined;
    let active = true;
    api.getOrder(id)
      .then((result) => {
        if (active) setOrder(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id, state]);

  return (
    <main className="container-narrow page-main order-confirmation">
      {loading ? <p className="subtle-copy" role="status">Loading order confirmation...</p> : null}
      {error ? (
        <>
          <h1>Unable to load this order</h1>
          <p className="error-message" role="alert">{error}</p>
          <Link to="/menu" className="btn-secondary">Return to menu</Link>
        </>
      ) : null}
      {order ? (
        <section className="glass confirmation-panel">
          <p className="eyebrow">Order received</p>
          <h1>Thank you for your order.</h1>
          <p className="subtle-copy">Your order is recorded. You can reference it using the confirmation number below.</p>
          <p><strong>Confirmation:</strong> {order.id}</p>
          <p><strong>Fulfilment:</strong> {order.fulfillment}</p>
          <p><strong>Status:</strong> {order.status}</p>
          <ul className="cart-list detailed">
            {order.items.map((item) => (
              <li key={item.id}>
                <span>{item.quantity} × {item.name}</span>
                <strong>{formatCurrency(item.unitPrice * item.quantity)}</strong>
              </li>
            ))}
          </ul>
          <p className="checkout-total"><span>Total</span><strong>{formatCurrency(order.total)}</strong></p>
          <Link to="/menu" className="btn-primary">Back to menu</Link>
        </section>
      ) : null}
    </main>
  );
}

export default OrderConfirmationPage;
