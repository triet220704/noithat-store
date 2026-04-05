import { Link } from "react-router-dom";

function renderStars(average) {
  const value = Number(average || 0);
  const rounded = Math.round(value);
  return Array.from({ length: 5 }, (_, index) => index < rounded);
}

export default function ProductCard({
  product,
  onAddToCart,
  onBuyNow,
  isAdded,
  badge,
  showMeta = true,
  className = ""
}) {
  const stars = renderStars(product.averageRating);
  const ratingValue = Number(product.averageRating || 0).toFixed(1);
  const reviewCount = Number(product.reviewCount || 0);

  const stock = Number(product.stock || 0);
  const stockBadge = stock === 0
    ? { label: "Hết hàng", className: "badge badge-danger" }
    : stock < 5
      ? { label: "Sắp hết", className: "badge badge-warning" }
      : null;

  const badgeNode = badge
    ? <span className={`badge badge-hot ${badge.className || ""}`.trim()}>{badge.label}</span>
    : stockBadge
      ? <span className={stockBadge.className}>{stockBadge.label}</span>
      : null;

  return (
    <article className={`product-card ${className}`.trim()}>
      <Link to={`/product/${product.id}`} className="product-card-link">
        <div className="product-image">
          {product.imageUrl ? (
            <img className="product-image-tag" src={product.imageUrl} alt={product.name} loading="lazy" />
          ) : (
            <div className="placeholder-image">
              <span>📦</span>
            </div>
          )}
          {badgeNode}
        </div>

        <div className="product-info">
          <h3>{product.name}</h3>
          <p className="product-price">
            <span className="price-value">{Number(product.price).toLocaleString("vi-VN")}</span>
            <span className="price-currency">₫</span>
          </p>

          <div className="product-rating-inline" aria-label={`Đánh giá ${ratingValue} trên 5`}>
            <span className="rating-stars-modern">
              {stars.map((filled, index) => (
                <span key={`${product.id}-star-${index}`} className={filled ? "star-filled" : "star-empty"}>★</span>
              ))}
            </span>
            <span className="rating-value">{ratingValue}</span>
            <span className="rating-count">({reviewCount})</span>
          </div>

          {showMeta && (
            <div className="product-meta">
              <span className="meta-item">
                <strong>Chất liệu:</strong> {product.material || "N/A"}
              </span>
              <span className="meta-item">
                <strong>Màu:</strong> {product.color || "N/A"}
              </span>
              <span className="meta-item">
                <strong>Tồn kho:</strong> {product.stock}
              </span>
            </div>
          )}
        </div>
      </Link>

      <div className="product-card-cta">
        <div className="product-card-cta-row">
        <button
          type="button"
          className={isAdded ? "product-add-btn is-added" : "product-add-btn"}
          onClick={() => onAddToCart(product)}
          disabled={stock <= 0}
        >
          <span className="btn-label">
            {stock <= 0 ? "Hết hàng" : isAdded ? "Đã thêm" : "Thêm giỏ"}
          </span>
          <span className={isAdded ? "btn-icon pop" : "btn-icon"} aria-hidden="true">🛒</span>
        </button>
        {onBuyNow && (
          <button
            type="button"
            className="product-buy-now-btn"
            onClick={() => onBuyNow(product)}
            disabled={stock <= 0}
          >
            Mua ngay
          </button>
        )}
        </div>
      </div>
    </article>
  );
}