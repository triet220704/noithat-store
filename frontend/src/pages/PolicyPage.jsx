import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";

const POLICY_CONTENT = {
  "mua-hang": {
    title: "Chính sách mua hàng",
    intro: "Nội Thất Store cam kết minh bạch trong toàn bộ quy trình đặt hàng và xác nhận đơn.",
    sections: [
      {
        heading: "1. Cách đặt hàng",
        items: [
          "Đặt trực tiếp tại website bằng cách thêm sản phẩm vào giỏ và điền thông tin nhận hàng.",
          "Đặt qua hotline khi cần tư vấn kích thước, màu sắc hoặc chất liệu cụ thể.",
          "Đơn hàng được ghi nhận sau khi hệ thống/nhân viên xác nhận thông tin thành công."
        ]
      },
      {
        heading: "2. Xác nhận đơn",
        items: [
          "Bộ phận chăm sóc khách hàng sẽ gọi hoặc nhắn xác nhận trong giờ làm việc.",
          "Đơn hàng có thể được yêu cầu xác thực lại nếu thông tin chưa rõ ràng.",
          "Đơn chưa xác nhận có thể tạm ngưng để tránh giao sai thông tin."
        ]
      }
    ]
  },
  "van-chuyen": {
    title: "Chính sách vận chuyển",
    intro: "Chúng tôi hỗ trợ giao hàng toàn quốc và thông báo rõ thời gian dự kiến trước khi chốt đơn.",
    sections: [
      {
        heading: "1. Thời gian giao hàng",
        items: [
          "Nội thành TP.HCM: 1-2 ngày làm việc.",
          "Khu vực ngoại thành và tỉnh: 2-5 ngày làm việc tùy khu vực.",
          "Một số sản phẩm theo yêu cầu có thể cần thêm thời gian chuẩn bị."
        ]
      },
      {
        heading: "2. Phí vận chuyển",
        items: [
          "Phí được tính theo khu vực giao và kích thước sản phẩm.",
          "Phí vận chuyển luôn được thông báo trước khi xác nhận đơn.",
          "Có thể áp dụng ưu đãi freeship theo chương trình từng thời điểm."
        ]
      }
    ]
  },
  "bao-hanh": {
    title: "Chính sách bảo hành",
    intro: "Sản phẩm nội thất được bảo hành theo tiêu chuẩn của nhà sản xuất và chính sách của cửa hàng.",
    sections: [
      {
        heading: "1. Điều kiện bảo hành",
        items: [
          "Sản phẩm còn trong thời hạn bảo hành được ghi trên hóa đơn/phiếu giao hàng.",
          "Lỗi kỹ thuật phát sinh từ nhà sản xuất hoặc trong quá trình lắp đặt.",
          "Có đầy đủ thông tin đơn hàng để đối chiếu."
        ]
      },
      {
        heading: "2. Trường hợp từ chối bảo hành",
        items: [
          "Hư hỏng do sử dụng sai hướng dẫn hoặc tác động ngoại lực.",
          "Sản phẩm tự ý sửa chữa, thay đổi kết cấu.",
          "Thiệt hại do thiên tai, hỏa hoạn hoặc môi trường không phù hợp."
        ]
      }
    ]
  },
  "bao-mat": {
    title: "Chính sách bảo mật",
    intro: "Nội Thất Store tôn trọng và bảo vệ quyền riêng tư của khách hàng khi truy cập và mua sắm.",
    sections: [
      {
        heading: "1. Mục đích thu thập dữ liệu",
        items: [
          "Xử lý đơn hàng, giao hàng và chăm sóc sau bán.",
          "Gửi thông báo trạng thái đơn và hỗ trợ kỹ thuật khi cần.",
          "Cải thiện chất lượng dịch vụ và trải nghiệm mua sắm."
        ]
      },
      {
        heading: "2. Cam kết bảo mật",
        items: [
          "Không mua bán hoặc chia sẻ dữ liệu khách hàng trái phép.",
          "Chỉ cung cấp thông tin cho bên vận chuyển khi phục vụ giao hàng.",
          "Áp dụng các biện pháp kỹ thuật phù hợp để bảo vệ dữ liệu."
        ]
      }
    ]
  },
  "thanh-toan": {
    title: "Chính sách thanh toán",
    intro: "Khách hàng có thể lựa chọn phương thức thanh toán linh hoạt phù hợp nhu cầu.",
    sections: [
      {
        heading: "1. Phương thức thanh toán",
        items: [
          "Thanh toán khi nhận hàng (COD) đối với khu vực hỗ trợ.",
          "Chuyển khoản ngân hàng theo thông tin xác nhận từ cửa hàng.",
          "Đặt cọc trước với sản phẩm theo kích thước hoặc màu riêng."
        ]
      },
      {
        heading: "2. Lưu ý thanh toán",
        items: [
          "Kiểm tra đúng số tiền, nội dung chuyển khoản và mã đơn.",
          "Giữ lại biên lai/chứng từ để đối chiếu khi cần.",
          "Mọi thắc mắc thanh toán vui lòng liên hệ hotline để được hỗ trợ nhanh."
        ]
      }
    ]
  }
};

const POLICY_LINKS = [
  { slug: "mua-hang", label: "Mua hàng" },
  { slug: "van-chuyen", label: "Vận chuyển" },
  { slug: "bao-hanh", label: "Bảo hành" },
  { slug: "bao-mat", label: "Bảo mật" },
  { slug: "thanh-toan", label: "Thanh toán" }
];

export default function PolicyPage() {
  const { slug } = useParams();
  const policy = POLICY_CONTENT[slug];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [slug]);

  if (!policy) {
    return (
      <section className="policy-page">
        <h2>Không tìm thấy chính sách</h2>
        <Link to="/" className="policy-back-link">Quay về cửa hàng</Link>
      </section>
    );
  }

  return (
    <section className="policy-page">
      <nav className="breadcrumb" aria-label="breadcrumb">
        <Link to="/">Trang chủ</Link>
        <span>&gt;</span>
        <Link to="/policy">Chính sách</Link>
        <span>&gt;</span>
        <span>{policy.title}</span>
      </nav>

      <h2>{policy.title}</h2>

      <p className="policy-intro">{policy.intro}</p>

      <div className="policy-sections">
        {policy.sections.map((section) => (
          <article key={section.heading} className="policy-section-card">
            <h3>{section.heading}</h3>
            <ul>
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <div className="related-policies">
        <span>Chính sách khác:</span>
        <div className="related-policy-links">
          {POLICY_LINKS.filter((item) => item.slug !== slug).map((item) => (
            <Link key={item.slug} to={`/policy/${item.slug}`}>
              {item.label}
            </Link>
          ))}
        </div>
      </div>

      <Link to="/" className="policy-back-link">Quay về cửa hàng</Link>
    </section>
  );
}
