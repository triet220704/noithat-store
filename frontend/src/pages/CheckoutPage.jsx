import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../contexts/CartContext";
import { useAuth } from "../contexts/AuthContext";
import { checkoutOrder, getOrderTracking, previewCart } from "../services/ordersApi";

const BANK_ACCOUNT = {
  bankName: "BIDV",
  bankCode: "BIDV",
  accountNumber: "7010883608",
  accountHolder: "LAM MINH TRIET",
  branch: "BIDV-PGD An Chau"
};
const STATIC_QR_IMAGE = "/payments/idv-7010883608.jpg";

function buildVietQrUrl(amount, transferReference) {
  const sanitizedAmount = Number.isFinite(amount) && amount > 0 ? Math.round(amount) : 0;
  const note = transferReference
    ? `NTS ${transferReference}`
    : "Thanh toán đơn hàng Nội Thất Store";
  const encodedNote = encodeURIComponent(note);
  return `https://img.vietqr.io/image/${BANK_ACCOUNT.bankCode}-${BANK_ACCOUNT.accountNumber}-compact2.png?amount=${sanitizedAmount}&addInfo=${encodedNote}&accountName=${encodeURIComponent(BANK_ACCOUNT.accountHolder)}`;
}

export default function CheckoutPage() {
  const { items, clearCart } = useCart();
  const { currentUser } = useAuth();
  const [preview, setPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);
  const [tracking, setTracking] = useState(null);
  const [trackingError, setTrackingError] = useState("");
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingUnavailable, setTrackingUnavailable] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState(null);
  const [copiedField, setCopiedField] = useState("");
  const [useGeneratedQr, setUseGeneratedQr] = useState(false);
  const [transferReference] = useState(() => `DH${Date.now().toString().slice(-8)}`);
  const [form, setForm] = useState({
    fullName: currentUser?.fullName || "",
    email: currentUser?.email || "",
    shippingAddress: "",
    phone: currentUser?.phone || "",
    paymentMethod: "COD",
    transferConfirmed: false
  });

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      fullName: currentUser?.fullName || prev.fullName,
      email: currentUser?.email || prev.email,
      phone: currentUser?.phone || prev.phone
    }));
  }, [currentUser]);

  useEffect(() => {
    let ignore = false;

    async function loadPreview() {
      if (items.length === 0) {
        setPreview(null);
        return;
      }

      try {
        const result = await previewCart(items);
        if (!ignore) {
          setPreview(result);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message);
        }
      }
    }

    loadPreview();

    return () => {
      ignore = true;
    };
  }, [items]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (items.length === 0) {
      return;
    }

    if (form.paymentMethod === "BankTransfer" && !form.transferConfirmed) {
      setError("Vui lòng xác nhận đã chuyển khoản trước khi đặt hàng.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const result = await checkoutOrder({
        shippingAddress: form.shippingAddress,
        phone: form.phone,
        paymentMethod: form.paymentMethod,
        transferConfirmed: form.paymentMethod === "BankTransfer" ? form.transferConfirmed : false,
        transferReference: form.paymentMethod === "BankTransfer" ? transferReference : null,
        items
      });

      setSuccess({ ...result, phone: form.phone });
      setTracking(null);
      setTrackingError("");
      setTrackingUnavailable(false);
      clearCart();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async (value, fieldName) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(fieldName);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === fieldName ? "" : prev));
      }, 1200);
    } catch {
      setError("Không thể sao chép. Vui lòng sao chép thủ công.");
    }
  };

  const totalAmount = Number(preview?.totalPrice ?? 0);
  const bankQrUrl = useMemo(
    () => buildVietQrUrl(totalAmount, transferReference),
    [totalAmount, transferReference]
  );

  useEffect(() => {
    if (!success?.orderId || !success?.phone || trackingUnavailable) {
      return undefined;
    }

    let cancelled = false;
    let intervalId;

    const loadTracking = async (silent = false) => {
      if (!silent) {
        setTrackingLoading(true);
      }

      try {
        const result = await getOrderTracking(success.orderId, success.phone);
        if (!cancelled) {
          setTracking(result);
          setTrackingError("");
          setTrackingUnavailable(false);
          setLastCheckedAt(new Date());
        }
      } catch (err) {
        if (!cancelled) {
          const message = String(err?.message || "");
          if (message.includes("404")) {
            setTrackingUnavailable(true);
            setTrackingError("");
          } else {
            setTrackingError(message);
          }
        }
      } finally {
        if (!cancelled && !silent) {
          setTrackingLoading(false);
        }
      }
    };

    loadTracking();

    if (success.status === "awaiting_payment") {
      intervalId = window.setInterval(() => {
        loadTracking(true);
      }, 15000);
    }

    return () => {
      cancelled = true;
      if (intervalId) {
        window.clearInterval(intervalId);
      }
    };
  }, [success, trackingUnavailable]);

  const displayedTracking = tracking || success;
  const paymentMethodText = String(tracking?.paymentMethod || success?.paymentMethod || "").toLowerCase();
  const isBankTransferOrder = paymentMethodText.includes("banktransfer") || paymentMethodText.includes("chuyển khoản");
  const isAwaitingPayment = displayedTracking?.status === "awaiting_payment";
  const isPaymentConfirmed = Boolean(tracking?.paymentConfirmed);
  const statusValue = String(displayedTracking?.status || "pending").toLowerCase();
  const isOrderConfirmed = ["confirmed", "shipping", "completed"].includes(statusValue);

  const handleRefreshTracking = async () => {
    if (!success?.orderId || !success?.phone || trackingUnavailable) {
      return;
    }

    setTrackingLoading(true);
    setTrackingError("");

    try {
      const result = await getOrderTracking(success.orderId, success.phone);
      setTracking(result);
      setTrackingUnavailable(false);
      setLastCheckedAt(new Date());
    } catch (err) {
      const message = String(err?.message || "");
      if (message.includes("404")) {
        setTrackingUnavailable(true);
        setTrackingError("");
      } else {
        setTrackingError(message);
      }
    } finally {
      setTrackingLoading(false);
    }
  };

  if (success) {
    return (
      <section className="checkout-page">
        <h2>{isAwaitingPayment ? "Đã ghi nhận đơn hàng" : "Đặt hàng thành công"}</h2>
        <div className="checkout-success">
          {isAwaitingPayment ? (
            <div className="checkout-status-note awaiting">
              Shop đã nhận được yêu cầu đặt hàng. Giao dịch chuyển khoản của bạn đang chờ xác nhận. Khi shop kiểm tra xong, trạng thái đơn hàng trong Tài khoản sẽ chuyển sang đã xác nhận.
            </div>
          ) : (
            <div className="checkout-status-note success">
              {isPaymentConfirmed ? "Shop đã xác nhận giao dịch chuyển khoản của bạn." : "Đơn hàng của bạn đã được xác nhận thành công."}
            </div>
          )}
          <div className="checkout-tracker-panel">
            <div className="checkout-tracker-head">
              <div>
                <p className="checkout-tracker-eyebrow">Theo dõi thanh toán</p>
                <h3>{tracking?.statusLabel || (isAwaitingPayment ? "Chờ xác nhận chuyển khoản" : "Đơn hàng đã được ghi nhận")}</h3>
              </div>
              {!trackingUnavailable && (
                <button type="button" className="btn-edit" onClick={handleRefreshTracking} disabled={trackingLoading}>
                  {trackingLoading ? "Đang kiểm tra..." : "Kiểm tra lại"}
                </button>
              )}
            </div>

            <p className={`checkout-tracker-note ${isAwaitingPayment ? "awaiting" : "success"}`}>
              {tracking?.statusNote || (trackingUnavailable
                ? "Hệ thống chưa bật kiểm tra tự động. Bạn vẫn có thể theo dõi trạng thái trong mục Tài khoản."
                : "Trạng thái đơn hàng sẽ được cập nhật tự động sau khi shop xác nhận giao dịch.")}
            </p>

            <div className="checkout-tracker-meta">
              <p>Mã đơn hàng: <strong>#{success.orderId}</strong></p>
              <p>Trạng thái hiện tại: <strong>{tracking?.statusLabel || displayedTracking.status}</strong></p>
              {displayedTracking.transferReference && (
                <p>Mã tham chiếu chuyển khoản: <strong>{displayedTracking.transferReference}</strong></p>
              )}
              <p>Tổng tiền: <strong>{Number(displayedTracking.totalPrice).toLocaleString("vi-VN")} ₫</strong></p>
              {lastCheckedAt && <p>Lần kiểm tra gần nhất: <strong>{lastCheckedAt.toLocaleTimeString("vi-VN")}</strong></p>}
            </div>

            <div className={`payment-progress ${isPaymentConfirmed ? "confirmed" : "awaiting"}`}>
              <div className="payment-progress-step done">1. Đã tạo đơn</div>
              <div className="payment-progress-step done">
                2. {isBankTransferOrder ? "Đã gửi thông tin CK" : "Đơn đang chờ xử lý"}
              </div>
              {isBankTransferOrder ? (
                <div className={`payment-progress-step ${isPaymentConfirmed ? "done" : "current"}`}>
                  3. {isPaymentConfirmed ? "Shop đã xác nhận chuyển khoản" : "Đang chờ shop xác nhận chuyển khoản"}
                </div>
              ) : (
                <div className={`payment-progress-step ${isOrderConfirmed ? "done" : "current"}`}>
                  3. {isOrderConfirmed ? "Shop đã xác nhận đơn hàng" : "Đang chờ shop xác nhận đơn"}
                </div>
              )}
            </div>

            {trackingError && <div className="error">Không kiểm tra được trạng thái: {trackingError}</div>}
          </div>

          {displayedTracking.transferReference && (
            <p>Mã tham chiếu chuyển khoản: <strong>{displayedTracking.transferReference}</strong></p>
          )}
          <div className="checkout-success-actions">
            <Link to="/tai-khoan" className="btn-add">Xem trạng thái đơn</Link>
            <Link to="/" className="hero-link-secondary">Về trang cửa hàng</Link>
          </div>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="checkout-page">
        <h2>Thanh toán</h2>
        <div className="empty-state">
          <p>Không có sản phẩm trong giỏ hàng.</p>
          <Link to="/cart" className="btn-add">Mở giỏ hàng</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="checkout-page">
      <h2>Thanh toán</h2>
      {error && <div className="error">Lỗi thanh toán: {error}</div>}

      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Họ và tên *</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, fullName: e.target.value }))
              }
            />
          </div>

          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, email: e.target.value }))
              }
            />
          </div>

          <div className="form-group">
            <label>Địa chỉ giao hàng *</label>
            <input
              type="text"
              required
              value={form.shippingAddress}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, shippingAddress: e.target.value }))
              }
            />
          </div>

          <div className="form-group">
            <label>Số điện thoại *</label>
            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, phone: e.target.value }))
              }
            />
          </div>

          <div className="form-group">
            <label>Phương thức thanh toán</label>
            <div className="payment-method-grid">
              <label className={form.paymentMethod === "COD" ? "payment-option active" : "payment-option"}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="COD"
                  checked={form.paymentMethod === "COD"}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, paymentMethod: e.target.value, transferConfirmed: false }))
                  }
                />
                <span>Thanh toán khi nhận hàng (COD)</span>
              </label>
              <label className={form.paymentMethod === "BankTransfer" ? "payment-option active" : "payment-option"}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="BankTransfer"
                  checked={form.paymentMethod === "BankTransfer"}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, paymentMethod: e.target.value }))
                  }
                />
                <span>Chuyển khoản ngân hàng (QR)</span>
              </label>
            </div>
          </div>

          {form.paymentMethod === "BankTransfer" && (
            <section className="bank-transfer-box" aria-label="Thông tin chuyển khoản">
              <h4>Thanh toán chuyển khoản</h4>
              <p>Vui lòng quét QR hoặc chuyển khoản theo thông tin bên dưới.</p>

              <div className="bank-transfer-grid">
                <div className="bank-info-list">
                  <div className="bank-row">
                    <span>Ngân hàng</span>
                    <strong>{BANK_ACCOUNT.bankName}</strong>
                  </div>
                  <div className="bank-row">
                    <span>Chủ tài khoản</span>
                    <strong>{BANK_ACCOUNT.accountHolder}</strong>
                  </div>
                  <div className="bank-row">
                    <span>Số tài khoản</span>
                    <strong>{BANK_ACCOUNT.accountNumber}</strong>
                    <button
                      type="button"
                      className="copy-btn"
                      onClick={() => handleCopy(BANK_ACCOUNT.accountNumber, "account")}
                    >
                      {copiedField === "account" ? "Đã sao chép" : "Sao chép"}
                    </button>
                  </div>
                  <div className="bank-row">
                    <span>Chi nhánh</span>
                    <strong>{BANK_ACCOUNT.branch}</strong>
                  </div>
                  <div className="bank-row highlight">
                    <span>Số tiền cần chuyển</span>
                    <strong>{totalAmount.toLocaleString("vi-VN")} ₫</strong>
                    <button
                      type="button"
                      className="copy-btn"
                      onClick={() => handleCopy(String(Math.round(totalAmount)), "amount")}
                    >
                      {copiedField === "amount" ? "Đã sao chép" : "Sao chép"}
                    </button>
                  </div>
                  <div className="bank-row">
                    <span>Nội dung CK</span>
                    <strong>{transferReference}</strong>
                    <button
                      type="button"
                      className="copy-btn"
                      onClick={() => handleCopy(transferReference, "reference")}
                    >
                      {copiedField === "reference" ? "Đã sao chép" : "Sao chép"}
                    </button>
                  </div>
                </div>

                <div className="bank-qr-wrap">
                  <img
                    src={useGeneratedQr ? bankQrUrl : STATIC_QR_IMAGE}
                    alt="Mã QR chuyển khoản"
                    loading="lazy"
                    onError={() => setUseGeneratedQr(true)}
                  />
                  <small>Mã QR đã tự điền số tiền đơn hàng.</small>
                </div>
              </div>

              <label className="transfer-check">
                <input
                  type="checkbox"
                  checked={form.transferConfirmed}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, transferConfirmed: e.target.checked }))
                  }
                />
                <span>Tôi đã chuyển khoản và chấp nhận đợi shop xác nhận giao dịch.</span>
              </label>
            </section>
          )}

          <button type="submit" className="btn-save" disabled={submitting || !preview}>
            {submitting ? "Đang xử lý..." : "Xác nhận đặt hàng"}
          </button>
        </form>

        <aside className="checkout-summary">
          <h3>Tóm tắt đơn hàng</h3>
          {(preview?.items ?? []).map((item) => (
            <div key={item.productId} className="summary-line">
              <span>{item.productName} x {item.quantity}</span>
              <strong>{Number(item.lineTotal).toLocaleString("vi-VN")} ₫</strong>
            </div>
          ))}
          <hr />
          <div className="summary-line total">
            <span>Tổng tiền</span>
            <strong>{Number(preview?.totalPrice ?? 0).toLocaleString("vi-VN")} ₫</strong>
          </div>
        </aside>
      </div>
    </section>
  );
}
