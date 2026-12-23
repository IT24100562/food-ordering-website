import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="site-footer">
      <p className="footer-brand">DINE N ME</p>
      <div className="footer-links">
        <Link to="/menu">Menu</Link>
        <Link to="/track-order">Track Order</Link>
        <a href="/#story">Our Story</a>
        <Link to="/cart">Your Cart</Link>
      </div>
      <p className="footer-copy">© 2026 Dine n me. An Epicurean Noir Experience.</p>
    </footer>
  );
}

export default Footer;
