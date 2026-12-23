import { Link, Outlet, Route, Routes } from "react-router-dom";
import Footer from "./components/layout/Footer";
import Navbar from "./components/layout/Navbar";
import { CartProvider } from "./context/CartContext";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import HomePage from "./pages/HomePage";
import ItemDetailPage from "./pages/ItemDetailPage";
import MenuPage from "./pages/MenuPage";
import OrderConfirmationPage from "./pages/OrderConfirmationPage";
import AdminPage from "./pages/AdminPage";
import PaymentResultPage from "./pages/PaymentResultPage";
import TrackOrderPage from "./pages/TrackOrderPage";
function SiteLayout() { return <CartProvider><div className="app-shell"><Navbar /><Outlet /><Footer /></div></CartProvider>; }
function NotFoundPage() { return <main className="container-narrow page-main"><h1>Page not found</h1><p className="subtle-copy">That page is not part of this menu.</p><Link to="/" className="btn-primary">Return home</Link></main>; }
function App() {
  return <Routes>
    <Route element={<SiteLayout />}>
      <Route index element={<HomePage />} /><Route path="menu" element={<MenuPage />} />
      <Route path="categories/:category" element={<MenuPage />} /><Route path="menu/:id" element={<ItemDetailPage />} />
      <Route path="cart" element={<CartPage />} /><Route path="checkout" element={<CheckoutPage />} />
      <Route path="orders/:id/confirmation" element={<OrderConfirmationPage />} />
      <Route path="payment/return" element={<PaymentResultPage />} />
      <Route path="payment/cancel" element={<PaymentResultPage />} />
      <Route path="track-order" element={<TrackOrderPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>
    <Route path="/admin" element={<AdminPage />} />
  </Routes>;
}
export default App;
