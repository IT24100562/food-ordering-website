import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { api } from "../services/api";
import { formatCurrency } from "../utils/currency";

const initialCustomer = { name: "", phone: "", email: "", address: "", city: "", notes: "" };

function CheckoutPage() {
  const { items, clearCart } = useCart();
  const navigate = useNavigate();
  const payHereFormRef = useRef(null);
  const trackingTokenRef = useRef("");
  const [customer, setCustomer] = useState(initialCustomer);
  const [fulfillment, setFulfillment] = useState("delivery");
  const [paymentMethod, setPaymentMethod] = useState("cash_on_delivery");
  const [paymentOptions, setPaymentOptions] = useState({ payHere: false, cash: true });
  const [paymentOptionsError, setPaymentOptionsError] = useState("");
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [couponMessage, setCouponMessage] = useState("");
  const [payHereCheckout, setPayHereCheckout] = useState(null);

  useEffect(() => {
    let active = true;
    api.getPaymentOptions()
      .then((options) => { if (active) setPaymentOptions(options); })
      .catch(() => {
        if (active) setPaymentOptionsError("Online payment availability could not be checked. Cash payment remains available.");
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setPaymentMethod(fulfillment === "delivery" ? "cash_on_delivery" : "cash_at_pickup");
  }, [fulfillment]);

  useEffect(() => {
    trackingTokenRef.current = "";
  }, [items, customer, fulfillment, paymentMethod, appliedCoupon]);

  useEffect(() => {
    if (!payHereCheckout) return;
    payHereFormRef.current?.submit();
  }, [payHereCheckout]);

  useEffect(() => {
    if (!items.length) { setPreview(null); return undefined; }
    let active = true;
    setPreviewLoading(true); setPreview(null); setError("");
    api.checkoutPreview({ items, fulfillment, couponCode: appliedCoupon })
      .then((result) => { if (active) setPreview(result); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setPreviewLoading(false); });
    return () => { active = false; };
  }, [items, fulfillment, appliedCoupon]);

  const updateCustomer = (event) => setCustomer((current) => ({ ...current, [event.target.name]: event.target.value }));

  const applyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) {
      setCouponMessage("Enter a coupon code first.");
      return;
    }
    setCouponMessage("");
    setError("");
    setPreviewLoading(true);
    try {
      const estimate = await api.checkoutPreview({ items, fulfillment, couponCode: code });
      setAppliedCoupon(code);
      setPreview(estimate);
      setCouponMessage(`Coupon ${estimate.coupon?.code || code.toUpperCase()} applied.`);
    } catch (requestError) {
      setAppliedCoupon("");
      setCouponMessage(requestError.message);
    } finally {
      setPreviewLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon("");
    setCouponInput("");
    setCouponMessage("Coupon removed.");
  };

  const submitOrder = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (!trackingTokenRef.current) {
        const bytes = window.crypto.getRandomValues(new Uint8Array(32));
        trackingTokenRef.current = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
      }
      const payload = { items, customer, fulfillment, paymentMethod, couponCode: appliedCoupon, trackingToken: trackingTokenRef.current };
      if (paymentMethod === "payhere") {
        const checkout = await api.createPayHereCheckout(payload);
        sessionStorage.setItem(`dinenme.order.${checkout.orderId}`, checkout.trackingToken);
        sessionStorage.setItem("dinenme.pendingPaymentOrder", checkout.orderId);
        clearCart();
        setPayHereCheckout(checkout);
        return;
      }
      const order = await api.createOrder(payload);
      sessionStorage.setItem(`dinenme.order.${order.id}`, order.trackingToken);
      clearCart();
      navigate(`/orders/${order.id}/confirmation`, { state: { order, trackingToken: order.trackingToken }, replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!items.length) return <main className="checkout-page container-narrow page-main"><h1>Your cart is empty</h1><p className="subtle-copy">Add dishes before continuing to checkout.</p><Link to="/menu" className="btn-primary">Explore the Menu</Link></main>;

  return (
    <main className="checkout-page container-narrow page-main">
      <div className="checkout-head"><p className="eyebrow">Almost there</p><h1>Checkout</h1><p className="subtle-copy">Choose delivery or pickup and a secure payment option. Card details are entered only on PayHere.</p></div>
      <div className="checkout-layout">
        <form className="checkout-main-col" onSubmit={submitOrder}>
          <section className="glass panel-section">
            <h2>Fulfilment</h2>
            <div className="fulfillment-grid">
              {["delivery", "pickup"].map((option) => <button key={option} type="button" className={fulfillment === option ? "fulfillment-card active" : "fulfillment-card"} onClick={() => setFulfillment(option)}><span className="material-symbols-outlined">{option === "delivery" ? "delivery_dining" : "shopping_bag"}</span><strong>{option === "delivery" ? "Delivery" : "Pickup"}</strong></button>)}
            </div>
          </section>
          <section className="glass panel-section">
            <h2>Payment</h2>
            <label className="field-label" htmlFor="payment-method">Payment method</label>
            <select id="payment-method" className="field-control" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              <option value={fulfillment === "delivery" ? "cash_on_delivery" : "cash_at_pickup"}>
                {fulfillment === "delivery" ? "Cash on delivery" : "Cash at pickup"}
              </option>
              {paymentOptions.payHere && <option value="payhere">Online card payment via PayHere</option>}
            </select>
            {paymentOptionsError && <p className="subtle-copy" role="status">{paymentOptionsError}</p>}
            <p className="subtle-copy">{paymentMethod === "payhere"
              ? "You will be redirected to PayHere. This site never receives or stores card details."
              : "Cash is collected when your delivery arrives or when you collect your order."}</p>
          </section>
          <section className="glass panel-section">
            <h2>Contact details</h2>
            <label className="field-label" htmlFor="customer-name">Name</label>
            <input id="customer-name" className="field-control" name="name" autoComplete="name" minLength="2" maxLength="80" required value={customer.name} onChange={updateCustomer} />
            <label className="field-label" htmlFor="customer-phone">Phone</label>
            <input id="customer-phone" className="field-control" name="phone" type="tel" autoComplete="tel" minLength="7" maxLength="20" pattern="[0-9+() -]{7,20}" required value={customer.phone} onChange={updateCustomer} />
            <label className="field-label" htmlFor="customer-email">Email{paymentMethod === "payhere" ? "" : " (optional)"}</label>
            <input id="customer-email" className="field-control" name="email" type="email" autoComplete="email" required={paymentMethod === "payhere"} value={customer.email} onChange={updateCustomer} />
            {fulfillment === "delivery" && <>
              <label className="field-label" htmlFor="customer-address">Delivery address</label>
              <textarea id="customer-address" className="field-control" name="address" autoComplete="street-address" minLength="5" maxLength="200" required rows="3" value={customer.address} onChange={updateCustomer} />
              <label className="field-label" htmlFor="customer-city">City</label>
              <input id="customer-city" className="field-control" name="city" autoComplete="address-level2" maxLength="80" required value={customer.city} onChange={updateCustomer} />
            </>}
            <label className="field-label" htmlFor="customer-notes">Order notes (optional)</label>
            <textarea id="customer-notes" className="field-control" name="notes" maxLength="500" rows="3" value={customer.notes} onChange={updateCustomer} />
          </section>
          <section className="glass panel-section coupon-entry">
            <h2>Coupon</h2>
            <div className="coupon-entry-row">
              <input className="field-control" aria-label="Coupon code" value={couponInput} onChange={(event) => setCouponInput(event.target.value)} maxLength="40" placeholder="Enter code" disabled={Boolean(appliedCoupon)} />
              {appliedCoupon
                ? <button type="button" className="btn-secondary" onClick={removeCoupon}>Remove</button>
                : <button type="button" className="btn-secondary" disabled={previewLoading} onClick={applyCoupon}>Apply</button>}
            </div>
            {couponMessage && <p className={appliedCoupon ? "subtle-copy" : "error-message"} role={appliedCoupon ? "status" : "alert"}>{couponMessage}</p>}
          </section>
          {error && <>
            <p className="error-message" role="alert">{error}</p>
            <Link to="/cart" className="btn-secondary">Review your saved cart</Link>
          </>}
          <button type="submit" className="btn-primary full glow" disabled={submitting || previewLoading || !preview || (paymentMethod === "payhere" && !paymentOptions.payHere)}>
            {submitting ? (paymentMethod === "payhere" ? "Preparing secure checkout..." : "Submitting order...") : paymentMethod === "payhere" ? "Continue to PayHere" : "Place order"}
          </button>
        </form>
        <aside className="glass checkout-summary-panel">
          <h2>Order Summary</h2>
          {previewLoading && <p className="subtle-copy" role="status">Calculating order...</p>}
          {preview && <>
            <ul className="cart-list detailed">{preview.items.map((item) => <li key={item.id}><div><strong>{item.name}</strong><p>{item.quantity} × {formatCurrency(item.unitPrice)}</p></div><strong>{formatCurrency(item.subtotal)}</strong></li>)}</ul>
            <div className="total-lines">
              <p><span>Subtotal</span><span>{formatCurrency(preview.subtotal)}</span></p>
              {preview.discount > 0 && <p><span>Coupon discount</span><span>−{formatCurrency(preview.discount)}</span></p>}
              <p><span>Service charge</span><span>{formatCurrency(preview.serviceCharge)}</span></p>
              <p><span>Delivery</span><span>{formatCurrency(preview.deliveryFee)}</span></p>
            </div>
            <p className="checkout-total"><span>Total</span><strong>{formatCurrency(preview.total)}</strong></p>
          </>}
          {!previewLoading && !preview && !error && <p className="subtle-copy">Order totals will appear here.</p>}
        </aside>
      </div>
      {payHereCheckout && <form ref={payHereFormRef} method="post" action={payHereCheckout.actionUrl} className="visually-hidden" aria-label="Continue to PayHere">
        {Object.entries(payHereCheckout.fields).map(([name, value]) => <input type="hidden" name={name} value={value} key={name} />)}
      </form>}
    </main>
  );
}

export default CheckoutPage;
