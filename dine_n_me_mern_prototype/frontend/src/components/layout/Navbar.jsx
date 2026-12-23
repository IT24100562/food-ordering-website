import { Link, NavLink } from "react-router-dom";
import { useCart } from "../../context/CartContext";

function Navbar() {
  const { itemCount } = useCart();

  return (
    <header className="top-bar">
      <div className="top-inner">
        <div className="top-left">
          <Link to="/" className="brand-wordmark">Dine n me</Link>
          <nav className="top-nav-links" aria-label="Main navigation">
            <NavLink to="/menu" className={({ isActive }) => isActive ? "top-link active" : "top-link"}>
              Menu
            </NavLink>
            <a href="/#story" className="top-link">Our Story</a>
          </nav>
        </div>
        <div className="top-right">
          <Link to="/cart" className="icon-btn cart-nav-link" aria-label={`Cart, ${itemCount} items`}>
            <span className="material-symbols-outlined">shopping_cart</span>
            <span>Cart ({itemCount})</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
