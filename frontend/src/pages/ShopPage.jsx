import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { getProducts, getCategories } from "../services/productsApi";
import { useCart } from "../contexts/CartContext";
import ProductCard from "../components/ProductCard";

export default function ShopPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const isHomePage = location.pathname === "/";
  const { addItem } = useCart();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addedProductId, setAddedProductId] = useState(null);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterMessage, setNewsletterMessage] = useState("");
  const [newsletterLoading, setNewsletterLoading] = useState(false);

  useEffect(() => {
    setSearchQuery(searchParams.get("q") || "");
    setSortBy(searchParams.get("sort") || "default");
    const categoryParam = searchParams.get("cat");
    setSelectedCategory(categoryParam ? Number(categoryParam) : null);
  }, [searchParams]);

  useEffect(() => {
    let ignore = false;

    async function loadData() {
      try {
        const [productData, categoryData] = await Promise.all([
          getProducts(),
          getCategories()
        ]);

        if (!ignore) {
          setProducts(productData);
          setCategories(categoryData);
          setFilteredProducts(productData);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadData();
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let result = [...products];

    if (selectedCategory) {
      result = result.filter((product) => product.categoryId === selectedCategory);
    }

    if (searchQuery) {
      result = result.filter((product) =>
        product.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (sortBy === "price-asc") {
      result.sort((left, right) => Number(left.price) - Number(right.price));
    }

    if (sortBy === "price-desc") {
      result.sort((left, right) => Number(right.price) - Number(left.price));
    }

    setFilteredProducts(result);
  }, [selectedCategory, searchQuery, sortBy, products]);

  useEffect(() => {
    if (!isHomePage || loading) {
      return;
    }

    if (location.hash !== "#ban-chay-tuan-nay") {
      return;
    }

    const target = document.getElementById("ban-chay-tuan-nay");
    if (!target) {
      return;
    }

    window.requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [isHomePage, loading, location.hash]);

  const featuredProducts = useMemo(
    () => [...products].sort((a, b) => Number(b.stock) - Number(a.stock)).slice(0, 6),
    [products]
  );

  const topMaterials = useMemo(
    () => {
      const counts = products.reduce((acc, item) => {
        const key = (item.material || "Nội thất")
          .toString()
          .trim()
          .toLowerCase();
        if (!key) {
          return acc;
        }
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {});

      return Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2)
        .map(([name]) => name.charAt(0).toUpperCase() + name.slice(1));
    },
    [products]
  );

  const statsTickerItems = useMemo(
    () => [
      { value: "100%", label: "Gỗ tự nhiên" },
      { value: "150", label: "Sản phẩm" },
      { value: "15+", label: "Năm kinh nghiệm" },
      { value: "50K+", label: "Khách hàng" }
    ],
    []
  );

  const selectedCategoryName = useMemo(() => {
    if (!selectedCategory) {
      return "Tất cả danh mục";
    }
    return categories.find((cat) => cat.id === selectedCategory)?.name || "Tất cả danh mục";
  }, [categories, selectedCategory]);

  const inStockCount = useMemo(
    () => filteredProducts.filter((product) => Number(product.stock) > 0).length,
    [filteredProducts]
  );

  const updateSearchParams = (nextQuery, nextSort, nextCategory = selectedCategory) => {
    const nextParams = {};
    if (nextQuery.trim()) {
      nextParams.q = nextQuery;
    }
    if (nextSort !== "default") {
      nextParams.sort = nextSort;
    }
    if (nextCategory) {
      nextParams.cat = String(nextCategory);
    }
    setSearchParams(nextParams);
  };

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    
    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!newsletterEmail.trim()) {
      setNewsletterMessage({ type: "error", text: "Vui lòng nhập email" });
      return;
    }
    if (!emailRegex.test(newsletterEmail)) {
      setNewsletterMessage({ type: "error", text: "Email không hợp lệ" });
      return;
    }

    // Show success message
    setNewsletterLoading(true);
    setNewsletterMessage({ type: "success", text: "Cảm ơn bạn! Vui lòng kiểm tra email." });
    setNewsletterEmail("");
    
    setTimeout(() => {
      setNewsletterLoading(false);
      setNewsletterMessage("");
    }, 3000);
  };

  const handleAddToCart = (product) => {
    if (Number(product.stock) <= 0) {
      return;
    }

    addItem(product.id, 1);
    setAddedProductId(product.id);
    window.setTimeout(() => {
      setAddedProductId((prev) => (prev === product.id ? null : prev));
    }, 1200);
  };

  const handleBuyNow = (product) => {
    if (Number(product.stock) <= 0) {
      return;
    }

    addItem(product.id, 1);
    navigate("/checkout");
  };

  if (loading) return <div className="loading">Đang tải sản phẩm...</div>;
  if (error) return <div className="error">Lỗi kết nối API: {error}</div>;

  return (
    <section className={`shop ${isHomePage ? "shop-home" : ""}`.trim()}>
      {isHomePage && (
        <div className="shop-home-moca">
          <section className="hero-banner hero-interior-bg">
            <div className="hero-copy">
              <span className="hero-kicker">Moca Decor</span>
              <h2>Không gian sống tinh gọn, sang và ấm theo chuẩn MOCA.</h2>
              <p>
                Từ phòng khách đến phòng ngủ, mọi sản phẩm được tuyển chọn theo tone màu tự nhiên,
                chất liệu bền đẹp và dễ phối cho căn hộ hiện đại.
              </p>
              <div className="hero-actions">
                <Link to="/san-pham" className="btn-add">Khám phá ngay</Link>
                <Link to="/lien-he" className="hero-link-secondary">Xem Thông Tin Liên Hệ</Link>
              </div>
            </div>
            <div className="hero-panel">
              <div className="hero-stat-card">
                <strong>{products.length}+</strong>
                <span>Sản phẩm nội thất</span>
              </div>
              <div className="hero-stat-card accent">
                <strong>15+</strong>
                <span>Năm kinh nghiệm</span>
              </div>
            </div>
          </section>

          <div className="moca-stats-strip" aria-label="thống kê nổi bật">
            <div className="moca-stats-track">
              {[0, 1, 2].map((groupIndex) => (
                <div
                  key={`ticker-group-${groupIndex}`}
                  className="moca-stats-group"
                  aria-hidden={groupIndex > 0}
                >
                  {statsTickerItems.map((item, idx) => (
                    <div key={`${item.value}-${groupIndex}-${idx}`} className="moca-stat-item">
                      <strong>{item.value}</strong>
                      <span>{item.label}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <section className="home-section category-showcase moca-block">
            <div className="section-heading-row moca-category-head">
              <div className="moca-category-title-wrap">
                <span className="section-eyebrow">MỘCA DECO</span>
                <h3>Danh Mục Sản Phẩm</h3>
                <p>Chọn nhanh theo không gian và nhu cầu để xem đúng nhóm sản phẩm bạn cần.</p>
              </div>
              <Link to="/san-pham" className="moca-category-link">Xem toàn bộ</Link>
            </div>
            <div className="category-showcase-grid">
              {categories.map((category, idx) => {
                const blurbs = [
                  "Tinh gọn cho phòng khách hiện đại",
                  "Êm ái và cân bằng cho phòng ngủ",
                  "Tối ưu hiệu suất góc làm việc",
                  "Sắp xếp lưu trữ ngăn nắp mỗi ngày"
                ];
                const categoryProducts = products.filter((p) => p.categoryId === category.id);
                const productCount = categoryProducts.length;
                const categoryImage = categoryProducts.find((p) => Boolean(p.imageUrl))?.imageUrl || "";
                return (
                  <button
                    key={category.id}
                    className={`category-showcase-card cat-color-${(idx % 4) + 1}`}
                    onClick={() => {
                      navigate(`/san-pham?cat=${category.id}`);
                    }}
                  >
                    <div className="category-showcase-media" aria-hidden="true">
                      {categoryImage ? (
                        <img src={categoryImage} alt={category.name} loading="lazy" />
                      ) : null}
                    </div>
                    <div className="category-showcase-content">
                      <div className="category-showcase-top">
                        <span className="category-showcase-count">{productCount} sản phẩm</span>
                      </div>
                      <div className="category-showcase-text">
                        <strong>{category.name}</strong>
                        <p>{blurbs[idx % blurbs.length]}</p>
                      </div>
                      <span className="category-showcase-arrow" aria-hidden="true">→</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section id="ban-chay-tuan-nay" className="home-section section-featured moca-block">
            <div className="section-heading-row">
              <div>
                <span className="section-eyebrow">SẢN PHẨM</span>
                <h3>Sản Phẩm Nổi Bật</h3>
              </div>
              <Link to="/san-pham">Xem tất cả</Link>
            </div>
            <div className="product-grid featured-grid staggered-grid">
              {featuredProducts.map((product, idx) => (
                <div key={product.id} className={`featured-item-${(idx % 6) + 1}`}>
                  <ProductCard
                    product={product}
                    onAddToCart={handleAddToCart}
                    onBuyNow={handleBuyNow}
                    isAdded={addedProductId === product.id}
                    showMeta={false}
                  />
                </div>
              ))}
            </div>
          </section>

          <section className="home-section moca-about moca-block">
            <article className="moca-about-copy">
              <span className="section-eyebrow">GIỚI THIỆU</span>
              <h3>Về Chúng Tôi</h3>
              <p>
                MOCA là điểm đến cho nội thất cao cấp với triết lý sống hiện đại, tối giản và bền
                vững. Chúng tôi tập trung vào trải nghiệm chọn đồ nhanh, đẹp và phù hợp gu mỗi gia
                đình Việt.
              </p>
              <div className="moca-feature-list">
                <span>✓ 100% vật liệu chuẩn</span>
                <span>✓ Giao hàng toàn quốc</span>
                <span>✓ Bảo hành 24 tháng</span>
                <span>✓ Thiết kế riêng</span>
              </div>
            </article>
            <article className="moca-about-card">
              <div className="moca-about-card-inner">
                <span>🏠</span>
                <strong>Showroom MOCA</strong>
                <p>Trải nghiệm không gian sống thật.</p>
              </div>
              <div className="moca-about-badge">15+</div>
            </article>
          </section>

          <section className="home-section moca-newsletter">
            <h3>Nhận Ưu Đãi Đặc Biệt</h3>
            <p>Đăng ký để nhận thông tin khuyến mãi và bộ sưu tập mới nhất</p>
            <form className="newsletter-form" onSubmit={handleNewsletterSubmit}>
              <input 
                type="email" 
                placeholder="Nhập email của bạn" 
                aria-label="Email" 
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                disabled={newsletterLoading}
              />
              <button type="submit" className="btn-add" disabled={newsletterLoading}>
                {newsletterLoading ? "Đang xử lý..." : "Đăng ký"}
              </button>
            </form>
            {newsletterMessage && (
              <div className={`newsletter-message newsletter-message-${newsletterMessage.type}`}>
                {newsletterMessage.text}
              </div>
            )}
          </section>

          <section className="home-section moca-contact-grid">
            <article className="moca-contact-item">
              <strong>Showroom</strong>
              <span>127 Bình Lợi, Bình Thạnh, TP.HCM</span>
            </article>
            <article className="moca-contact-item">
              <strong>Hotline</strong>
              <span>0902 985 956 (8:00 - 22:00)</span>
            </article>
            <article className="moca-contact-item">
              <strong>Email</strong>
              <span>noithatstore2012@gmail.com</span>
            </article>
          </section>

          <div className="moca-material-line">
            <span>Chất liệu được ưa chuộng:</span>
            <strong>{topMaterials[0] || "Gỗ sồi"}</strong>
            <strong>{topMaterials[1] || "Vải nỉ"}</strong>
          </div>
        </div>
      )}

      {!isHomePage && (
        <nav className="breadcrumb" aria-label="breadcrumb">
          <Link to="/">Trang chủ</Link>
          <span>&gt;</span>
          <span>Sản phẩm</span>
        </nav>
      )}

      {!isHomePage && (
      <>
      <section className="product-page-shell">
        <header className="product-page-hero">
          <div>
            <span className="section-eyebrow">MOCA COLLECTION</span>
            <h2>Trang sản phẩm</h2>
            <p className="section-subtitle">Khám phá bộ sưu tập nội thất theo nhu cầu, chất liệu và mức giá phù hợp.</p>
          </div>
          <div className="product-page-hero-meta">
            <span>{filteredProducts.length} sản phẩm</span>
            <span>{inStockCount} còn hàng</span>
            <span>{selectedCategoryName}</span>
          </div>
        </header>

        <div className="product-page-layout">
          <aside className="product-page-sidebar">
            <h3>Danh mục</h3>
            <div className="product-page-category-list">
              <button
                className={!selectedCategory ? "filter-btn active" : "filter-btn"}
                onClick={() => {
                  setSelectedCategory(null);
                  updateSearchParams(searchQuery, sortBy, null);
                }}
              >
                Tất cả
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  className={selectedCategory === cat.id ? "filter-btn active" : "filter-btn"}
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    updateSearchParams(searchQuery, sortBy, cat.id);
                  }}
                >
                  {cat.name}
                </button>
              ))}
            </div>
            <div className="product-page-materials">
              <span>Chất liệu nổi bật</span>
              <strong>{topMaterials[0] || "Gỗ sồi"}</strong>
              <strong>{topMaterials[1] || "Vải nỉ"}</strong>
            </div>
          </aside>

          <div className="product-page-main">
            <div className="shop-toolbar product-page-toolbar">
              <input
                type="text"
                placeholder="Tìm kiếm sản phẩm..."
                className="search-input"
                value={searchQuery}
                onChange={(e) => {
                  const nextQuery = e.target.value;
                  setSearchQuery(nextQuery);
                  updateSearchParams(nextQuery, sortBy, selectedCategory);
                }}
              />
              <select
                className="order-filter-select product-page-sort"
                value={sortBy}
                onChange={(e) => {
                  const nextSort = e.target.value;
                  setSortBy(nextSort);
                  updateSearchParams(searchQuery, nextSort, selectedCategory);
                }}
              >
                <option value="default">Sắp xếp mặc định</option>
                <option value="price-asc">Giá tăng dần</option>
                <option value="price-desc">Giá giảm dần</option>
              </select>
            </div>

            <div className="product-count">Hiển thị {filteredProducts.length} sản phẩm</div>

            <div className="product-grid product-page-grid">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAddToCart={handleAddToCart}
                  onBuyNow={handleBuyNow}
                  isAdded={addedProductId === product.id}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {filteredProducts.length === 0 && (
        <div className="empty-state product-page-empty">
          <p>Không tìm thấy sản phẩm phù hợp với bộ lọc hiện tại.</p>
        </div>
      )}
      </>
      )}
    </section>
  );
}
