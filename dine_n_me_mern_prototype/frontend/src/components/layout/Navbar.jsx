import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useCart } from "../../context/CartContext";

function Navbar() {
  const { itemCount } = useCart();
  const { pathname } = useLocation();
  const isHomePage = pathname === "/";
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);

  const closeMobileMenu = () => setMobileMenuOpen(false);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeMobileMenu();
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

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
          <nav id="primary-navigation" className={`top-nav-links${mobileMenuOpen ? " is-open" : ""}`} aria-label="Main navigation">
            <NavLink to="/menu" className={({ isActive }) => isActive ? "top-link active" : "top-link"} onClick={closeMobileMenu}>
              Menu
            </NavLink>
            <NavLink to="/track-order" className={({ isActive }) => isActive ? "top-link active" : "top-link"} onClick={closeMobileMenu}>
              Track Order
            </NavLink>
            <a href="/#story" className="top-link" onClick={closeMobileMenu}>Our Story</a>
          </nav>
        </div>
        <div className="top-right">
          <Link to="/cart" className="icon-btn cart-nav-link" aria-label={`Cart, ${itemCount} items`}>
            <span className="material-symbols-outlined">shopping_cart</span>
            <span>Cart ({itemCount})</span>
          </Link>
          <button
            ref={menuButtonRef}
            type="button"
            className="mobile-menu-toggle"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              {mobileMenuOpen ? "close" : "menu"}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
