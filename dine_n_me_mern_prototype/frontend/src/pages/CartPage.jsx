import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import CartLineItem from "../components/cart/CartLineItem";
import { useCart } from "../context/CartContext";
import { api } from "../services/api";
import { resolveCartAvailability } from "../utils/cartAvailability";

function CartPage() {
  const { items, updateQuantity, removeItem, storageError } = useCart();
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(items.length > 0);
  const [error, setError] = useState("");
  const cartKey = items.map((item) => item.id).join("|");

  useEffect(() => {
    if (!items.length) {
      setLoading(false);
      setMenu([]);
      setError("");
      return;
    }

    setLoading(true);
    setError("");
    let active = true;
    api.getMenu()
      .then((result) => { if (active) setMenu(result); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [cartKey, items.length]);

  const { availableItems: cartItems, unavailableItems } = useMemo(
    () => resolveCartAvailability(items, menu),
    [items, menu]
  );

  return (
    <main className="cart-page container-narrow page-main">
      <div className="page-heading">
        <p className="eyebrow">Your selection</p>
        <h1>Your Cart</h1>
      </div>
      {loading ? <p className="subtle-copy" role="status">Loading your cart...</p> : null}
      {error ? <p className="error-message" role="alert">{error}</p> : null}
      {storageError ? <p className="error-message" role="alert">{storageError}</p> : null}
      {!loading && !error && !items.length ? (
        <section className="empty-state glass">
          <h2>Your cart is waiting</h2>
          <p className="subtle-copy">Browse the menu and add a dish to get started.</p>
          <Link to="/menu" className="btn-primary">Explore the Menu</Link>
        </section>
      ) : null}
      {!loading && !error && unavailableItems.length > 0 ? (
        <section className="glass cart-page-panel" aria-labelledby="unavailable-cart-heading">
          <h2 id="unavailable-cart-heading">Unavailable saved items</h2>
          <p className="error-message" role="alert">
            These items were saved from an older menu and are no longer available. Remove them before checkout.
          </p>
          <ul className="cart-list">
            {unavailableItems.map((item, index) => (
              <li className="cart-line" key={`${item.id}-${index}`}>
                <span className="material-symbols-outlined" aria-hidden="true">warning</span>
                <div className="cart-line-details">
                  <strong>Unavailable menu item</strong>
                  <span>Quantity: {item.quantity}</span>
                </div>
                <button type="button" className="link-btn" onClick={() => removeItem(item.id)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {cartItems.length > 0 ? (
        <section className="glass cart-page-panel">
          <ul className="cart-list">
            {cartItems.map((item) => (
              <CartLineItem
                key={item.id}
                item={item}
                onQuantityChange={(quantity) => updateQuantity(item.id, quantity)}
                onRemove={() => removeItem(item.id)}
              />
            ))}
          </ul>
          <div className="cart-page-actions">
            <Link to="/menu" className="btn-secondary">Continue browsing</Link>
            {unavailableItems.length === 0
              ? <Link to="/checkout" className="btn-primary">Continue to checkout</Link>
              : <button type="button" className="btn-primary" disabled>Remove unavailable items to continue</button>}
          </div>
        </section>
      ) : null}
      {!loading && !error && items.length > 0 && cartItems.length === 0 && unavailableItems.length > 0 ? (
        <div className="cart-page-actions">
          <Link to="/menu" className="btn-secondary">Continue browsing</Link>
        </div>
      ) : null}
    </main>
  );
}

export default CartPage;
