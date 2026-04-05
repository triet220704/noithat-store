import { Link } from "react-router-dom";

const POLICY_LINKS = [
  { slug: "mua-hang", label: "Chính sách mua hàng" },
  { slug: "van-chuyen", label: "Chính sách vận chuyển" },
  { slug: "bao-hanh", label: "Chính sách bảo hành" },
  { slug: "bao-mat", label: "Chính sách bảo mật" },
  { slug: "thanh-toan", label: "Chính sách thanh toán" }
];

export default function PolicyIndexPage() {
  return (
    <section className="policy-page">
      <nav className="breadcrumb" aria-label="breadcrumb">
        <Link to="/">Trang chủ</Link>
        <span>&gt;</span>
        <span>Chính sách</span>
      </nav>

      <h2>Trung tâm chính sách</h2>
      <p className="policy-intro">
        Tất cả chính sách tại Nội Thất Store được công khai để khách hàng dễ theo dõi
        trước và sau khi đặt hàng.
      </p>

      <div className="policy-sections">
        {POLICY_LINKS.map((policy) => (
          <article key={policy.slug} className="policy-section-card">
            <h3>{policy.label}</h3>
            <Link className="policy-read-link" to={`/policy/${policy.slug}`}>
              Xem chi tiết
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
