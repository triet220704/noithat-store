import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useCart } from "../contexts/CartContext";
import { previewCart } from "../services/ordersApi";

export default function CartPage() {
  const navigate = useNavigate();
  const { items, updateItemQuantity, removeItem, clearCart } = useCart();
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadPreview() {
      if (items.length === 0) {
        setPreview(null);
        setError("");
        return;
      }

      setLoading(true);
      setError("");
      try {
        const result = await previewCart(items);
        if (!ignore) {
          setPreview(result);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message);
          setPreview(null);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadPreview();

    return () => {
      ignore = true;
    };
  }, [items]);

  if (items.length === 0) {
    return (
      <section className="cart-page">
        <h2>Giỏ hàng</h2>
        <div className="empty-state">
          <p>Giỏ hàng của bạn đang trống.</p>
          <Link to="/" className="btn-add">Tiếp tục mua sắm</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="cart-page">
      <div className="cart-header">
        <h2>Giỏ hàng</h2>
        <button className="btn-cancel" onClick={clearCart}>Xóa toàn bộ</button>
      </div>

      {error && <div className="error">Lỗi giỏ hàng: {error}</div>}

      <div className="cart-layout">
        <div className="cart-list">
          {(preview?.items ?? []).map((item) => (
            <div key={item.productId} className="cart-item-row">
              <div className="cart-item-info">
                <h4>{item.productName}</h4>
                <p className="cart-item-unit-price">{Number(item.unitPrice).toLocaleString("vi-VN")} ₫</p>
              </div>

              <div className="qty-controls">
                <button
                  type="button"
                  aria-label="Giảm số lượng"
                  onClick={() =>
                    updateItemQuantity(item.productId, item.quantity - 1)
                  }
                >
                  -
                </button>
                <span className="qty-value">{item.quantity}</span>
                <button
                  type="button"
                  aria-label="Tăng số lượng"
                  onClick={() =>
                    updateItemQuantity(item.productId, item.quantity + 1)
                  }
                >
                  +
                </button>
              </div>

              <div className="cart-line-total">
                {Number(item.lineTotal).toLocaleString("vi-VN")} ₫
              </div>

              <button
                type="button"
                className="btn-delete cart-remove-btn"
                onClick={() => removeItem(item.productId)}
              >
                Xóa
              </button>
            </div>
          ))}

          {loading && <div className="loading">Đang cập nhật giỏ hàng...</div>}
        </div>

        <aside className="cart-summary">
          <h3>Tổng đơn hàng</h3>
          <div className="summary-line">
            <span>Số sản phẩm</span>
            <strong>{(preview?.items ?? []).length}</strong>
          </div>
          <div className="summary-line">
            <span>Tạm tính</span>
            <strong>{Number(preview?.totalPrice ?? 0).toLocaleString("vi-VN")} ₫</strong>
          </div>
          <div className="summary-line">
            <span>Vận chuyển</span>
            <strong>Miễn phí</strong>
          </div>
          <div className="summary-line total">
            <span>Tổng tiền</span>
            <strong>{Number(preview?.totalPrice ?? 0).toLocaleString("vi-VN")} ₫</strong>
          </div>
          <button
            className="btn-save"
            disabled={loading || !preview}
            onClick={() => navigate("/checkout")}
          >
            Tiến hành thanh toán
          </button>
        </aside>
      </div>
    </section>
  );
}
