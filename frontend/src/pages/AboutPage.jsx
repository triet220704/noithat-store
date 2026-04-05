import { Link } from "react-router-dom";

export default function AboutPage() {
  return (
    <section className="about-moca-page">
      <nav className="breadcrumb" aria-label="breadcrumb">
        <Link to="/">Trang chủ</Link>
        <span className="divider">/</span>
        <span>Giới thiệu</span>
      </nav>

      <header className="about-moca-hero">
        <div className="about-moca-hero-copy">
          <span className="about-moca-kicker">MOCA INTERIOR</span>
          <h1>Kiến tạo không gian sống tinh gọn, ấm và bền vững.</h1>
          <p>
            MOCA đồng hành cùng gia đình Việt từ tư vấn phong cách, chọn vật liệu đến giao lắp hoàn chỉnh.
            Mỗi thiết kế đều ưu tiên tính ứng dụng, độ bền và cảm giác dễ chịu khi sống mỗi ngày.
          </p>
          <div className="about-moca-actions">
            <Link to="/san-pham" className="btn-add">Xem bộ sưu tập</Link>
            <Link to="/lien-he" className="about-moca-link">Đặt lịch tư vấn</Link>
          </div>
        </div>
        <div className="about-moca-hero-stats">
          <article>
            <strong>15+</strong>
            <span>Năm kinh nghiệm</span>
          </article>
          <article>
            <strong>150+</strong>
            <span>Mẫu nội thất</span>
          </article>
          <article>
            <strong>50K+</strong>
            <span>Khách hàng</span>
          </article>
        </div>
      </header>

      <section className="about-moca-story">
        <h2>Câu chuyện thương hiệu</h2>
        <p>
          Từ một xưởng nội thất nhỏ, MOCA phát triển thành hệ sinh thái mua sắm và tư vấn nội thất trực tuyến.
          Chúng tôi tin rằng một căn nhà đẹp không cần quá cầu kỳ, mà cần đúng tỷ lệ, đúng chất liệu và đúng nhu cầu sử dụng.
        </p>
        <p>
          Nếu bạn muốn bắt đầu nhanh, hãy ghé danh mục
          <Link to="/#ban-chay-tuan-nay" className="about-moca-inline-link"> sản phẩm nổi bật </Link>
          để xem các thiết kế được chọn nhiều nhất trong tuần.
        </p>
      </section>

      <section className="about-moca-values">
        <article className="about-moca-value-card">
          <h3>Tầm nhìn</h3>
          <p>Trở thành thương hiệu nội thất đáng tin cậy, giúp mọi gia đình Việt dễ dàng nâng cấp không gian sống.</p>
        </article>
        <article className="about-moca-value-card">
          <h3>Sứ mệnh</h3>
          <p>Kết hợp thẩm mỹ hiện đại và công năng thực tế để tạo nên sản phẩm đẹp, bền, dễ ứng dụng mỗi ngày.</p>
        </article>
        <article className="about-moca-value-card">
          <h3>Cam kết</h3>
          <p>Minh bạch chất liệu, giá rõ ràng, bảo hành đầy đủ và hỗ trợ nhanh trong suốt quá trình sử dụng.</p>
        </article>
      </section>

      <section className="about-moca-process">
        <h2>Quy trình làm việc tại MOCA</h2>
        <div className="about-moca-process-grid">
          <article>
            <span>01</span>
            <h4>Tiếp nhận nhu cầu</h4>
            <p>Ghi nhận diện tích, phong cách và ngân sách để xây dựng hướng đề xuất phù hợp.</p>
          </article>
          <article>
            <span>02</span>
            <h4>Đề xuất giải pháp</h4>
            <p>Gợi ý sản phẩm theo từng khu vực sử dụng, màu sắc và chất liệu đồng nhất.</p>
          </article>
          <article>
            <span>03</span>
            <h4>Giao lắp hoàn thiện</h4>
            <p>Kiểm tra chất lượng, giao hàng đúng hẹn và hỗ trợ lắp đặt để hoàn thiện tổng thể.</p>
          </article>
        </div>
      </section>

      <section className="about-moca-cta">
        <h2>Sẵn sàng nâng cấp không gian sống của bạn?</h2>
        <p>Liên hệ MOCA để nhận tư vấn nhanh và danh mục sản phẩm phù hợp với phong cách riêng của bạn.</p>
        <div className="about-moca-actions">
          <Link to="/lien-he" className="btn-add">Liên hệ ngay</Link>
          <Link to="/san-pham" className="about-moca-link">Xem sản phẩm</Link>
        </div>
      </section>
    </section>
  );
}
