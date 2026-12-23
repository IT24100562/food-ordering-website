import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { api } from "../services/api";
import { formatCurrency } from "../utils/currency";

const initialCustomer = { name: "", phone: "", email: "", address: "", notes: "" };

function CheckoutPage() {
  const { items, clearCart } = useCart();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState(initialCustomer);
  const [fulfillment, setFulfillment] = useState("delivery");
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!items.length) {
      setPreview(null);
      return;
    }

    let active = true;
    setPreviewLoading(true);
    setPreview(null);
    setError("");
    api.checkoutPreview({ items, fulfillment })
      .then((result) => {
        if (active) setPreview(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setPreviewLoading(false);
      });

    return () => { active = false; };
  }, [items, fulfillment]);

  const updateCustomer = (event) => {
    setCustomer((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submitOrder = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const order = await api.createOrder({ items, customer, fulfillment });
      clearCart();
      navigate(`/orders/${order.id}/confirmation`, { state: { order }, replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!items.length) {
    return (
      <main className="checkout-page container-narrow page-main">
        <h1>Your cart is empty</h1>
        <p className="subtle-copy">Add dishes before continuing to checkout.</p>
        <Link to="/menu" className="btn-primary">Explore the Menu</Link>
      </main>
    );
  }

  return (
    <main className="checkout-page container-narrow page-main">
      <div className="checkout-head">
        <p className="eyebrow">Almost there</p>
        <h1>Checkout</h1>
        <p className="subtle-copy">No payment is processed on this site.</p>
      </div>
      <div className="checkout-layout">
        <form className="checkout-main-col" onSubmit={submitOrder}>
          <section className="glass panel-section">
            <h2>Fulfilment</h2>
            <div className="fulfillment-grid">
              {["delivery", "pickup"].map((option) => (
                <button
                  key={option}
                  type="button"
                  className={fulfillment === option ? "fulfillment-card active" : "fulfillment-card"}
                  onClick={() => setFulfillment(option)}
                >
                  <span className="material-symbols-outlined">
                    {option === "delivery" ? "delivery_dining" : "shopping_bag"}
                  </span>
                  <strong>{option === "delivery" ? "Delivery" : "Pickup"}</strong>
                </button>
              ))}
            </div>
          </section>

          <section className="glass panel-section">
            <h2>Contact details</h2>
            <label className="field-label" htmlFor="customer-name">Name</label>
            <input id="customer-name" className="field-control" name="name" autoComplete="name" minLength="2" maxLength="80" required value={customer.name} onChange={updateCustomer} />
            <label className="field-label" htmlFor="customer-phone">Phone</label>
            <input id="customer-phone" className="field-control" name="phone" type="tel" autoComplete="tel" minLength="7" maxLength="20" pattern="[0-9+ ]{7,20}" required value={customer.phone} onChange={updateCustomer} />
            <label className="field-label" htmlFor="customer-email">Email (optional)</label>
            <input id="customer-email" className="field-control" name="email" type="email" autoComplete="email" value={customer.email} onChange={updateCustomer} />
            {fulfillment === "delivery" ? (
              <>
                <label className="field-label" htmlFor="customer-address">Delivery address</label>
                <textarea id="customer-address" className="field-control" name="address" autoComplete="street-address" minLength="5" maxLength="200" required rows="3" value={customer.address} onChange={updateCustomer} />
              </>
            ) : null}
            <label className="field-label" htmlFor="customer-notes">Order notes (optional)</label>
            <textarea id="customer-notes" className="field-control" name="notes" maxLength="500" rows="3" value={customer.notes} onChange={updateCustomer} />
          </section>

          {error ? <p className="error-message" role="alert">{error}</p> : null}
          <button type="submit" className="btn-primary full glow" disabled={submitting || previewLoading || !preview}>
            {submitting ? "Submitting order..." : "Place order"}
          </button>
        </form>

        <aside className="glass checkout-summary-panel">
          <h2>Order Summary</h2>
          {previewLoading ? <p className="subtle-copy" role="status">Calculating order...</p> : null}
          {preview ? (
            <>
              <ul className="cart-list detailed">
                {preview.items.map((item) => (
                  <li key={item.id}>
                    <div>
                      <strong>{item.name}</strong>
                      <p>{item.quantity} × {formatCurrency(item.unitPrice)}</p>
                    </div>
                    <strong>{formatCurrency(item.subtotal)}</strong>
                  </li>
                ))}
              </ul>
              <div className="total-lines">
                <p><span>Subtotal</span><span>{formatCurrency(preview.subtotal)}</span></p>
                <p><span>Service charge</span><span>{formatCurrency(preview.serviceCharge)}</span></p>
                <p><span>Delivery</span><span>{formatCurrency(preview.deliveryFee)}</span></p>
              </div>
              <p className="checkout-total">
                <span>Total</span><strong>{formatCurrency(preview.total)}</strong>
              </p>
            </>
          ) : !previewLoading && !error ? <p className="subtle-copy">Order totals will appear here.</p> : null}
        </aside>
      </div>
    </main>
  );
}

export default CheckoutPage;
