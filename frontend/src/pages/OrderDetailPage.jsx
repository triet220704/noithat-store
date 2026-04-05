import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { getMyOrders, getOrderDetail } from "../services/ordersApi";

const ORDER_STATUS_META = {
  awaiting_payment: {
    label: "Chờ xác nhận chuyển khoản",
    note: "Shop đã nhận đơn và đang đối chiếu giao dịch chuyển khoản."
  },
  pending: {
    label: "Chờ xử lý",
    note: "Đơn hàng đã được ghi nhận và đang chờ cửa hàng xử lý."
  },
  confirmed: {
    label: "Đã xác nhận",
    note: "Cửa hàng đã xác nhận đơn hàng của bạn."
  },
  shipping: {
    label: "Đang giao hàng",
    note: "Đơn hàng đang được vận chuyển đến địa chỉ của bạn."
  },
  completed: {
    label: "Hoàn tất",
    note: "Đơn hàng đã giao thành công."
  },
  cancelled: {
    label: "Đã hủy",
    note: "Đơn hàng này đã bị hủy."
  }
};

function parsePaymentInfo(paymentMethod) {
  const value = String(paymentMethod || "").trim();
  if (!value) {
    return { label: "Chưa cập nhật", reference: "" };
  }

  if (value.startsWith("BankTransfer")) {
    const [, reference = ""] = value.split("|ref:");
    return {
      label: "Chuyển khoản ngân hàng",
      reference
    };
  }

  if (value.toUpperCase() === "COD") {
    return { label: "Thanh toán khi nhận hàng", reference: "" };
  }

  return { label: value, reference: "" };
}

