import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useCart } from "../../context/CartContext";

function Navbar() {
  const { itemCount } = useCart();
  const { pathname } = useLocation();
  const isHomePage = pathname === "/";
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    if (!isHomePage) return undefined;

    const updateScrollState = () => setIsScrolled(window.scrollY > 24);
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, [isHomePage]);

  const headerClass = isHomePage
    ? `top-bar top-bar-home${isScrolled ? " is-scrolled" : ""}`
    : "top-bar";

  return (
    <header className={headerClass}>
      <div className="top-inner">
        <div className="top-left">
          <Link to="/" className="brand-wordmark">Dine n me</Link>
          <nav className="top-nav-links" aria-label="Main navigation">
            <NavLink to="/menu" className={({ isActive }) => isActive ? "top-link active" : "top-link"}>
              Menu
            </NavLink>
            <NavLink to="/track-order" className={({ isActive }) => isActive ? "top-link active" : "top-link"}>
              Track Order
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
