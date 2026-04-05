import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function RequireAdminRoute({ children }) {
  const { currentUser, authReady } = useAuth();
  const role = (currentUser?.role || "").trim().toLowerCase();
  const hasManagementAccess = role === "admin" || role === "staff";

  if (!authReady) {
    return <div className="loading">Đang kiểm tra quyền truy cập...</div>;
  }

  if (!currentUser || !hasManagementAccess) {
    return <Navigate to="/tai-khoan" replace />;
  }

  return children;
}
