import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { fetchJson } from "../services/apiClient";
import { useCart } from "../contexts/CartContext";
import { useAuth } from "../contexts/AuthContext";
import { createReview, getProductReviews } from "../services/reviewsApi";

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [reviews, setReviews] = useState([]);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: "" });
  const { items, addItem } = useCart();
  const { currentUser } = useAuth();

  useEffect(() => {
    async function loadProduct() {
      try {
        const data = await fetchJson(`/products/${id}`);
        setProduct(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadProduct();
  }, [id]);

  useEffect(() => {
    let ignore = false;

    async function loadReviews() {
      try {
        const data = await getProductReviews(id);
        if (!ignore) {
          setReviews(data);
        }
      } catch {
        if (!ignore) {
          setReviews([]);
        }
      }
    }

    loadReviews();

    return () => {
      ignore = true;
    };
  }, [id]);

  const existingCartItem = items.find((item) => item.productId === product?.id);
  const inCartQuantity = Number(existingCartItem?.quantity || 0);
  const stock = Number(product?.stock || 0);
  const remainingStock = Math.max(0, stock - inCartQuantity);
  const maxQuantity = Math.max(1, remainingStock);
  const reviewStars = useMemo(
    () => `${"★".repeat(Math.round(Number(product?.averageRating || 0)))}${"☆".repeat(5 - Math.round(Number(product?.averageRating || 0)))}`,
    [product?.averageRating]
  );

  useEffect(() => {
    if (quantity > maxQuantity) {
      setQuantity(maxQuantity);
    }
  }, [quantity, maxQuantity]);

  if (loading) return <div className="loading">Đang tải...</div>;
  if (error) return <div className="error">Lỗi: {error}</div>;
  if (!product) return <div className="error">Không tìm thấy sản phẩm</div>;

  const handleQuantityChange = (nextValue) => {
    const parsed = Number(nextValue);
    if (!Number.isFinite(parsed)) {
      setQuantity(1);
      return;
    }

    const clamped = Math.min(Math.max(1, Math.floor(parsed)), maxQuantity);
    setQuantity(clamped);
  };

  const handleSubmitReview = async (event) => {
    event.preventDefault();
    if (!currentUser) {
      setNotice("Vui lòng đăng nhập để gửi đánh giá");
      return;
    }

    try {
      await createReview({
        productId: product.id,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment
      });
      setReviewForm({ rating: 5, comment: "" });
      setNotice("Đánh giá đã được gửi và đang chờ duyệt");
    } catch (err) {
      setNotice(err.message);
    }
  };

  return (
    <section className="product-detail">
      <button className="back-btn" onClick={() => navigate("/")}>
        ← Quay lại
      </button>

      <div className="detail-container">
        <div className="detail-image">
          {product.imageUrl ? (
            <img
              className="detail-image-tag"
              src={product.imageUrl}
              alt={product.name}
            />
          ) : (
            <div className="placeholder-image-large">
              <span>📦</span>
            </div>
          )}
        </div>

        <div className="detail-info">
          <h1>{product.name}</h1>
          <p className="detail-price">
            {Number(product.price).toLocaleString("vi-VN")} ₫
          </p>

          <div className="detail-section">
            <h3>Mô tả</h3>
            <p>{product.description || "Chưa có mô tả"}</p>
          </div>

          <div className="detail-specs">
            <h3>Thông số kỹ thuật</h3>
            <table className="specs-table">
              <tbody>
                <tr>
                  <td><strong>Chất liệu</strong></td>
                  <td>{product.material || "N/A"}</td>
                </tr>
                <tr>
                  <td><strong>Màu sắc</strong></td>
                  <td>{product.color || "N/A"}</td>
                </tr>
                <tr>
                  <td><strong>Tồn kho</strong></td>
                  <td>
                    {product.stock > 0 ? (
                      <span className="stock-available">{product.stock} sản phẩm</span>
                    ) : (
                      <span className="stock-out">Hết hàng</span>
                    )}
                  </td>
                </tr>
                <tr>
                  <td><strong>Đánh giá</strong></td>
                  <td>
                    {Number(product.reviewCount || 0) > 0
                      ? `${reviewStars} ${Number(product.averageRating || 0).toFixed(1)} / 5 (${product.reviewCount} đánh giá)`
                      : "Chưa có đánh giá"}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {product.stock > 0 && (
            <div className="detail-quantity-wrap">
              <label htmlFor="detail-quantity-input">Số lượng</label>
              <div className="qty-controls detail-qty-controls">
                <button
                  type="button"
                  onClick={() => handleQuantityChange(quantity - 1)}
                  disabled={quantity <= 1}
                >
                  -
                </button>
                <input
                  id="detail-quantity-input"
                  type="number"
                  min={1}
                  max={maxQuantity}
                  value={quantity}
                  onChange={(e) => handleQuantityChange(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => handleQuantityChange(quantity + 1)}
                  disabled={quantity >= maxQuantity || remainingStock === 0}
                >
                  +
                </button>
              </div>
              <p className="cart-stock-note">
                Trong giỏ: {inCartQuantity} | Còn có thể thêm: {remainingStock}
              </p>
            </div>
          )}

          <button
            className="add-to-cart-btn"
            disabled={product.stock === 0 || remainingStock === 0}
            onClick={() => {
              addItem(product.id, quantity);
              setNotice(`Đã thêm ${quantity} sản phẩm vào giỏ hàng`);
            }}
          >
            {product.stock > 0
              ? remainingStock > 0
                ? "Thêm vào giỏ hàng"
                : "Đã đạt giới hạn tồn kho"
              : "Hết hàng"}
          </button>
          {notice && <p className="cart-notice">{notice}</p>}
        </div>
      </div>

      <section className="detail-reviews-section">
        <div className="section-heading-row">
          <div>
            <span className="section-eyebrow">Đánh giá sản phẩm</span>
            <h3>Nhận xét từ khách hàng</h3>
          </div>
        </div>

        {reviews.length === 0 ? (
          <div className="empty-state">
            <p>Chưa có đánh giá nào được hiển thị.</p>
          </div>
        ) : (
          <div className="review-list">
            {reviews.map((review) => (
              <article key={review.id} className="review-card">
                <div className="review-card-top">
                  <strong>{review.userName}</strong>
                  <span>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span>
                </div>
                <p>{review.comment}</p>
                <small>{new Date(review.createdAt).toLocaleDateString("vi-VN")}</small>
              </article>
            ))}
          </div>
        )}

        <form className="review-form" onSubmit={handleSubmitReview}>
          <h4>Gửi đánh giá của bạn</h4>
          <div className="form-row">
            <div className="form-group">
              <label>Số sao</label>
              <select
                value={reviewForm.rating}
                onChange={(event) =>
                  setReviewForm((prev) => ({ ...prev, rating: event.target.value }))
                }
              >
                <option value={5}>5 sao</option>
                <option value={4}>4 sao</option>
                <option value={3}>3 sao</option>
                <option value={2}>2 sao</option>
                <option value={1}>1 sao</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>Nhận xét</label>
            <textarea
              required
              value={reviewForm.comment}
              onChange={(event) =>
                setReviewForm((prev) => ({ ...prev, comment: event.target.value }))
              }
              placeholder="Chia sẻ cảm nhận về chất liệu, màu sắc và trải nghiệm sử dụng"
            />
          </div>
          <button type="submit" className="btn-save">Gửi đánh giá</button>
        </form>
      </section>
    </section>
  );
}