export default function OrderDetailPage() {
  const { currentUser, authReady } = useAuth();
  const { orderId } = useParams();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadDetail() {
      if (!orderId) {
        setError("Không tìm thấy mã đơn hàng.");
        setLoading(false);
        return;
      }

      try {
        const result = await getOrderDetail(orderId, currentUser?.phone);
        if (!ignore) {
          setDetail(result);
        }
      } catch (err) {
        try {
          const myOrders = await getMyOrders();
          const matchedOrder = myOrders.find((order) => Number(order.orderId) === Number(orderId));

          if (!matchedOrder?.phone) {
            throw err;
          }

          const retryResult = await getOrderDetail(orderId, matchedOrder.phone);
          if (!ignore) {
            setDetail(retryResult);
          }
        } catch (retryError) {
          if (!ignore) {
            setError(retryError.message || err.message);
          }
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadDetail();

    return () => {
      ignore = true;
    };
  }, [orderId, currentUser?.phone]);

  const statusMeta = useMemo(() => {
    const normalized = String(detail?.order?.status || "pending").toLowerCase();
    return ORDER_STATUS_META[normalized] || {
      label: detail?.order?.status || "Chưa rõ",
      note: "Trạng thái đơn hàng sẽ được cập nhật sớm."
    };
  }, [detail]);

  if (!authReady) {
    return <div className="loading">Đang tải đơn hàng...</div>;
  }

  if (!currentUser) {
    return <Navigate to="/tai-khoan" replace />;
  }

  if (loading) {
    return <div className="loading">Đang tải chi tiết đơn hàng...</div>;
  }

  if (error) {
    return (
      <section className="account-page account-page-moca order-detail-page">
        <nav className="breadcrumb" aria-label="breadcrumb">
          <Link to="/">Trang chủ</Link>
          <span>&gt;</span>
          <Link to="/tai-khoan">Tài khoản</Link>
          <span>&gt;</span>
          <span>Chi tiết đơn hàng</span>
        </nav>
        <div className="empty-state">
          <p>{error}</p>
          <Link to="/tai-khoan" className="btn-add">Quay lại tài khoản</Link>
        </div>
      </section>
    );
  }

  if (!detail?.order) {
    return <Navigate to="/tai-khoan" replace />;
  }

  const paymentInfo = parsePaymentInfo(detail.order.paymentMethod);
  const items = detail.items || [];
  const payments = detail.payments || [];
  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
    0
  );

  return (
    <section className="account-page account-page-moca order-detail-page">
      <nav className="breadcrumb" aria-label="breadcrumb">
        <Link to="/">Trang chủ</Link>
        <span>&gt;</span>
        <Link to="/tai-khoan">Tài khoản</Link>
        <span>&gt;</span>
        <span>Chi tiết đơn hàng #{detail.order.orderId}</span>
      </nav>

      <section className="invoice-print-only">
        <header className="invoice-print-header">
          <div>
            <div className="invoice-brand">MOCA</div>
            <h2>Hóa đơn bán hàng</h2>
            <p>Nội thất Store - 127 Bình Lợi, Bình Thạnh, TP.HCM</p>
          </div>
          <div className="invoice-code-box">
            <span>Mã hóa đơn</span>
            <strong>#{detail.order.orderId}</strong>
            <small>{detail.order.createdAt ? new Date(detail.order.createdAt).toLocaleString("vi-VN") : "Chưa cập nhật"}</small>
          </div>
        </header>

        <div className="invoice-print-grid">
          <article className="invoice-print-card">
            <span className="invoice-card-label">Khách hàng</span>
            <strong>{currentUser.fullName || "Khách hàng"}</strong>
            <p>{detail.order.phone || "N/A"}</p>
          </article>
          <article className="invoice-print-card">
            <span className="invoice-card-label">Giao hàng</span>
            <strong>{detail.order.shippingAddress || "N/A"}</strong>
          </article>
          <article className="invoice-print-card">
            <span className="invoice-card-label">Thanh toán</span>
            <strong>{paymentInfo.label}</strong>
            {paymentInfo.reference && <p>Mã CK: {paymentInfo.reference}</p>}
          </article>
          <article className="invoice-print-card">
            <span className="invoice-card-label">Trạng thái</span>
            <strong>{statusMeta.label}</strong>
          </article>
        </div>
      </section>

      <header className="order-detail-hero">
        <div>
          <span className="section-eyebrow">CHI TIẾT ĐƠN HÀNG</span>
          <h2>Đơn hàng #{detail.order.orderId}</h2>
          <p>{statusMeta.note}</p>
        </div>
        <div className="order-detail-hero-actions">
          <span className={`order-status status-${String(detail.order.status || "pending").toLowerCase()}`}>
            {statusMeta.label}
          </span>
        </div>
      </header>

      <div className="order-detail-grid">
          <section className="order-detail-card order-detail-card-info">
          <h3>Thông tin đơn hàng</h3>
          <div className="order-detail-meta">
            <p><strong>Ngày tạo:</strong> {detail.order.createdAt ? new Date(detail.order.createdAt).toLocaleString("vi-VN") : "Chưa cập nhật"}</p>
            <p><strong>Phương thức thanh toán:</strong> {paymentInfo.label}</p>
            {paymentInfo.reference && <p><strong>Mã chuyển khoản:</strong> {paymentInfo.reference}</p>}
            <p><strong>Xác nhận thanh toán:</strong> {detail.order.status === "awaiting_payment" ? "Đang chờ shop duyệt" : "Đã xử lý"}</p>
            <p><strong>Địa chỉ giao hàng:</strong> {detail.order.shippingAddress}</p>
            <p><strong>Số điện thoại:</strong> {detail.order.phone}</p>
          </div>
        </section>

      <section className="invoice-print-only invoice-print-items">
        <h3>Danh sách sản phẩm</h3>
        <table className="invoice-print-table">
          <thead>
            <tr>
              <th>Sản phẩm</th>
              <th>SL</th>
              <th>Đơn giá</th>
              <th>Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const quantity = Number(item.quantity || 0);
              const unitPrice = Number(item.price || 0);
              return (
                <tr key={`print-${item.orderItemId}`}>
                  <td>{item.productName || `Sản phẩm #${item.productId}`}</td>
                  <td>{quantity}</td>
                  <td>{unitPrice.toLocaleString("vi-VN")} ₫</td>
                  <td>{(unitPrice * quantity).toLocaleString("vi-VN")} ₫</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="invoice-print-only invoice-print-footer">
        <div>
          <p>Cảm ơn bạn đã mua hàng tại MOCA.</p>
          <p>Hotline: 0902 985 956 - Email: noithaStore2012@gmail.com</p>
        </div>
        <div className="invoice-print-total">
          <span>Tổng tạm tính</span>
          <strong>{subtotal.toLocaleString("vi-VN")} ₫</strong>
          <span>Tổng đơn hàng</span>
          <strong>{Number(detail.order.totalPrice || 0).toLocaleString("vi-VN")} ₫</strong>
        </div>
      </section>

          <section className="order-detail-card order-detail-card-items">
          <h3>Danh sách sản phẩm</h3>
          <div className="order-detail-items">
            {items.map((item) => {
              const quantity = Number(item.quantity || 0);
              const unitPrice = Number(item.price || 0);
              return (
                <article key={item.orderItemId} className="order-detail-item">
                  <div>
                    <strong>{item.productName || `Sản phẩm #${item.productId}`}</strong>
                    <p>Mã sản phẩm: {item.productId}</p>
                  </div>
                  <div className="order-detail-item-prices">
                    <span>x{quantity}</span>
                    <strong>{(unitPrice * quantity).toLocaleString("vi-VN")} ₫</strong>
                    <small>{unitPrice.toLocaleString("vi-VN")} ₫ / sản phẩm</small>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

          <section className="order-detail-card order-detail-card-payment">
          <h3>Thanh toán</h3>
          <div className="order-detail-meta">
            <p><strong>Tổng tạm tính:</strong> {subtotal.toLocaleString("vi-VN")} ₫</p>
            <p><strong>Tổng đơn hàng:</strong> {Number(detail.order.totalPrice || 0).toLocaleString("vi-VN")} ₫</p>
            <p><strong>Trạng thái:</strong> {statusMeta.label}</p>
          </div>
          {payments.length > 0 && (
            <div className="order-detail-payment-list">
              {payments.map((payment) => (
                <div key={payment.paymentId} className="order-detail-payment-item">
                  <span>#{payment.paymentId}</span>
                  <strong>{parsePaymentInfo(payment.method).label}</strong>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}