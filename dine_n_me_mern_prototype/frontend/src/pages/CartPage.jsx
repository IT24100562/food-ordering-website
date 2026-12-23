import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import CartLineItem from "../components/cart/CartLineItem";
import { useCart } from "../context/CartContext";
import { api } from "../services/api";

function CartPage() {
  const { items, updateQuantity, removeItem } = useCart();
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(items.length > 0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!items.length) {
      setLoading(false);
      setMenu([]);
      return;
    }

    setLoading(true);
    api.getMenu()
      .then(setMenu)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [items.length]);

  const cartItems = useMemo(() => items
    .map((cartItem) => {
      const dish = menu.find((entry) => entry.id === cartItem.id);
      return dish ? { ...dish, quantity: cartItem.quantity } : null;
    })
    .filter(Boolean), [items, menu]);

  return (
    <main className="cart-page container-narrow page-main">
      <div className="page-heading">
        <p className="eyebrow">Your selection</p>
        <h1>Your Cart</h1>
      </div>
      {loading ? <p className="subtle-copy" role="status">Loading your cart...</p> : null}
      {error ? <p className="error-message" role="alert">{error}</p> : null}
      {!loading && !error && !items.length ? (
        <section className="empty-state glass">
          <h2>Your cart is waiting</h2>
          <p className="subtle-copy">Browse the menu and add a dish to get started.</p>
          <Link to="/menu" className="btn-primary">Explore the Menu</Link>
        </section>
      ) : null}
      {!loading && !error && items.length > 0 && cartItems.length === 0 ? (
        <p className="error-message" role="alert">Some cart items are no longer available. Remove them or return to the menu.</p>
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
            <Link to="/checkout" className="btn-primary">Continue to checkout</Link>
          </div>
        </section>
      ) : null}
    </main>
  );
}

export default CartPage;
