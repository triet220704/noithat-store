import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { CartProvider } from "./contexts/CartContext";
import { AuthProvider } from "./contexts/AuthContext";
import "./styles.css";

class RuntimeErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || "Unknown runtime error"
    };
  }

  componentDidCatch(error) {
    console.error("Runtime render error:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ maxWidth: 880, margin: "60px auto", padding: 24, fontFamily: "Inter, Segoe UI, sans-serif" }}>
          <h2 style={{ marginBottom: 10, color: "#b91c1c" }}>Frontend runtime error</h2>
          <p style={{ marginBottom: 10 }}>Trang bị trắng vì React bị lỗi khi render.</p>
          <pre style={{ whiteSpace: "pre-wrap", background: "#fff1f2", border: "1px solid #fecdd3", padding: 14, borderRadius: 10, color: "#7f1d1d" }}>
            {this.state.message}
          </pre>
          <p style={{ marginTop: 12 }}>Mở DevTools Console để xem stack trace chi tiết.</p>
        </div>
      );
    }

    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <RuntimeErrorBoundary>
      <AuthProvider>
        <CartProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </RuntimeErrorBoundary>
  </React.StrictMode>
);
