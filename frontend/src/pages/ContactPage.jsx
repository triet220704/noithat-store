import { Link } from "react-router-dom";

export default function ContactPage() {
  return (
    <section className="info-page">
      <nav className="breadcrumb" aria-label="breadcrumb">
        <Link to="/">Trang chủ</Link>
        <span>&gt;</span>
        <span>Liên hệ</span>
      </nav>

      <h2>Liên hệ</h2>
      <p>
        Cần tư vấn sản phẩm, báo giá theo bộ hoặc hỗ trợ đơn hàng? Đội ngũ Nội Thất Store
        luôn sẵn sàng hỗ trợ bạn.
      </p>

      <div className="contact-list">
        <p><strong>Hotline:</strong> 0902 985 956 - 0911 68 00 68</p>
        <p><strong>Điện thoại:</strong> 028.3767.0740</p>
        <p><strong>Email:</strong> noithatStore@gmail.com</p>
        <p><strong>Địa chỉ:</strong> 127 Bình Lợi, Phường 13, Bình Thạnh, TP.HCM</p>
        <p><strong>Giờ làm việc:</strong> 08:00 - 20:30 (Thứ 2 đến Chủ nhật)</p>
      </div>

      <section className="contact-map-block" aria-label="Bản đồ showroom nội thất nổi tiếng">
        <p>
          Bạn có thể tham khảo vị trí showroom <strong>Nhà Xinh</strong> để tiện ghé xem trực tiếp
          các mẫu nội thất cao cấp và xu hướng thiết kế mới.
        </p>
        <p>
          <strong>Địa chỉ showroom:</strong> 236A Võ Văn Kiệt, Phường Cô Giang, Quận 1, TP.HCM.
        </p>
        <div className="contact-map-frame-wrap">
          <iframe
            className="contact-map-frame"
            title="Bản đồ showroom Nhà Xinh TP.HCM"
            src="https://www.google.com/maps?q=Nh%C3%A0%20Xinh%2C%20236A%20V%C3%B5%20V%C4%83n%20Ki%E1%BB%87t%2C%20Ph%C6%B0%E1%BB%9Dng%20C%C3%B4%20Giang%2C%20Qu%E1%BA%ADn%201%2C%20TP.HCM&output=embed"
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
        <a
          className="contact-map-link"
          href="https://www.google.com/maps/search/?api=1&query=Nh%C3%A0%20Xinh%2C%20236A%20V%C3%B5%20V%C4%83n%20Ki%E1%BB%87t%2C%20Ph%C6%B0%E1%BB%9Dng%20C%C3%B4%20Giang%2C%20Qu%E1%BA%ADn%201%2C%20TP.HCM"
          target="_blank"
          rel="noreferrer"
        >
          Mở bản đồ toàn màn hình
        </a>
      </section>

      <p className="contact-note">
        Bạn cũng có thể để lại yêu cầu qua fanpage hoặc Zalo, chúng tôi phản hồi trong ngày.
      </p>
    </section>
  );
}
