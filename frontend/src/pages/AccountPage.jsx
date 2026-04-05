import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { getMyOrders } from "../services/ordersApi";
import { getMyReviews } from "../services/reviewsApi";
import { changePassword, forgotPassword } from "../services/authApi";

const ORDER_STATUS_META = {
  awaiting_payment: {
    label: "Chờ xác nhận chuyển khoản",
    note: "Shop chưa xác nhận giao dịch chuyển khoản. Khi xác nhận xong, đơn sẽ chuyển sang trạng thái đã xác nhận."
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

export default function AccountPage() {
  const { currentUser, authReady, login, register, logout, updateProfile } = useAuth();
  const [authMode, setAuthMode] = useState("login");
  const [accountTab, setAccountTab] = useState("orders");
  const [error, setError] = useState("");
  const [refreshingOrders, setRefreshingOrders] = useState(false);
  const [forgotSubmitting, setForgotSubmitting] = useState(false);
  const [forgotNotice, setForgotNotice] = useState("");
  const [changeSubmitting, setChangeSubmitting] = useState(false);
  const [changeError, setChangeError] = useState("");
  const [profileSubmitting, setProfileSubmitting] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [accountNotice, setAccountNotice] = useState("");
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [forgotForm, setForgotForm] = useState({ email: "", phone: "", newPassword: "" });
  const [changePasswordForm, setChangePasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });
  const [registerForm, setRegisterForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: ""
  });
  const [orders, setOrders] = useState([]);
  const [myReviews, setMyReviews] = useState([]);
  const [profileForm, setProfileForm] = useState({ fullName: "", phone: "" });

  useEffect(() => {
    if (!currentUser) {
      setOrders([]);
      setMyReviews([]);
      return undefined;
    }

    let ignore = false;

    async function loadAccountData() {
      try {
        const [orderData, reviewData] = await Promise.all([
          getMyOrders(),
          getMyReviews()
        ]);

        if (!ignore) {
          setOrders(orderData);
          setMyReviews(reviewData);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message);
        }
      }
    }

    loadAccountData();
    return () => {
      ignore = true;
    };
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser || !orders.some((order) => String(order.status || "").toLowerCase() === "awaiting_payment")) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      getMyOrders()
        .then((orderData) => {
          setOrders(orderData);
        })
        .catch(() => {
        });
    }, 20000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [currentUser, orders]);

  useEffect(() => {
    if (!currentUser) {
      return;
    }

    setProfileForm({
      fullName: currentUser.fullName || "",
      phone: currentUser.phone || ""
    });
    setProfileError("");
  }, [currentUser]);

  const reviewStats = useMemo(() => {
    const approved = myReviews.filter((review) => review.status === "approved").length;
    const pending = myReviews.filter((review) => review.status === "pending").length;
    return { approved, pending };
  }, [myReviews]);

  const accountStats = useMemo(() => {
    const totalSpent = orders.reduce((sum, order) => sum + Number(order.totalPrice || 0), 0);
    const latestOrderDate = orders.length
      ? new Date(orders[0].createdAt || Date.now()).toLocaleDateString("vi-VN")
      : "Chưa có";

    return {
      totalSpent,
      latestOrderDate
    };
  }, [orders]);

  const getPaymentInfo = (paymentMethod) => {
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
  };

  const getOrderStatusMeta = (order) => {
    const normalized = String(order?.status || "pending").toLowerCase();
    const paymentInfo = getPaymentInfo(order?.paymentMethod);

    if (normalized === "confirmed" && paymentInfo.label === "Chuyển khoản ngân hàng") {
      return {
        label: "Đã xác nhận chuyển khoản",
        note: "Shop đã kiểm tra và xác nhận giao dịch chuyển khoản của bạn."
      };
    }

    if (normalized === "shipping" && paymentInfo.label === "Chuyển khoản ngân hàng") {
      return {
        label: "Đã xác nhận thanh toán",
        note: "Shop đã xác nhận chuyển khoản và đang giao đơn hàng đến bạn."
      };
    }

    if (normalized === "completed" && paymentInfo.label === "Chuyển khoản ngân hàng") {
      return {
        label: "Thanh toán thành công",
        note: "Chuyển khoản đã được xác nhận và đơn hàng đã hoàn tất."
      };
    }

    return ORDER_STATUS_META[normalized] || {
      label: order?.status || "Chưa rõ",
      note: "Trạng thái đơn hàng sẽ được cập nhật sớm."
    };
  };

  const handleRefreshOrders = async () => {
    setRefreshingOrders(true);
    setError("");

    try {
      const orderData = await getMyOrders();
      setOrders(orderData);
    } catch (err) {
      setError(err.message);
    } finally {
      setRefreshingOrders(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    setChangeError("");
    setAccountNotice("");

    if (changePasswordForm.newPassword.length < 6) {
      setChangeError("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }

    if (changePasswordForm.newPassword !== changePasswordForm.confirmPassword) {
      setChangeError("Xác nhận mật khẩu mới không khớp.");
      return;
    }

    try {
      setChangeSubmitting(true);
      await changePassword({
        currentPassword: changePasswordForm.currentPassword,
        newPassword: changePasswordForm.newPassword
      });
      setAccountNotice("Đổi mật khẩu thành công.");
      setChangePasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setShowChangePassword(false);
    } catch (err) {
      setChangeError(err.message);
    } finally {
      setChangeSubmitting(false);
    }
  };

  const closeChangePasswordModal = () => {
    setShowChangePassword(false);
    setChangeError("");
  };

  const handleUpdateProfile = async (event) => {
    event.preventDefault();
    setProfileError("");
    setAccountNotice("");

    const fullName = profileForm.fullName.trim();
    if (!fullName) {
      setProfileError("Họ và tên không được để trống.");
      return;
    }

    try {
      setProfileSubmitting(true);
      await updateProfile({
        fullName,
        phone: profileForm.phone.trim()
      });
      setAccountNotice("Đã cập nhật thông tin tài khoản.");
      setIsEditingProfile(false);
    } catch (err) {
      setProfileError(err.message);
    } finally {
      setProfileSubmitting(false);
    }
  };

  const handleCancelEditProfile = () => {
    setProfileForm({
      fullName: currentUser?.fullName || "",
      phone: currentUser?.phone || ""
    });
    setProfileError("");
    setIsEditingProfile(false);
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setForgotNotice("");

    try {
      await login(loginForm.email, loginForm.password);
      setLoginForm({ email: "", password: "" });
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setError("");
    setForgotNotice("");

    try {
      await register(registerForm);
      setRegisterForm({ fullName: "", email: "", phone: "", password: "" });
    } catch (err) {
      setError(err.message);
    }
  };

  const handleForgotPassword = async (event) => {
    event.preventDefault();
    setError("");
    setForgotNotice("");

    try {
      setForgotSubmitting(true);
      await forgotPassword(forgotForm);
      setForgotNotice("Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.");
      setForgotForm({ email: "", phone: "", newPassword: "" });
      setShowForgotPassword(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setForgotSubmitting(false);
    }
  };

  if (!authReady) {
    return <div className="loading">Đang tải tài khoản...</div>;
  }

  if (!currentUser) {
    return (
      <section className="account-page account-page-moca">
        <nav className="breadcrumb" aria-label="breadcrumb">
          <Link to="/">Trang chủ</Link>
          <span>&gt;</span>
          <span>Tài khoản</span>
        </nav>

        <div className="account-auth-layout">
          <aside className="account-auth-aside">
            <span className="section-eyebrow">MOCA MEMBER</span>
            <h2>{authMode === "login" ? "Đăng nhập tài khoản" : "Tạo tài khoản mới"}</h2>
            <p>Quản lý đơn hàng, theo dõi đánh giá và nhận ưu đãi cá nhân hóa dành riêng cho bạn.</p>
            <ul>
              <li>Theo dõi trạng thái đơn hàng theo thời gian thực</li>
              <li>Xem lịch sử mua sắm và tổng chi tiêu</li>
              <li>Quản lý đánh giá sản phẩm đã mua</li>
            </ul>
          </aside>

          <div className="account-auth-card">
            <div className="account-auth-tabs">
              <button
                className={authMode === "login" ? "filter-btn active" : "filter-btn"}
                onClick={() => setAuthMode("login")}
              >
                Đăng nhập
              </button>
              <button
                className={authMode === "register" ? "filter-btn active" : "filter-btn"}
                onClick={() => setAuthMode("register")}
              >
                Đăng ký
              </button>
            </div>

            {error && <div className="error">{error}</div>}
            {forgotNotice && <div className="success">{forgotNotice}</div>}

            {authMode === "login" ? (
              <form className="account-form" onSubmit={handleLogin}>
                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    required
                    value={loginForm.email}
                    onChange={(event) =>
                      setLoginForm((prev) => ({ ...prev, email: event.target.value }))
                    }
                  />
                </div>
                <div className="form-group">
                  <label>Mật khẩu</label>
                  <input
                    type="password"
                    required
                    value={loginForm.password}
                    onChange={(event) =>
                      setLoginForm((prev) => ({ ...prev, password: event.target.value }))
                    }
                  />
                </div>
                <div className="account-login-actions">
                  <button
                    type="button"
                    className="btn-edit account-forgot-toggle"
                    onClick={() => {
                      setShowForgotPassword((prev) => !prev);
                      setError("");
                      setForgotNotice("");
                    }}
                  >
                    {showForgotPassword ? "Ẩn quên mật khẩu" : "Quên mật khẩu?"}
                  </button>
                  <button type="submit" className="btn-save account-login-submit">Đăng nhập</button>
                </div>

                {showForgotPassword && (
                  <div className="account-forgot-box">
                    <h4>Khôi phục mật khẩu</h4>
                    <p>Nhập đúng email và số điện thoại đã đăng ký để tạo mật khẩu mới.</p>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Email đã đăng ký</label>
                        <input
                          type="email"
                          required
                          value={forgotForm.email}
                          onChange={(event) =>
                            setForgotForm((prev) => ({ ...prev, email: event.target.value }))
                          }
                        />
                      </div>
                      <div className="form-group">
                        <label>Số điện thoại</label>
                        <input
                          type="text"
                          required
                          value={forgotForm.phone}
                          onChange={(event) =>
                            setForgotForm((prev) => ({ ...prev, phone: event.target.value }))
                          }
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Mật khẩu mới (ít nhất 6 ký tự)</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={forgotForm.newPassword}
                        onChange={(event) =>
                          setForgotForm((prev) => ({ ...prev, newPassword: event.target.value }))
                        }
                      />
                    </div>
                    <button
                      type="button"
                      className="btn-save"
                      onClick={handleForgotPassword}
                      disabled={forgotSubmitting}
                    >
                      {forgotSubmitting ? "Đang đặt lại..." : "Đặt lại mật khẩu"}
                    </button>
                  </div>
                )}
              </form>
            ) : (
              <form className="account-form" onSubmit={handleRegister}>
                <div className="form-group">
                  <label>Họ và tên</label>
                  <input
                    type="text"
                    required
                    value={registerForm.fullName}
                    onChange={(event) =>
                      setRegisterForm((prev) => ({ ...prev, fullName: event.target.value }))
                    }
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      required
                      value={registerForm.email}
                      onChange={(event) =>
                        setRegisterForm((prev) => ({ ...prev, email: event.target.value }))
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label>Số điện thoại</label>
                    <input
                      type="text"
                      value={registerForm.phone}
                      onChange={(event) =>
                        setRegisterForm((prev) => ({ ...prev, phone: event.target.value }))
                      }
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Mật khẩu</label>
                  <input
                    type="password"
                    required
                    value={registerForm.password}
                    onChange={(event) =>
                      setRegisterForm((prev) => ({ ...prev, password: event.target.value }))
                    }
                  />
                </div>
                <button type="submit" className="btn-save">Đăng ký</button>
              </form>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="account-page account-page-moca">
      <nav className="breadcrumb" aria-label="breadcrumb">
        <Link to="/">Trang chủ</Link>
        <span>&gt;</span>
        <span>Tài khoản</span>
      </nav>

      <div className="account-v2-shell">
        <header className="account-v2-top">
          <div className="account-v2-identity">
            <div className="account-v2-avatar">{(currentUser.fullName || "U").charAt(0).toUpperCase()}</div>
            <div>
              <span className="section-eyebrow">TÀI KHOẢN CỦA BẠN</span>
              <h2>{currentUser.fullName}</h2>
              <p>{currentUser.email}</p>
            </div>
          </div>
          <div className="account-v2-top-actions">
            <button
              type="button"
              className="account-change-top-btn"
              onClick={() => {
                setShowChangePassword((prev) => !prev);
                setChangeError("");
                setAccountNotice("");
              }}
            >
              Đổi mật khẩu
            </button>
            <button className="btn-cancel" onClick={logout}>Đăng xuất</button>
          </div>
        </header>

        {accountNotice && <div className="success">{accountNotice}</div>}

        <div className="account-v2-layout">
          <aside className="account-v2-sidebar">
            <article className="account-v2-info-card">
              <div className="account-contact-card-header">
                <h3>Thông tin liên hệ</h3>
                {!isEditingProfile && (
                  <button
                    type="button"
                    className="btn-edit"
                    onClick={() => {
                      setIsEditingProfile(true);
                      setProfileError("");
                      setAccountNotice("");
                    }}
                  >
                    Sửa thông tin
                  </button>
                )}
              </div>

              {isEditingProfile ? (
                <form className="account-form account-profile-form" onSubmit={handleUpdateProfile}>
                  <div className="form-group">
                    <label>Họ và tên</label>
                    <input
                      type="text"
                      required
                      value={profileForm.fullName}
                      onChange={(event) =>
                        setProfileForm((prev) => ({ ...prev, fullName: event.target.value }))
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label>Email</label>
                    <input type="email" value={currentUser.email} disabled />
                  </div>
                  <div className="form-group">
                    <label>Số điện thoại</label>
                    <input
                      type="text"
                      value={profileForm.phone}
                      onChange={(event) =>
                        setProfileForm((prev) => ({ ...prev, phone: event.target.value }))
                      }
                    />
                  </div>
                  {profileError && <div className="error">{profileError}</div>}
                  <div className="account-profile-form-actions">
                    <button type="button" className="btn-cancel" onClick={handleCancelEditProfile}>Hủy</button>
                    <button type="submit" className="btn-save" disabled={profileSubmitting}>
                      {profileSubmitting ? "Đang lưu..." : "Lưu thay đổi"}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <p><strong>Email:</strong> {currentUser.email}</p>
                  <p><strong>Số điện thoại:</strong> {currentUser.phone || "Chưa cập nhật"}</p>
                  <p><strong>Đơn gần nhất:</strong> {accountStats.latestOrderDate}</p>
                  <p><strong>Tổng chi tiêu:</strong> {accountStats.totalSpent.toLocaleString("vi-VN")} ₫</p>
                </>
              )}
            </article>

            <div className="account-v2-stat-list">
              <article className="account-v2-stat-card">
                <span>🧾</span>
                <div>
                  <strong>{orders.length}</strong>
                  <small>Đơn hàng đã tạo</small>
                </div>
              </article>
              <article className="account-v2-stat-card">
                <span>⭐</span>
                <div>
                  <strong>{reviewStats.approved}</strong>
                  <small>Đánh giá đã duyệt</small>
                </div>
              </article>
              <article className="account-v2-stat-card">
                <span>⏳</span>
                <div>
                  <strong>{reviewStats.pending}</strong>
                  <small>Đánh giá chờ duyệt</small>
                </div>
              </article>
            </div>
          </aside>

          <div className="account-v2-main">
            <div className="account-v2-tabs">
              <button
                className={accountTab === "orders" ? "filter-btn account-v2-tab-btn active" : "filter-btn account-v2-tab-btn"}
                onClick={() => setAccountTab("orders")}
              >
                Đơn hàng của tôi
              </button>
              <button
                className={accountTab === "reviews" ? "filter-btn account-v2-tab-btn active" : "filter-btn account-v2-tab-btn"}
                onClick={() => setAccountTab("reviews")}
              >
                Đánh giá của tôi
              </button>
            </div>

            {accountTab === "orders" && (
              <section className="admin-section account-v2-panel">
                <div className="section-header">
                  <h3>Đơn hàng của tôi</h3>
                  <button type="button" className="btn-edit" onClick={handleRefreshOrders} disabled={refreshingOrders}>
                    {refreshingOrders ? "Đang kiểm tra..." : "Kiểm tra lại trạng thái"}
                  </button>
                </div>
                {orders.length === 0 ? (
                  <div className="empty-state">
                    <p>Bạn chưa có đơn hàng nào.</p>
                  </div>
                ) : (
                  <div className="account-order-list">
                    {orders.map((order) => {
                      const normalizedStatus = String(order.status || "pending").toLowerCase();
                      const statusMeta = getOrderStatusMeta(order);
                      const paymentInfo = getPaymentInfo(order.paymentMethod);

                      return (
                        <article key={order.orderId} className="account-order-card">
                          <div className="account-order-top">
                            <strong>#{order.orderId}</strong>
                            <span className={`order-status status-${normalizedStatus}`}>
                              {statusMeta.label}
                            </span>
                          </div>
                          <p className={`account-order-note note-${normalizedStatus}`}>{statusMeta.note}</p>
                          <p>Ngày tạo: {new Date(order.createdAt).toLocaleString("vi-VN")}</p>
                          <p>
                            Thanh toán: <strong>{paymentInfo.label}</strong>
                            {paymentInfo.reference ? ` • Mã CK: ${paymentInfo.reference}` : ""}
                          </p>
                          {paymentInfo.label === "Chuyển khoản ngân hàng" && (
                            <p>
                              Xác nhận thanh toán: <strong>{normalizedStatus === "awaiting_payment" ? "Đang chờ shop duyệt" : "Đã được shop xác nhận"}</strong>
                            </p>
                          )}
                          <p>Địa chỉ: {order.shippingAddress}</p>
                          <p>Số điện thoại: {order.phone}</p>
                          <p>Tổng tiền: <strong>{Number(order.totalPrice || 0).toLocaleString("vi-VN")} ₫</strong></p>
                          <div className="account-order-actions">
                            <Link to={`/don-hang/${order.orderId}`} className="btn-edit account-order-detail-btn">
                              Xem chi tiết
                            </Link>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {accountTab === "reviews" && (
              <section className="admin-section account-v2-panel">
                <h3>Đánh giá của tôi</h3>
                {myReviews.length === 0 ? (
                  <div className="empty-state">
                    <p>Bạn chưa gửi đánh giá nào.</p>
                    <Link to="/san-pham" className="btn-add">Xem sản phẩm</Link>
                  </div>
                ) : (
                  <div className="account-review-list">
                    {myReviews.map((review) => (
                      <article key={review.id} className="policy-section-card">
                        <div className="account-review-top">
                          <strong>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</strong>
                          <span className={`review-status review-${review.status}`}>
                            {review.status === "approved" ? "Đã duyệt" : review.status === "rejected" ? "Từ chối" : "Chờ duyệt"}
                          </span>
                        </div>
                        <p><strong>{review.productName || `Sản phẩm #${review.productId}`}</strong></p>
                        <p>{review.comment}</p>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </div>

      {showChangePassword && (
        <div className="modal-overlay" onClick={closeChangePasswordModal}>
          <div className="modal-content account-change-password-modal" onClick={(event) => event.stopPropagation()}>
            <h3>Đổi mật khẩu</h3>
            <form className="account-form account-change-form" onSubmit={handleChangePassword}>
              <div className="form-group">
                <label>Mật khẩu hiện tại</label>
                <input
                  type="password"
                  required
                  value={changePasswordForm.currentPassword}
                  onChange={(event) =>
                    setChangePasswordForm((prev) => ({ ...prev, currentPassword: event.target.value }))
                  }
                />
              </div>
              <div className="form-group">
                <label>Mật khẩu mới</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={changePasswordForm.newPassword}
                  onChange={(event) =>
                    setChangePasswordForm((prev) => ({ ...prev, newPassword: event.target.value }))
                  }
                />
              </div>
              <div className="form-group">
                <label>Xác nhận mật khẩu mới</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={changePasswordForm.confirmPassword}
                  onChange={(event) =>
                    setChangePasswordForm((prev) => ({ ...prev, confirmPassword: event.target.value }))
                  }
                />
              </div>
              {changeError && <div className="error">{changeError}</div>}
              <div className="modal-actions">
                <button type="button" className="btn-cancel" onClick={closeChangePasswordModal}>Đóng</button>
                <button type="submit" className="btn-save" disabled={changeSubmitting}>
                  {changeSubmitting ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
