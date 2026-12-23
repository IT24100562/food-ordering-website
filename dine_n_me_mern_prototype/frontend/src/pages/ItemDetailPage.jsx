import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../services/api";
import { useCart } from "../context/CartContext";
import { formatCurrency } from "../utils/currency";

function ItemDetailPage() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { addItem } = useCart();

  useEffect(() => {
    setLoading(true);
    setError("");
    api.getMenuItem(id)
      .then(setItem)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <main className="container page-main">
        <p className="subtle-copy" role="status">Loading dish details...</p>
      </main>
    );
  }
  if (error || !item) {
    return (
      <main className="container page-main">
        <p className="error-message" role="alert">{error || "Menu item not found."}</p>
        <Link to="/menu" className="btn-secondary">Back to menu</Link>
      </main>
    );
  }

  return (
    <main className="item-page container-narrow">
      <div className="back-row">
        <Link to="/menu" className="back-link">
          <span className="material-symbols-outlined">arrow_back</span>
          <span>Back to Menu</span>
        </Link>
      </div>

      <div className="item-layout">
        <section>
          <div className="item-main-image-wrap">
            <img src={item.image} alt={item.name} className="item-main-image" />
            <div className="item-image-fade" />
            <div className="item-chip-row">
              <span className="item-chip active">Signature Dish</span>
              <span className="item-chip">{item.category}</span>
            </div>
          </div>

          <div className="item-story">
            <h3>The Narrative</h3>
            <p>{item.description}</p>
            <div className="item-stats">
              <div>
                <span>Prep Time</span>
                <strong>{item.prepTime || "Prepared fresh"}</strong>
              </div>
              <div>
                <span>Heat</span>
                <strong>{item.spicyLevel || "Not specified"}</strong>
              </div>
            </div>
          </div>
        </section>

        <aside className="item-panel glass">
          <div>
            <h1>{item.name}</h1>
            <p className="item-price">{formatCurrency(item.price)}</p>
          </div>

          <div className="item-option-block">
            <p className="subtle-copy">Prepared with care by our kitchen. Allergies and requests can be included at checkout.</p>
          </div>

          <button type="button" className="btn-primary full glow" onClick={() => addItem(item.id)}>
            <span className="material-symbols-outlined">shopping_bag</span>
            ADD TO EXPERIENCE
          </button>
          <Link to="/cart" className="btn-secondary full">View Cart</Link>
        </aside>
      </div>
    </main>
  );
}

export default ItemDetailPage;
