import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../services/api";
import { useCart } from "../context/CartContext";
import { formatCurrency } from "../utils/currency";

function MenuPage() {
  const { category: categoryParam } = useParams();
  const [categories, setCategories] = useState([]);
  const [menu, setMenu] = useState([]);
  const [activeCategory, setActiveCategory] = useState(categoryParam || "All");
  const [search, setSearch] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { addItem } = useCart();

  useEffect(() => {
    api.getCategories().then(setCategories).catch((requestError) => setError(requestError.message));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearchTerm(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setActiveCategory(categoryParam || "All");
    setLoading(true);
    setError("");
    api
      .getMenu(categoryParam || "All", searchTerm)
      .then(setMenu)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [categoryParam, searchTerm]);

  return (
    <main className="menu-page container-narrow">
      <div className="menu-hero-copy">
        <h1>Culinary Masterpieces</h1>
        <p className="subtle-copy">
          {activeCategory === "All"
            ? "A curated selection of epicurean delights, meticulously crafted with seasonal ingredients and modern techniques."
            : `Showing ${activeCategory} selections.`}
        </p>
      </div>

      <div className="menu-layout">
        <aside className="menu-aside">
          <p className="sidebar-label">Categories</p>
          <div className="sidebar-stack">
            <Link to="/menu" className={activeCategory === "All" ? "category-btn active" : "category-btn"}>
              All Items
            </Link>
            {categories.map((category) => (
              <Link
                to={`/categories/${encodeURIComponent(category)}`}
                key={category}
                className={activeCategory === category ? "category-btn active" : "category-btn"}
              >
                {category}
              </Link>
            ))}
          </div>

          <div className="chef-choice glass">
            <p className="eyebrow">Chef's choice</p>
            <h3>Try our smoked truffle gnocchi, prepared fresh daily.</h3>
            <p className="subtle-copy">Discover more on the detail pages.</p>
          </div>
        </aside>

        <section className="menu-main">
          <label className="menu-search-label" htmlFor="menu-search">Search the menu</label>
          <input
            id="menu-search"
            className="field-control menu-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search dishes or ingredients"
            maxLength="100"
          />
          {loading ? <p className="subtle-copy" role="status">Loading menu...</p> : null}
          {error ? <p className="error-message" role="alert">{error}</p> : null}
          <div className="menu-card-grid">
            {!loading && !error && menu.map((item) => (
              <article key={item.id} className="menu-showcase-card">
                <img src={item.image} alt={item.name} loading="lazy" />
                <div className="menu-card-fade" />
                <div className="menu-card-content">
                  <div className="menu-card-topline">
                    <h3>{item.name}</h3>
                    <strong>{formatCurrency(item.price)}</strong>
                  </div>
                  <p>{item.description}</p>
                  <div className="menu-tags">
                    <span>{item.category}</span>
                  </div>
                  <div className="menu-card-actions">
                    <Link to={`/menu/${item.id}`} className="btn-secondary compact">Details</Link>
                    <button type="button" className="btn-primary compact" onClick={() => addItem(item.id)}>
                      Add to Cart
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {!loading && !error && !menu.length
            ? <p className="empty-state">No dishes are available in this category yet.</p>
            : null}
        </section>
      </div>

      <Link to="/cart" className="floating-cart" aria-label="Open cart">
        <span className="material-symbols-outlined">shopping_bag</span>
      </Link>
    </main>
  );
}

export default MenuPage;
