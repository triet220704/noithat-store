import { Link, Route, Routes } from "react-router-dom";
import ShopPage from "./pages/ShopPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import AdminPage from "./pages/AdminPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import PolicyPage from "./pages/PolicyPage";
import PolicyIndexPage from "./pages/PolicyIndexPage";
import AboutPage from "./pages/AboutPage";
import ContactPage from "./pages/ContactPage";
import AccountPage from "./pages/AccountPage";
import OrderDetailPage from "./pages/OrderDetailPage";
import { useCart } from "./contexts/CartContext";
import { useAuth } from "./contexts/AuthContext";
import RequireAdminRoute from "./components/RequireAdminRoute";
import ChatbotWidget from "./components/ChatbotWidget";

export default function App() {
  const { totalItems } = useCart();
  const { currentUser } = useAuth();
  const role = (currentUser?.role || "").trim().toLowerCase();
  const hasManagementAccess = role === "admin" || role === "staff";

  return (
    <div className="layout">
      <header className="topbar">
        <Link to="/" className="logo">
          <h1>MOCA</h1>
        </Link>
        <nav>
          <Link to="/">Trang chủ</Link>
          <Link to="/san-pham">Sản phẩm</Link>
          <Link to="/gioi-thieu">Giới thiệu</Link>
          <Link to="/lien-he">Liên hệ</Link>
          <Link to="/cart">Giỏ hàng ({totalItems})</Link>
          <Link to="/tai-khoan">{currentUser ? currentUser.fullName : "Tài khoản"}</Link>
          {hasManagementAccess && <Link to="/admin">Quản lý</Link>}
        </nav>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<ShopPage />} />
          <Route path="/san-pham" element={<ShopPage />} />
          <Route path="/product/:id" element={<ProductDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/tai-khoan" element={<AccountPage />} />
          <Route path="/don-hang/:orderId" element={<OrderDetailPage />} />
          <Route path="/admin" element={<RequireAdminRoute><AdminPage /></RequireAdminRoute>} />
          <Route path="/gioi-thieu" element={<AboutPage />} />
          <Route path="/lien-he" element={<ContactPage />} />
          <Route path="/policy" element={<PolicyIndexPage />} />
          <Route path="/policy/:slug" element={<PolicyPage />} />
        </Routes>
      </main>

      <ChatbotWidget />

      <footer className="site-footer">
        <div className="footer-inner">
          <section className="footer-col footer-brand">
            <h3 className="brand-title">MOCA</h3>
            <p>Địa chỉ: 127 Bình Lợi, Phường 13, Bình Thạnh, TP.HCM</p>
            <p>Điện thoại: 028.3767.0740</p>
            <p>Hotline: 0902 985 956 - 0911 68 00 68</p>
            <p>Website: https://noithatStore.vn</p>
            <p>Email: noithaStore2012@gmail.com</p>
            <div className="footer-socials">
              <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook">f</a>
              <a href="https://zalo.me" target="_blank" rel="noreferrer" aria-label="Zalo">Z</a>
            </div>
            <img
              className="trust-badge-image"
              src="/branding/bo-cong-thuong.png"
              alt="Đã thông báo Bộ Công Thương"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </section>

          <section className="footer-col footer-policy">
            <h3>Chính Sách</h3>
            <ul>
              <li><Link to="/policy/mua-hang">Chính sách mua hàng</Link></li>
              <li><Link to="/policy/van-chuyen">Chính sách vận chuyển</Link></li>
              <li><Link to="/policy/bao-hanh">Chính sách bảo hành</Link></li>
              <li><Link to="/policy/bao-mat">Chính sách bảo mật</Link></li>
              <li><Link to="/policy/thanh-toan">Chính sách thanh toán</Link></li>
            </ul>
          </section>

          <section className="footer-col footer-links">
            <h3>Liên Kết Nhanh</h3>
            <ul>
              <li><Link to="/">Trang chủ</Link></li>
              <li><Link to="/gioi-thieu">Giới thiệu</Link></li>
              <li><Link to="/lien-he">Liên hệ</Link></li>
              <li><Link to="/?q=Giường">Giường ngủ</Link></li>
              <li><Link to="/?q=Sofa">Ghế sofa</Link></li>
            </ul>
          </section>
        </div>

        <div className="footer-bottom">
          <p>© 2026 Nội Thất Store - Hệ thống quản lý cửa hàng nội thất</p>
        </div>
      </footer>
    </div>
  );
}
