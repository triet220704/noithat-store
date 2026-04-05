import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import * as XLSX from "xlsx";
import { useAuth } from "../contexts/AuthContext";
import {
  getCategories,
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  createCategory,
  updateCategory,
  deleteCategory,
  uploadProductImage
} from "../services/productsApi";
import {
  getInventoryOverview,
  getInventoryProductStatus,
  getInventoryAlerts,
  adjustInventory,
  getInventoryTransactions,
  getSuppliers,
  createSupplier
} from "../services/inventoryApi";
import {
  getOrders,
  getOrderDetail,
  updateOrderStatus,
  cancelOrder
} from "../services/ordersApi";
import { getUsers, setUserBlocked, setUserRole } from "../services/usersApi";
import { deleteReview, getReviews, updateReviewStatus } from "../services/reviewsApi";

const ADMIN_ORDER_STATUS_META = {
  awaiting_payment: "Chờ xác nhận CK",
  pending: "Chờ xử lý",
  confirmed: "Đã xác nhận",
  shipping: "Đang giao",
  completed: "Hoàn tất",
  cancelled: "Đã hủy"
};

const ADMIN_ANALYTICS_RANGE_OPTIONS = [
  { value: "7d", label: "7 ngày" },
  { value: "30d", label: "30 ngày" },
  { value: "90d", label: "90 ngày" },
  { value: "all", label: "Toàn bộ" }
];

const INVENTORY_LOW_STOCK_THRESHOLD = 5;
const INVENTORY_REASON_TEMPLATE = {
  import: "Nhập bổ sung từ kho tổng",
  export: "Xuất cho đơn hàng"
};

export default function AdminPage() {
  const { currentUser } = useAuth();
  const role = (currentUser?.role || "").trim().toLowerCase();
  const isAdmin = role === "admin";
  const isInventoryManager = role === "admin" || role === "staff";
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submittingImage, setSubmittingImage] = useState(false);
  const [pageError, setPageError] = useState("");
  const [showProductModal, setShowProductModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showOrderDetailModal, setShowOrderDetailModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  const [selectedOrderDetail, setSelectedOrderDetail] = useState(null);
  const [orderDetailLoading, setOrderDetailLoading] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [orderSearchKeyword, setOrderSearchKeyword] = useState("");
  const [analyticsRange, setAnalyticsRange] = useState("30d");
  const [adminTab, setAdminTab] = useState("analytics");
  const [inventoryKeyword, setInventoryKeyword] = useState("");
  const [inventoryFilter, setInventoryFilter] = useState("all");
  const [inventorySavingId, setInventorySavingId] = useState(null);
  const [inventoryTransactions, setInventoryTransactions] = useState([]);
  const [inventoryHistoryLoading, setInventoryHistoryLoading] = useState(false);
  const [inventoryOverview, setInventoryOverview] = useState(null);
  const [inventoryAlerts, setInventoryAlerts] = useState([]);
  const [inventoryProductStatusMap, setInventoryProductStatusMap] = useState({});
  const [movementForm, setMovementForm] = useState({ productId: "", direction: "import", quantity: "", unitCost: "", note: "" });
  const [movementSubmitting, setMovementSubmitting] = useState(false);
  const [topSellingProduct, setTopSellingProduct] = useState(null);
  const [topSellingLoading, setTopSellingLoading] = useState(false);
  const [supplierCreating, setSupplierCreating] = useState(false);
  const [supplierAssigning, setSupplierAssigning] = useState(false);
  const [supplierQuickForm, setSupplierQuickForm] = useState({ name: "", phone: "", email: "", address: "" });
  const [productForm, setProductForm] = useState({
    sku: "", name: "", imageUrl: "", supplierId: "", costPrice: "", price: "", description: "", material: "", size: "", color: "", stock: "", categoryId: ""
  });
  const [categoryForm, setCategoryForm] = useState({
    name: "", description: ""
  });

  const normalizeImageUrl = (rawUrl) => {
    const value = (rawUrl || "").trim();
    if (!value) return "";
    if (/^https?:\/\//i.test(value)) return value;
    return `https://${value}`;
  };

  const getPaymentInfo = (paymentMethod) => {
    const value = String(paymentMethod || "").trim();
    if (!value) {
      return { label: "Chưa cập nhật", reference: "" };
    }

    if (value.startsWith("BankTransfer")) {
      const [, reference = ""] = value.split("|ref:");
      return {
        label: "Chuyển khoản",
        reference
      };
    }

    if (value.toUpperCase() === "COD") {
      return { label: "COD", reference: "" };
    }

    return { label: value, reference: "" };
  };

  const getAdminOrderStatusLabel = (order) => {
    const normalizedStatus = String(order?.status || "pending").toLowerCase();
    const paymentInfo = getPaymentInfo(order?.paymentMethod);

    if (normalizedStatus === "confirmed" && paymentInfo.label === "Chuyển khoản") {
      return "Đã xác nhận CK";
    }

    return ADMIN_ORDER_STATUS_META[normalizedStatus] || (order?.status || "Không rõ");
  };

  async function loadData() {
    try {
      setPageError("");
      const requests = [
        getProducts(),
        getCategories(),
        getSuppliers(),
        getOrders(),
        isAdmin ? getUsers() : Promise.resolve([]),
        getReviews()
      ];

      const [productData, categoryData, supplierData, orderData, userData, reviewData] = await Promise.all(requests);
      setProducts(productData);
      setCategories(categoryData);
      setSuppliers(supplierData);
      setOrders(orderData);
      setUsers(userData);
      setReviews(reviewData);
    } catch (error) {
      setPageError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [isAdmin]);

  // Product handlers
  const openProductModal = (product = null) => {
    if (product) {
      setEditingProduct(product);
      setProductForm({
        sku: product.sku || "",
        name: product.name,
        imageUrl: product.imageUrl || "",
        supplierId: product.supplierId || "",
        costPrice: product.costPrice || "",
        price: product.price,
        description: product.description || "",
        material: product.material || "",
        size: product.size || "",
        color: product.color || "",
        stock: product.stock,
        categoryId: product.categoryId || ""
      });
    } else {
      setEditingProduct(null);
      setProductForm({ sku: "", name: "", imageUrl: "", supplierId: "", costPrice: "", price: "", description: "", material: "", size: "", color: "", stock: "", categoryId: "" });
    }
    setShowProductModal(true);
  };

  const closeProductModal = () => {
    setShowProductModal(false);
    setEditingProduct(null);
    setSupplierQuickForm({ name: "", phone: "", email: "", address: "" });
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    try {
      let resolvedSupplierId = productForm.supplierId ? parseInt(productForm.supplierId, 10) : null;
      if (!resolvedSupplierId && supplierQuickForm.name.trim()) {
        setSupplierCreating(true);
        const createdSupplier = await createSupplier({
          name: supplierQuickForm.name.trim(),
          phone: supplierQuickForm.phone.trim(),
          email: supplierQuickForm.email.trim(),
          address: supplierQuickForm.address.trim(),
          isActive: true
        });
        resolvedSupplierId = createdSupplier.id;
        setSuppliers((prev) => [createdSupplier, ...prev]);
      }

      if (!resolvedSupplierId) {
        alert("Vui lòng chọn hoặc tạo nhà cung cấp trước khi lưu sản phẩm.");
        return;
      }

      const productData = {
        ...productForm,
        imageUrl: normalizeImageUrl(productForm.imageUrl),
        supplierId: resolvedSupplierId,
        costPrice: parseFloat(productForm.costPrice || 0),
        price: parseFloat(productForm.price),
        stock: parseInt(productForm.stock),
        categoryId: parseInt(productForm.categoryId)
      };

      if (editingProduct) {
        await updateProduct(editingProduct.id, productData);
      } else {
        await createProduct(productData);
      }

      await loadData();
      setSupplierQuickForm({ name: "", phone: "", email: "", address: "" });
      closeProductModal();
    } catch (error) {
      alert("Lỗi: " + error.message);
    } finally {
      setSupplierCreating(false);
    }
  };

  const handleCreateSupplierQuick = async () => {
    const name = supplierQuickForm.name.trim();
    if (!name) {
      alert("Vui lòng nhập tên nhà cung cấp.");
      return;
    }

    try {
      setSupplierCreating(true);
      const createdSupplier = await createSupplier({
        name,
        phone: supplierQuickForm.phone.trim(),
        email: supplierQuickForm.email.trim(),
        address: supplierQuickForm.address.trim(),
        isActive: true
      });
      setSuppliers((prev) => [createdSupplier, ...prev]);
      setProductForm((prev) => ({ ...prev, supplierId: String(createdSupplier.id) }));
      setSupplierQuickForm({ name: "", phone: "", email: "", address: "" });
    } catch (error) {
      alert("Lỗi tạo nhà cung cấp: " + error.message);
    } finally {
      setSupplierCreating(false);
    }
  };

  const findOrCreateSupplierByName = async (name) => {
    const normalizedName = String(name || "").trim().toLowerCase();
    if (!normalizedName) {
      return null;
    }

    const existingSupplier = suppliers.find((supplier) => String(supplier.name || "").trim().toLowerCase() === normalizedName);
    if (existingSupplier) {
      return existingSupplier;
    }

    const createdSupplier = await createSupplier({
      name: String(name || "").trim(),
      phone: "",
      email: "",
      address: "",
      isActive: true
    });

    setSuppliers((prev) => [createdSupplier, ...prev]);
    return createdSupplier;
  };

  const handleAutoAssignSuppliers = async () => {
    const unassignedProducts = products.filter((product) => !product.supplierId);
    if (unassignedProducts.length === 0) {
      alert("Tất cả sản phẩm đã có nhà cung cấp.");
      return;
    }

    try {
      setSupplierAssigning(true);

      const productsByCategory = new Map();
      unassignedProducts.forEach((product) => {
        const categoryId = product.categoryId || 0;
        if (!productsByCategory.has(categoryId)) {
          productsByCategory.set(categoryId, []);
        }
        productsByCategory.get(categoryId).push(product);
      });

      for (const [categoryId, categoryProducts] of productsByCategory.entries()) {
        const categoryName = categoryId
          ? categories.find((category) => category.id === categoryId)?.name || `Nhóm ${categoryId}`
          : "Khác";
        const supplierName = `NCC ${categoryName}`;
        const supplier = await findOrCreateSupplierByName(supplierName);

        if (!supplier) {
          continue;
        }

        for (const product of categoryProducts) {
          await updateProduct(product.id, {
            ...product,
            supplierId: supplier.id
          });
        }
      }

      await loadData();
      alert("Đã gán nhà cung cấp cho các sản phẩm chưa có NCC.");
    } catch (error) {
      alert("Lỗi gán nhà cung cấp hàng loạt: " + error.message);
    } finally {
      setSupplierAssigning(false);
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!confirm("Bạn có chắc muốn xóa sản phẩm này?")) return;
    try {
      await deleteProduct(id);
      await loadData();
    } catch (error) {
      alert("Lỗi khi xóa: " + error.message);
    }
  };

  // Category handlers
  const openCategoryModal = (category = null) => {
    if (category) {
      setEditingCategory(category);
      setCategoryForm({ name: category.name, description: category.description || "" });
    } else {
      setEditingCategory(null);
      setCategoryForm({ name: "", description: "" });
    }
    setShowCategoryModal(true);
  };

  const closeCategoryModal = () => {
    setShowCategoryModal(false);
    setEditingCategory(null);
  };

  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, categoryForm);
      } else {
        await createCategory(categoryForm);
      }
      await loadData();
      closeCategoryModal();
    } catch (error) {
      alert("Lỗi: " + error.message);
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!confirm("Bạn có chắc muốn xóa danh mục này?")) return;
    try {
      await deleteCategory(id);
      await loadData();
    } catch (error) {
      alert("Lỗi khi xóa: " + error.message);
    }
  };

  const handleProductImageFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      setSubmittingImage(true);
      const result = await uploadProductImage(file);
      setProductForm((prev) => ({ ...prev, imageUrl: result.imageUrl }));
    } catch (error) {
      alert("Lỗi upload ảnh: " + error.message);
    } finally {
      setSubmittingImage(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId, nextStatus) => {
    try {
      if (nextStatus === "cancelled") {
        await cancelOrder(orderId);
      } else {
        await updateOrderStatus(orderId, nextStatus);
      }
      await loadData();
    } catch (error) {
      alert("Lỗi cập nhật trạng thái đơn: " + error.message);
    }
  };

  const handleOpenOrderDetailModal = async (orderId) => {
    setShowOrderDetailModal(true);
    setOrderDetailLoading(true);
    setSelectedOrderDetail(null);

    try {
      const detail = await getOrderDetail(orderId);
      setSelectedOrderDetail(detail);
    } catch (error) {
      alert("Lỗi tải chi tiết đơn: " + error.message);
      setShowOrderDetailModal(false);
    } finally {
      setOrderDetailLoading(false);
    }
  };

  const closeOrderDetailModal = () => {
    setShowOrderDetailModal(false);
    setSelectedOrderDetail(null);
  };

  const handlePrintOrderInvoice = () => {
    if (!selectedOrderDetail?.order) {
      return;
    }

    const order = selectedOrderDetail.order;
    const items = selectedOrderDetail.items || [];
    const payment = getPaymentInfo(order.paymentMethod || selectedOrderDetail.payments?.[0]?.method);
    const subtotal = items.reduce(
      (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
      0
    );

    const rowsHtml = items.map((item) => {
      const quantity = Number(item.quantity || 0);
      const unitPrice = Number(item.price || 0);
      const lineTotal = quantity * unitPrice;
      return `
        <tr>
          <td>${item.productName || `Sản phẩm #${item.productId || "N/A"}`}</td>
          <td style="text-align:center;">${quantity}</td>
          <td style="text-align:right;">${unitPrice.toLocaleString("vi-VN")} đ</td>
          <td style="text-align:right;">${lineTotal.toLocaleString("vi-VN")} đ</td>
        </tr>
      `;
    }).join("");

    const printWindow = window.open("", "_blank", "width=1000,height=760");
    if (!printWindow) {
      alert("Trình duyệt đang chặn cửa sổ in. Vui lòng cho phép pop-up và thử lại.");
      return;
    }

    printWindow.document.write(`
      <!doctype html>
      <html lang="vi">
      <head>
        <meta charset="utf-8" />
        <title>Hoa don #${order.orderId}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 24px; color: #1f1f1f; }
          .header { display:flex; justify-content:space-between; gap:16px; border-bottom:2px solid #7a5a3a; padding-bottom:12px; }
          .brand { font-size:28px; font-weight:900; letter-spacing:2px; color:#7a5a3a; }
          .title { font-size:20px; font-weight:700; margin-top:6px; }
          .meta { border:1px solid #d5c2aa; border-radius:10px; padding:10px 12px; min-width:240px; background:#faf6f0; }
          .meta p { margin:4px 0; font-size:13px; }
          .grid { margin-top:12px; display:grid; grid-template-columns:1fr 1fr; gap:10px; }
          .card { border:1px solid #e2d3bf; border-radius:10px; padding:10px; background:#fff; }
          .card small { display:block; color:#7d6853; text-transform:uppercase; margin-bottom:4px; font-size:11px; letter-spacing:0.4px; }
          table { width:100%; border-collapse:collapse; margin-top:14px; }
          th, td { border:1px solid #d8c6af; padding:8px 10px; font-size:13px; }
          th { background:#f5ead8; text-align:left; }
          .totals { margin-top:14px; margin-left:auto; width:320px; border:1px solid #d8c6af; border-radius:10px; overflow:hidden; }
          .totals-row { display:flex; justify-content:space-between; padding:8px 10px; border-bottom:1px solid #eadbc8; }
          .totals-row:last-child { border-bottom:none; font-weight:700; background:#faf4eb; }
          .note { margin-top:16px; font-size:12px; color:#6b5d4f; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="brand">MOCA</div>
            <div class="title">Hóa đơn bán hàng</div>
            <div>Nội thất Store - 127 Bình Lợi, Bình Thạnh, TP.HCM</div>
          </div>
          <div class="meta">
            <p><strong>Mã hóa đơn:</strong> #${order.orderId || "N/A"}</p>
            <p><strong>Ngày tạo:</strong> ${order.createdAt ? new Date(order.createdAt).toLocaleString("vi-VN") : "N/A"}</p>
            <p><strong>SĐT:</strong> ${order.phone || "N/A"}</p>
            <p><strong>Địa chỉ:</strong> ${order.shippingAddress || "N/A"}</p>
            <p><strong>Thanh toán:</strong> ${payment.label || "N/A"}</p>
            ${payment.reference ? `<p><strong>Mã CK:</strong> ${payment.reference}</p>` : ""}
          </div>
        </div>

        <div class="grid">
          <div class="card"><small>Trạng thái</small><strong>${order.status || "N/A"}</strong></div>
          <div class="card"><small>Tổng tiền</small><strong>${Number(order.totalPrice || 0).toLocaleString("vi-VN")} đ</strong></div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Sản phẩm</th>
              <th style="text-align:center; width:80px;">SL</th>
              <th style="text-align:right; width:150px;">Đơn giá</th>
              <th style="text-align:right; width:160px;">Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || "<tr><td colspan='4' style='text-align:center;'>Không có sản phẩm</td></tr>"}
          </tbody>
        </table>

        <div class="totals">
          <div class="totals-row"><span>Tổng tạm tính</span><strong>${subtotal.toLocaleString("vi-VN")} đ</strong></div>
          <div class="totals-row"><span>Tổng thanh toán</span><strong>${Number(order.totalPrice || 0).toLocaleString("vi-VN")} đ</strong></div>
        </div>

        <div class="note">Cảm ơn quý khách đã mua hàng tại MOCA.</div>
      </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    window.setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  const handleToggleUserBlock = (userId, nextBlockedState) => {
    Promise.resolve(setUserBlocked(userId, nextBlockedState))
      .then(loadData)
      .catch((error) => alert("Lỗi cập nhật người dùng: " + error.message));
  };

  const handleSetUserRole = (userId, nextRole) => {
    Promise.resolve(setUserRole(userId, nextRole))
      .then(loadData)
      .catch((error) => alert("Lỗi cập nhật vai trò: " + error.message));
  };

  const handleApproveReview = (reviewId) => {
    Promise.resolve(updateReviewStatus(reviewId, "approved"))
      .then(loadData)
      .catch((error) => alert("Lỗi duyệt đánh giá: " + error.message));
  };

  const handleDeleteReview = (reviewId) => {
    Promise.resolve(deleteReview(reviewId))
      .then(loadData)
      .catch((error) => alert("Lỗi xóa đánh giá: " + error.message));
  };

  const loadInventoryModuleData = async () => {
    try {
      const [overview, alerts, productStatus, transactions] = await Promise.all([
        getInventoryOverview(INVENTORY_LOW_STOCK_THRESHOLD),
        getInventoryAlerts(INVENTORY_LOW_STOCK_THRESHOLD),
        getInventoryProductStatus(),
        getInventoryTransactions({ limit: 40 })
      ]);

      setInventoryOverview(overview);
      setInventoryAlerts(Array.isArray(alerts) ? alerts : []);
      setInventoryTransactions(Array.isArray(transactions) ? transactions : []);

      const statusMap = {};
      (Array.isArray(productStatus) ? productStatus : []).forEach((item) => {
        statusMap[item.productId] = item;
      });
      setInventoryProductStatusMap(statusMap);
    } catch (error) {
      alert("Lỗi tải dữ liệu kho: " + error.message);
    }
  };

  const loadInventoryHistory = async () => {
    try {
      setInventoryHistoryLoading(true);
      const transactions = await getInventoryTransactions({ limit: 40 });
      setInventoryTransactions(Array.isArray(transactions) ? transactions : []);
    } catch (error) {
      alert("Lỗi tải lịch sử kho: " + error.message);
    } finally {
      setInventoryHistoryLoading(false);
    }
  };

  const handleCreateInventoryMovement = async (event) => {
    event.preventDefault();

    const productId = Number.parseInt(movementForm.productId, 10);
    const quantity = Number.parseInt(movementForm.quantity, 10);
    const direction = movementForm.direction;
    const note = movementForm.note.trim();
    const unitCost = Number.parseFloat(movementForm.unitCost || "0");

    if (!productId || !quantity || quantity <= 0) {
      alert("Vui lòng chọn sản phẩm và nhập số lượng hợp lệ.");
      return;
    }

    const product = products.find((item) => item.id === productId);
    if (!product) {
      alert("Không tìm thấy sản phẩm.");
      return;
    }

    if (direction === "export" && quantity > Number(product.stock || 0)) {
      alert("Số lượng xuất vượt quá tồn kho hiện tại.");
      return;
    }

    if (direction === "import" && (!Number.isFinite(unitCost) || unitCost <= 0)) {
      alert("Vui lòng nhập giá nhập kho hợp lệ (> 0).");
      return;
    }

    const reason = note;
    if (!reason) {
      alert("Vui lòng nhập lý do nhập/xuất.");
      return;
    }

    const delta = direction === "export" ? -quantity : quantity;
    setMovementSubmitting(true);
    try {
      const costPrefix =
        direction === "import"
          ? `Giá nhập ${Number(unitCost || 0).toLocaleString("vi-VN")} ₫ | `
          : "";

      await updateInventoryStock(product, {
        delta,
        importUnitCost: direction === "import" ? unitCost : null,
        reason: `${direction === "export" ? "Xuất kho" : "Nhập kho"}: ${costPrefix}${reason}`
      });
      setMovementForm((prev) => ({
        ...prev,
        quantity: "",
        unitCost: "",
        note: INVENTORY_REASON_TEMPLATE[prev.direction] || ""
      }));
    } finally {
      setMovementSubmitting(false);
    }
  };

  const handleMovementDirectionChange = (direction) => {
    setMovementForm((prev) => {
      const currentNote = prev.note.trim();
      const importTemplate = INVENTORY_REASON_TEMPLATE.import;
      const exportTemplate = INVENTORY_REASON_TEMPLATE.export;
      const shouldReplaceNote = !currentNote || currentNote === importTemplate || currentNote === exportTemplate;

      return {
        ...prev,
        direction,
        unitCost: direction === "import" ? prev.unitCost : "",
        note: shouldReplaceNote ? (INVENTORY_REASON_TEMPLATE[direction] || "") : prev.note
      };
    });
  };

  const handleMovementModeSelect = (direction) => {
    handleMovementDirectionChange(direction);

    const formElement = document.getElementById("inventory-movement-form");
    if (formElement) {
      formElement.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const handlePrefillMovement = (productId, direction) => {
    setMovementForm((prev) => ({
      ...prev,
      productId: String(productId),
      direction,
      unitCost: direction === "import" ? prev.unitCost : "",
      note: prev.note.trim() ? prev.note : (INVENTORY_REASON_TEMPLATE[direction] || "")
    }));

    const formElement = document.getElementById("inventory-movement-form");
    if (formElement) {
      formElement.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const updateInventoryStock = async (product, payload) => {
    setInventorySavingId(product.id);

    try {
      await adjustInventory({
        productId: product.id,
        delta: payload.delta,
        reason: payload.reason
      });

      if (Number.isFinite(payload.importUnitCost) && Number(payload.importUnitCost) > 0 && isAdmin) {
        const nextStock = Math.max(0, Number(product.stock || 0) + Number(payload.delta || 0));
        await updateProduct(product.id, {
          ...product,
          costPrice: Number(payload.importUnitCost),
          stock: nextStock
        });
      }

      await Promise.all([loadData(), loadInventoryModuleData()]);
    } catch (error) {
      alert("Lỗi cập nhật tồn kho: " + error.message);
    } finally {
      setInventorySavingId(null);
    }
  };

  const normalizedKeyword = orderSearchKeyword.trim().toLowerCase();
  const filteredOrders = orders.filter((order) => {
    const normalizedStatus = (order.status || "").toLowerCase();
    const byStatus =
      orderStatusFilter === "all" || normalizedStatus === orderStatusFilter;

    const orderCode = String(order.orderId || "").toLowerCase();
    const phone = String(order.phone || "").toLowerCase();
    const byKeyword =
      !normalizedKeyword ||
      orderCode.includes(normalizedKeyword) ||
      phone.includes(normalizedKeyword);

    return byStatus && byKeyword;
  });

  const pendingReviews = reviews.filter((review) => review.status === "pending");
  const lowStockProducts = products.filter((product) => Number(product.stock || 0) < INVENTORY_LOW_STOCK_THRESHOLD).length;
  const awaitingPaymentOrders = orders.filter((order) => String(order.status || "").toLowerCase() === "awaiting_payment").length;

  const totalInventory = products.reduce((sum, product) => sum + Number(product.stock || 0), 0);
  const inventoryValue = products.reduce((sum, product) => {
    return sum + Number(product.price || 0) * Number(product.stock || 0);
  }, 0);

  const formatCurrency = (value) => Number(value || 0).toLocaleString("vi-VN") + " ₫";
  const formatCurrencyCompact = (value) => {
    const amount = Number(value || 0);
    if (amount >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(1)} tỷ`;
    if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)} triệu`;
    if (amount >= 1_000) return `${(amount / 1_000).toFixed(1)} nghìn`;
    return amount.toLocaleString("vi-VN");
  };

  const getImportCostFromReason = (reason) => {
    const text = String(reason || "");
    const match = text.match(/Giá nhập\s+([\d.,]+)\s*₫/i);
    return match ? `${match[1]} ₫` : "-";
  };

  const movementSelectedProduct = useMemo(() => {
    const selectedId = Number.parseInt(movementForm.productId, 10);
    if (!selectedId) return null;
    return products.find((product) => product.id === selectedId) || null;
  }, [movementForm.productId, products]);

  const movementQuantity = Number.parseInt(movementForm.quantity || "0", 10);
  const isExportInsufficient =
    movementForm.direction === "export" &&
    movementSelectedProduct &&
    movementQuantity > 0 &&
    movementQuantity > Number(movementSelectedProduct.stock || 0);

  const analyticsOrders = useMemo(() => {
    if (analyticsRange === "all") {
      return orders;
    }

    const days = Number(analyticsRange.replace("d", ""));
    const now = new Date();
    const threshold = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days);

    return orders.filter((order) => {
      if (!order.createdAt) {
        return false;
      }
      const created = new Date(order.createdAt);
      return !Number.isNaN(created.getTime()) && created >= threshold;
    });
  }, [orders, analyticsRange]);

  const completedOrders = useMemo(
    () => analyticsOrders.filter((order) => String(order.status || "").toLowerCase() === "completed"),
    [analyticsOrders]
  );

  const processingOrders = useMemo(
    () => analyticsOrders.filter((order) => {
      const normalized = String(order.status || "").toLowerCase();
      return ["awaiting_payment", "pending", "confirmed", "shipping"].includes(normalized);
    }).length,
    [analyticsOrders]
  );

  const completedRevenue = completedOrders.reduce((sum, order) => sum + Number(order.totalPrice || 0), 0);
  const cancelledOrders = useMemo(
    () => analyticsOrders.filter((order) => String(order.status || "").toLowerCase() === "cancelled").length,
    [analyticsOrders]
  );
  const cancelRate = analyticsOrders.length > 0 ? (cancelledOrders / analyticsOrders.length) * 100 : 0;

  const newCustomersCount = useMemo(() => {
    if (analyticsRange === "all") {
      return users.length;
    }

    const days = Number(analyticsRange.replace("d", ""));
    const now = new Date();
    const threshold = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days);

    return users.filter((user) => {
      if (!user.createdAt) return false;
      const created = new Date(user.createdAt);
      return !Number.isNaN(created.getTime()) && created >= threshold;
    }).length;
  }, [users, analyticsRange]);

  useEffect(() => {
    if (adminTab !== "analytics") {
      return;
    }

    if (completedOrders.length === 0) {
      setTopSellingProduct(null);
      setTopSellingLoading(false);
      return;
    }

    let disposed = false;

    const loadTopSellingProduct = async () => {
      try {
        setTopSellingLoading(true);

        const detailList = await Promise.all(
          completedOrders.map((order) => getOrderDetail(order.orderId))
        );

        if (disposed) {
          return;
        }

        const soldByProduct = new Map();
        detailList.forEach((detail) => {
          detail?.items?.forEach((item) => {
            const productId = Number(item.productId || 0);
            const quantity = Number(item.quantity || 0);
            if (!productId || quantity <= 0) return;

            const product = products.find((current) => current.id === productId);
            const previous = soldByProduct.get(productId) || {
              productId,
              name: product?.name || `#${productId}`,
              quantity: 0
            };

            previous.quantity += quantity;
            soldByProduct.set(productId, previous);
          });
        });

        const topItem = [...soldByProduct.values()].sort((a, b) => b.quantity - a.quantity)[0] || null;
        setTopSellingProduct(topItem);
      } catch {
        if (!disposed) {
          setTopSellingProduct(null);
        }
      } finally {
        if (!disposed) {
          setTopSellingLoading(false);
        }
      }
    };

    loadTopSellingProduct();

    return () => {
      disposed = true;
    };
  }, [adminTab, completedOrders, products]);

  const statusAnalytics = useMemo(() => {
    const total = analyticsOrders.length || 1;
    const statusKeys = ["awaiting_payment", "pending", "confirmed", "shipping", "completed", "cancelled"];

    return statusKeys.map((status) => {
      const count = analyticsOrders.filter((order) => String(order.status || "pending").toLowerCase() === status).length;
      return {
        status,
        label: ADMIN_ORDER_STATUS_META[status] || status,
        count,
        percent: Math.round((count / total) * 100)
      };
    });
  }, [analyticsOrders]);

  const monthlyOrderAnalytics = useMemo(() => {
    const now = new Date();
    const result = [];

    for (let i = 5; i >= 0; i -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const month = date.getMonth() + 1;
      const year = date.getFullYear();

      const inMonth = analyticsOrders.filter((order) => {
        if (!order.createdAt) return false;
        const created = new Date(order.createdAt);
        return created.getFullYear() === year && created.getMonth() + 1 === month;
      });

      const monthRevenue = inMonth.reduce((sum, order) => sum + Number(order.totalPrice || 0), 0);
      result.push({
        monthLabel: `T${month}/${String(year).slice(-2)}`,
        orderCount: inMonth.length,
        revenue: monthRevenue
      });
    }

    return result;
  }, [analyticsOrders]);

  const monthlyPeak = Math.max(1, ...monthlyOrderAnalytics.map((item) => item.orderCount));
  const monthlyTicks = useMemo(() => {
    return [1, 0.75, 0.5, 0.25, 0].map((ratio) => Math.round(monthlyPeak * ratio));
  }, [monthlyPeak]);

  const categoryAnalytics = useMemo(() => {
    return categories
      .map((category) => {
        const productsInCategory = products.filter((product) => product.categoryId === category.id);
        const stock = productsInCategory.reduce((sum, product) => sum + Number(product.stock || 0), 0);
        const inventory = productsInCategory.reduce(
          (sum, product) => sum + Number(product.price || 0) * Number(product.stock || 0),
          0
        );

        return {
          id: category.id,
          name: category.name,
          productCount: productsInCategory.length,
          stock,
          inventory
        };
      })
      .sort((a, b) => b.inventory - a.inventory)
      .slice(0, 5);
  }, [categories, products]);

  useEffect(() => {
    if (isInventoryManager && adminTab === "inventory") {
      loadInventoryModuleData();
    }
  }, [adminTab, isInventoryManager]);

  const inventoryKeywordNormalized = inventoryKeyword.trim().toLowerCase();
  const inventoryProducts = useMemo(() => {
    return products
      .filter((product) => {
        const categoryName = categories.find((category) => category.id === product.categoryId)?.name || "";
        const productText = `${product.name || ""} ${categoryName} ${product.id}`.toLowerCase();
        const matchesKeyword = !inventoryKeywordNormalized || productText.includes(inventoryKeywordNormalized);

        const currentStock = Number(product.stock || 0);
        const matchesFilter =
          inventoryFilter === "all" ||
          (inventoryFilter === "out" && currentStock === 0) ||
          (inventoryFilter === "low" && currentStock > 0 && currentStock < INVENTORY_LOW_STOCK_THRESHOLD) ||
          (inventoryFilter === "ok" && currentStock >= INVENTORY_LOW_STOCK_THRESHOLD);

        return matchesKeyword && matchesFilter;
      })
      .map((product) => {
        const status = inventoryProductStatusMap[product.id] || {};
        return {
          ...product,
          soldUnits: Number(status.soldUnits || 0),
          pendingImportUnits: Number(status.pendingImportUnits || 0)
        };
      })
      .sort((a, b) => Number(a.stock || 0) - Number(b.stock || 0));
  }, [products, categories, inventoryKeywordNormalized, inventoryFilter, inventoryProductStatusMap]);

  const inventoryFilterLabel = useMemo(() => {
    if (inventoryFilter === "out") return "Hết hàng";
    if (inventoryFilter === "low") return `Sắp hết (< ${INVENTORY_LOW_STOCK_THRESHOLD})`;
    if (inventoryFilter === "ok") return `Ổn định (>= ${INVENTORY_LOW_STOCK_THRESHOLD})`;
    return "Tất cả tồn kho";
  }, [inventoryFilter]);

  const inventoryStats = useMemo(() => {
    const outCount = inventoryProducts.filter((product) => Number(product.stock || 0) === 0).length;
    const lowCount = inventoryProducts.filter((product) => {
      const stock = Number(product.stock || 0);
      return stock > 0 && stock < INVENTORY_LOW_STOCK_THRESHOLD;
    }).length;
    const value = inventoryProducts.reduce(
      (sum, product) => sum + Number(product.price || 0) * Number(product.stock || 0),
      0
    );

    return {
      visibleCount: inventoryProducts.length,
      outCount,
      lowCount,
      value,
      soldUnits: Number(inventoryOverview?.soldUnits || 0),
      pendingImportUnits: Number(inventoryOverview?.pendingImportUnits || 0)
    };
  }, [inventoryProducts, inventoryOverview]);

  const handleExportAnalyticsExcel = () => {
    const workbook = XLSX.utils.book_new();
    const generatedAt = new Date().toLocaleString("vi-VN");
    const selectedRangeLabel =
      ADMIN_ANALYTICS_RANGE_OPTIONS.find((option) => option.value === analyticsRange)?.label || "Toàn bộ";

    const kpiRows = [
      { "Chỉ số": "Khoảng thời gian", "Giá trị": selectedRangeLabel, "Ghi chú": "Bộ lọc hiện tại" },
      { "Chỉ số": "Thời điểm xuất", "Giá trị": generatedAt, "Ghi chú": "Giờ máy hiện tại" },
      { "Chỉ số": "Tổng doanh thu", "Giá trị": Number(completedRevenue || 0), "Ghi chú": "Đơn hoàn tất" },
      { "Chỉ số": "Số đơn hàng", "Giá trị": analyticsOrders.length, "Ghi chú": "Theo khoảng thời gian" },
      {
        "Chỉ số": "Sản phẩm bán chạy",
        "Giá trị": topSellingProduct?.name || "Chưa có dữ liệu",
        "Ghi chú": topSellingProduct ? `${topSellingProduct.quantity} sản phẩm` : "Không có đơn completed"
      },
      { "Chỉ số": "Khách hàng mới", "Giá trị": newCustomersCount, "Ghi chú": "Theo khoảng thời gian" },
      {
        "Chỉ số": "Tỉ lệ hủy đơn",
        "Giá trị": `${cancelRate.toFixed(1)}%`,
        "Ghi chú": `${cancelledOrders}/${analyticsOrders.length} đơn`
      }
    ];

    const statusRows = statusAnalytics.map((item) => ({
      "Trạng thái": item.label,
      "Số đơn": item.count,
      "Tỉ lệ (%)": item.percent
    }));

    const monthlyRows = monthlyOrderAnalytics.map((month) => ({
      "Tháng": month.monthLabel,
      "Số đơn": month.orderCount,
      "Doanh thu": Number(month.revenue || 0)
    }));

    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(kpiRows), "KPI");
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(statusRows), "TrangThaiDon");
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(monthlyRows), "XuHuongThang");

    const now = new Date();
    const fileName = `thong-ke-admin-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  };

  const handleExportInventoryExcel = () => {
    const workbook = XLSX.utils.book_new();

    const inventoryRows = inventoryProducts.map((product) => {
      const categoryName = categories.find((category) => category.id === product.categoryId)?.name || "N/A";
      const stock = Number(product.stock || 0);
      return {
        "Mã sản phẩm": product.id,
        "Tên sản phẩm": product.name,
        "Danh mục": categoryName,
        "Tồn kho": stock,
        "Giá nhập": Number(product.costPrice || 0),
        "Giá xuất": Number(product.price || 0),
        "Giá trị tồn": Number(product.price || 0) * stock
      };
    });

    const historyRows = inventoryTransactions.map((transaction) => ({
      "Thời gian": transaction.createdAt ? new Date(transaction.createdAt).toLocaleString("vi-VN") : "N/A",
      "Sản phẩm": transaction.productName,
      "Mã sản phẩm": transaction.productId,
      "Tồn cũ": Number(transaction.previousStock || 0),
      "Biến động": Number(transaction.changeQuantity || 0),
      "Tồn mới": Number(transaction.newStock || 0),
      "Lý do": transaction.reason || "",
      "Người thao tác": transaction.actorName || "Hệ thống"
    }));

    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(inventoryRows), "TonKho");
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(historyRows), "LichSuKho");

    const now = new Date();
    const fileName = `bao-cao-kho-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  };

  if (loading) return <div className="loading">Đang tải...</div>;

  return (
    <section className="admin-page admin-page-moca">
      <nav className="breadcrumb" aria-label="breadcrumb">
        <Link to="/">Trang chủ</Link>
        <span>&gt;</span>
        <span>Quản lý</span>
      </nav>

      <header className="admin-hero">
        <div>
          <span className="section-eyebrow">MOCA ADMIN</span>
          <h2>Bảng điều khiển quản trị</h2>
          <p>Theo dõi vận hành cửa hàng theo thời gian thực, xử lý đơn hàng và kiểm soát chất lượng dữ liệu.</p>
        </div>
        <div className="admin-hero-meta">
          <span>{orders.length} đơn hàng</span>
          <span>{awaitingPaymentOrders} chờ xác nhận CK</span>
          <span>{lowStockProducts} sản phẩm sắp hết</span>
        </div>
      </header>
      {pageError && <div className="error">{pageError}</div>}

      <div className="admin-tab-row">
        <button className={adminTab === "analytics" ? "filter-btn admin-tab-btn active" : "filter-btn admin-tab-btn"} onClick={() => setAdminTab("analytics")}>Thống kê</button>
        {isInventoryManager && <button className={adminTab === "inventory" ? "filter-btn admin-tab-btn active" : "filter-btn admin-tab-btn"} onClick={() => setAdminTab("inventory")}>Kho hàng</button>}
        {isAdmin && <button className={adminTab === "products" ? "filter-btn admin-tab-btn active" : "filter-btn admin-tab-btn"} onClick={() => setAdminTab("products")}>Sản phẩm</button>}
        {isAdmin && <button className={adminTab === "categories" ? "filter-btn admin-tab-btn active" : "filter-btn admin-tab-btn"} onClick={() => setAdminTab("categories")}>Danh mục</button>}
        <button className={adminTab === "orders" ? "filter-btn admin-tab-btn active" : "filter-btn admin-tab-btn"} onClick={() => setAdminTab("orders")}>Đơn hàng</button>
        {isAdmin && <button className={adminTab === "users" ? "filter-btn admin-tab-btn active" : "filter-btn admin-tab-btn"} onClick={() => setAdminTab("users")}>Tài khoản</button>}
        <button className={adminTab === "reviews" ? "filter-btn admin-tab-btn active" : "filter-btn admin-tab-btn"} onClick={() => setAdminTab("reviews")}>Đánh giá</button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">📦</div>
          <div className="stat-info">
            <div className="stat-value">{products.length}</div>
            <div className="stat-label">Tổng sản phẩm</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📁</div>
          <div className="stat-info">
            <div className="stat-value">{categories.length}</div>
            <div className="stat-label">Danh mục</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-info">
            <div className="stat-value">{totalInventory}</div>
            <div className="stat-label">Tổng tồn kho</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">💰</div>
          <div className="stat-info">
            <div className="stat-value">{formatCurrencyCompact(inventoryValue)}</div>
            <div className="stat-label">Giá trị kho (VNĐ)</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-info">
            <div className="stat-value">{users.length}</div>
            <div className="stat-label">Khách hàng đã đăng ký</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">⭐</div>
          <div className="stat-info">
            <div className="stat-value">{pendingReviews.length}</div>
            <div className="stat-label">Đánh giá chờ duyệt</div>
          </div>
        </div>
      </div>

      {adminTab === "analytics" && (
      <div className="admin-section admin-analytics-section">
        <div className="section-header">
          <h3>Thống kê vận hành</h3>
          <div className="admin-analytics-header-actions">
            <span className="order-count">{analyticsOrders.length} đơn trong khoảng chọn</span>
            <button type="button" className="btn-add admin-export-btn" onClick={handleExportAnalyticsExcel}>
              Xuất Excel
            </button>
          </div>
        </div>

        <div className="admin-analytics-range-row" role="tablist" aria-label="Khoảng thời gian thống kê">
          {ADMIN_ANALYTICS_RANGE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={analyticsRange === option.value ? "filter-btn active" : "filter-btn"}
              onClick={() => setAnalyticsRange(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="admin-analytics-kpis">
          <article className="admin-analytics-kpi-card kpi-revenue">
            <p className="admin-analytics-kpi-label">Tổng doanh thu</p>
            <strong>{formatCurrency(completedRevenue)}</strong>
            <small>{completedOrders.length} đơn hoàn tất</small>
          </article>
          <article className="admin-analytics-kpi-card kpi-orders">
            <p className="admin-analytics-kpi-label">Số đơn hàng</p>
            <strong>{analyticsOrders.length}</strong>
            <small>{processingOrders} đơn đang xử lý</small>
          </article>
          <article className="admin-analytics-kpi-card kpi-product">
            <p className="admin-analytics-kpi-label">Sản phẩm bán chạy</p>
            <strong className="admin-analytics-kpi-ellipsis">
              {topSellingLoading ? "Đang tính..." : topSellingProduct?.name || "Chưa có dữ liệu"}
            </strong>
            <small>
              {topSellingLoading
                ? "Đang tải chi tiết đơn"
                : topSellingProduct
                ? `${topSellingProduct.quantity} sản phẩm đã bán`
                : "Cần đơn completed để thống kê"}
            </small>
          </article>
          <article className="admin-analytics-kpi-card kpi-customers">
            <p className="admin-analytics-kpi-label">Khách hàng mới</p>
            <strong>{newCustomersCount}</strong>
            <small>Theo khoảng thời gian đang chọn</small>
          </article>
          <article className="admin-analytics-kpi-card kpi-cancel">
            <p className="admin-analytics-kpi-label">Tỉ lệ hủy đơn</p>
            <strong>{cancelRate.toFixed(1)}%</strong>
            <small>{cancelledOrders} / {analyticsOrders.length} đơn</small>
          </article>
        </div>

        <div className="admin-analytics-layout">
          <section className="admin-analytics-panel">
            <h4>Phân bố trạng thái đơn</h4>
            <div className="admin-analytics-bars">
              {statusAnalytics.map((item) => (
                <div className="admin-analytics-bar-row" key={item.status}>
                  <div className="admin-analytics-bar-head">
                    <span className="admin-analytics-status-name">
                      <i className={`admin-analytics-status-dot status-${item.status}`} aria-hidden="true" />
                      {item.label}
                    </span>
                    <span className="admin-analytics-bar-meta">
                      <strong>{item.count} đơn</strong>
                      <em>{item.percent}%</em>
                    </span>
                  </div>
                  <div className="admin-analytics-track">
                    <div
                      className={`admin-analytics-fill status-${item.status}`}
                      style={{ width: `${Math.max(item.percent, item.count > 0 ? 4 : 0)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="admin-analytics-panel">
            <h4>Top danh mục theo giá trị tồn</h4>
            {categoryAnalytics.length > 0 ? (
              <div className="admin-analytics-category-list">
                {categoryAnalytics.map((item) => (
                  <article className="admin-analytics-category-item" key={item.id}>
                    <div>
                      <strong>{item.name}</strong>
                      <p>{item.productCount} sản phẩm • {item.stock} tồn kho</p>
                    </div>
                    <span>{formatCurrencyCompact(item.inventory)}</span>
                  </article>
                ))}
              </div>
            ) : (
              <p className="empty-row">Chưa có danh mục để phân tích</p>
            )}
          </section>
        </div>

        <section className="admin-analytics-panel admin-analytics-monthly-panel">
          <h4>Xu hướng đơn hàng 6 tháng gần nhất</h4>
          <div className="admin-analytics-chart-shell">
            <aside className="admin-analytics-chart-y-axis" aria-hidden="true">
              {monthlyTicks.map((tick, index) => (
                <span key={`${tick}-${index}`}>{tick}</span>
              ))}
            </aside>

            <div className="admin-analytics-chart-main">
              <div className="admin-analytics-chart-grid-lines" aria-hidden="true">
                {monthlyTicks.map((tick, index) => (
                  <span key={`${tick}-${index}`} />
                ))}
              </div>

              <div className="admin-analytics-monthly-grid">
                {monthlyOrderAnalytics.map((month) => (
                  <article className="admin-analytics-month-item" key={month.monthLabel}>
                    <div className="admin-analytics-month-bar-wrap">
                      <div
                        className="admin-analytics-month-bar"
                        style={{ height: `${Math.max(8, (month.orderCount / monthlyPeak) * 100)}%` }}
                        title={`${month.orderCount} đơn`}
                      />
                    </div>
                    <strong>{month.orderCount}</strong>
                    <span>{month.monthLabel}</span>
                    <small>{formatCurrencyCompact(month.revenue)}</small>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
      )}

      {isInventoryManager && adminTab === "inventory" && (
      <div className="admin-section inventory-shell">
        <header className="inventory-head">
          <div>
            <h3>Quản lý kho hàng</h3>
            <p>
              Theo dõi tồn kho theo thời gian thực, điều chỉnh nhanh và lưu lịch sử nhập/xuất đầy đủ.
            </p>
          </div>
          <div className="admin-analytics-header-actions">
            <span className="order-count">{inventoryStats.visibleCount}/{products.length} sản phẩm</span>
            <button type="button" className="btn-add admin-export-btn" onClick={handleExportInventoryExcel}>
              Xuất Excel kho
            </button>
          </div>
        </header>

        <section className="inventory-kpis">
          <article className="inventory-kpi-card">
            <p>Sản phẩm đang xem</p>
            <strong>{inventoryStats.visibleCount}</strong>
            <small>Bộ lọc: {inventoryFilterLabel}</small>
          </article>
          <article className="inventory-kpi-card danger">
            <p>Hết hàng</p>
            <strong>{inventoryStats.outCount}</strong>
            <small>Cần nhập thêm ngay</small>
          </article>
          <article className="inventory-kpi-card warning">
            <p>Sắp hết</p>
            <strong>{inventoryStats.lowCount}</strong>
            <small>Ngưỡng nhỏ hơn {INVENTORY_LOW_STOCK_THRESHOLD}</small>
          </article>
          <article className="inventory-kpi-card success">
            <p>Giá trị tồn</p>
            <strong>{formatCurrencyCompact(inventoryStats.value)}</strong>
            <small>{formatCurrency(inventoryStats.value)}</small>
          </article>
          <article className="inventory-kpi-card">
            <p>Số đã bán</p>
            <strong>{inventoryStats.soldUnits}</strong>
            <small>Tổng đơn không hủy</small>
          </article>
          <article className="inventory-kpi-card">
            <p>Đang chờ nhập</p>
            <strong>{inventoryStats.pendingImportUnits}</strong>
            <small>Từ các phiếu chưa xác nhận</small>
          </article>
        </section>

        <section className="inventory-controls">
          <div className="inventory-control-group grow wide">
            <label>Tìm sản phẩm</label>
            <input
              type="text"
              className="order-search-input"
              placeholder="Tên sản phẩm, mã hoặc danh mục"
              value={inventoryKeyword}
              onChange={(event) => setInventoryKeyword(event.target.value)}
            />
          </div>

          <div className="inventory-control-group">
            <label>Lọc tồn kho</label>
            <select
              className="order-filter-select"
              value={inventoryFilter}
              onChange={(event) => setInventoryFilter(event.target.value)}
            >
              <option value="all">Tất cả tồn kho</option>
              <option value="out">Hết hàng</option>
              <option value="low">Sắp hết (&lt; {INVENTORY_LOW_STOCK_THRESHOLD})</option>
              <option value="ok">Ổn định (&gt;= {INVENTORY_LOW_STOCK_THRESHOLD})</option>
            </select>
          </div>
        </section>

        <div className="table-container inventory-table-wrap">
          <table className="admin-table inventory-table">
            <thead>
              <tr>
                <th>Mã SP</th>
                <th>Tên sản phẩm</th>
                <th>Nhà cung cấp</th>
                <th>Danh mục</th>
                <th>Tồn hiện tại</th>
                <th>Đã bán</th>
                <th>Chờ nhập</th>
                <th>Giá nhập</th>
                <th>Giá xuất</th>
                <th>Giá trị tồn</th>
                <th>Nhập/Xuất</th>
              </tr>
            </thead>
            <tbody>
              {inventoryProducts.map((product) => {
                const stock = Number(product.stock || 0);
                const categoryName = categories.find((category) => category.id === product.categoryId)?.name || "N/A";
                const isSavingRow = inventorySavingId === product.id;

                return (
                  <tr key={product.id}>
                    <td>#{product.id}</td>
                    <td className="product-name">{product.name}</td>
                    <td>{product.supplierName || "Chưa gắn NCC"}</td>
                    <td>{categoryName}</td>
                    <td className="inventory-stock-cell">
                      <span
                        className={
                          stock === 0
                            ? "stock-badge out"
                            : stock < INVENTORY_LOW_STOCK_THRESHOLD
                            ? "stock-badge low"
                            : "stock-badge ok"
                        }
                      >
                        {stock}
                      </span>
                    </td>
                    <td>{Number(product.soldUnits || 0)}</td>
                    <td>{Number(product.pendingImportUnits || 0)}</td>
                    <td className="price-cell">{formatCurrency(Number(product.costPrice || 0))}</td>
                    <td className="price-cell">{formatCurrency(Number(product.price || 0))}</td>
                    <td className="price-cell">{formatCurrency(Number(product.price || 0) * stock)}</td>
                    <td>
                      <div className="inventory-row-actions">
                        <button
                          type="button"
                          className="btn-edit"
                          onClick={() => handlePrefillMovement(product.id, "import")}
                        >
                          Nhập
                        </button>
                        <button
                          type="button"
                          className="btn-delete"
                          onClick={() => handlePrefillMovement(product.id, "export")}
                          disabled={isSavingRow || stock <= 0}
                        >
                          Xuất
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {inventoryProducts.length === 0 && (
                <tr>
                  <td colSpan={11} className="empty-row">Không có sản phẩm phù hợp bộ lọc kho</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <section className="inventory-subgrid">
          <article className="inventory-card inventory-movement-card">
            <div className="section-header">
              <h3>Phiếu nhập/xuất kho</h3>
              <span className="order-count">Chọn sản phẩm từ bảng hoặc chọn thủ công</span>
            </div>

            <div className="inventory-mode-actions">
              <button
                type="button"
                className={movementForm.direction === "import" ? "btn-edit" : "btn-add"}
                onClick={() => handleMovementModeSelect("import")}
              >
                Tạo phiếu nhập
              </button>
              <button
                type="button"
                className={movementForm.direction === "export" ? "btn-delete" : "btn-add"}
                onClick={() => handleMovementModeSelect("export")}
              >
                Tạo phiếu xuất
              </button>
            </div>

            <form id="inventory-movement-form" className="inventory-inline-form" onSubmit={handleCreateInventoryMovement}>
              <select
                value={movementForm.productId}
                onChange={(event) => setMovementForm((prev) => ({ ...prev, productId: event.target.value }))}
                required
              >
                <option value="">Chọn sản phẩm</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>{product.name}</option>
                ))}
              </select>
              <select
                value={movementForm.direction}
                onChange={(event) => handleMovementDirectionChange(event.target.value)}
                required
              >
                <option value="import">Nhập kho</option>
                <option value="export">Xuất kho</option>
              </select>
              <input
                type="number"
                min="1"
                placeholder="Số lượng"
                value={movementForm.quantity}
                onChange={(event) => setMovementForm((prev) => ({ ...prev, quantity: event.target.value }))}
                required
              />
              <input
                type="number"
                min="0"
                step="1000"
                placeholder="Giá nhập kho"
                value={movementForm.unitCost}
                onChange={(event) => setMovementForm((prev) => ({ ...prev, unitCost: event.target.value }))}
                disabled={movementForm.direction !== "import"}
                required={movementForm.direction === "import"}
              />
              <input
                type="text"
                placeholder="Lý do bắt buộc"
                value={movementForm.note}
                onChange={(event) => setMovementForm((prev) => ({ ...prev, note: event.target.value }))}
                required
              />
              <button type="submit" className="btn-edit" disabled={movementSubmitting || isExportInsufficient}>
                {movementSubmitting ? "Đang xử lý..." : "Xác nhận phiếu"}
              </button>
            </form>

            {movementSelectedProduct && (
              <p className="inventory-movement-help">
                Đang chọn: <strong>{movementSelectedProduct.name}</strong> | Tồn hiện tại: {Number(movementSelectedProduct.stock || 0)}
              </p>
            )}

            {isExportInsufficient && (
              <p className="inventory-movement-error">
                Số lượng xuất lớn hơn tồn kho hiện tại. Vui lòng giảm số lượng hoặc chọn nhập kho.
              </p>
            )}

            <div className="table-container">
              <table className="admin-table inventory-history-table">
                <thead>
                  <tr>
                    <th>Thời gian</th>
                    <th>Sản phẩm</th>
                    <th>Loại</th>
                    <th>Số lượng</th>
                    <th>Giá nhập</th>
                    <th>Tồn mới</th>
                    <th>Lý do</th>
                  </tr>
                </thead>
                <tbody>
                  {inventoryTransactions.slice(0, 12).map((transaction) => {
                    const change = Number(transaction.changeQuantity || 0);
                    return (
                      <tr key={`movement-${transaction.id}`}>
                        <td>{transaction.createdAt ? new Date(transaction.createdAt).toLocaleString("vi-VN") : "N/A"}</td>
                        <td className="product-name">{transaction.productName}</td>
                        <td>
                          <span className={change >= 0 ? "stock-badge ok" : "stock-badge low"}>
                            {change >= 0 ? "Nhập" : "Xuất"}
                          </span>
                        </td>
                        <td>{Math.abs(change)}</td>
                        <td>{getImportCostFromReason(transaction.reason)}</td>
                        <td>{Number(transaction.newStock || 0)}</td>
                        <td>{transaction.reason || "N/A"}</td>
                      </tr>
                    );
                  })}
                  {inventoryTransactions.length === 0 && (
                    <tr>
                      <td colSpan={7} className="empty-row">Chưa có giao dịch nhập/xuất</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </article>

          <article className="inventory-card inventory-alert-card">
            <div className="section-header">
              <h3>Cảnh báo tồn kho</h3>
              <span className="order-count">{inventoryAlerts.length} cảnh báo</span>
            </div>
            <div className="table-container">
              <table className="admin-table inventory-history-table">
                <thead>
                  <tr>
                    <th>Sản phẩm</th>
                    <th>Tồn hiện tại</th>
                    <th>Mức độ</th>
                    <th>Gợi ý</th>
                  </tr>
                </thead>
                <tbody>
                  {inventoryAlerts.map((alert) => (
                    <tr key={`${alert.productId}-${alert.severity}`}>
                      <td className="product-name">{alert.productName} (#{alert.productId})</td>
                      <td>{alert.currentStock}</td>
                      <td>
                        <span className={alert.severity === "out" ? "stock-badge out" : "stock-badge low"}>
                          {alert.severity === "out" ? "Hết hàng" : "Sắp hết"}
                        </span>
                      </td>
                      <td>{alert.recommendation}</td>
                    </tr>
                  ))}
                  {inventoryAlerts.length === 0 && (
                    <tr>
                      <td colSpan={4} className="empty-row">Không có cảnh báo tồn kho</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </article>

          <article className="inventory-card inventory-supplier-card">
            <div className="section-header">
              <h3>Nhà cung cấp</h3>
              <span className="order-count">{suppliers.length} NCC</span>
            </div>

            <p className="inventory-movement-help">
              Còn {products.filter((product) => !product.supplierId).length} sản phẩm chưa có nhà cung cấp.
            </p>

            <div className="inventory-inline-form supplier-inline-form">
              <input
                type="text"
                placeholder="Tên nhà cung cấp"
                value={supplierQuickForm.name}
                onChange={(e) => setSupplierQuickForm((prev) => ({ ...prev, name: e.target.value }))}
              />
              <input
                type="text"
                placeholder="Số điện thoại"
                value={supplierQuickForm.phone}
                onChange={(e) => setSupplierQuickForm((prev) => ({ ...prev, phone: e.target.value }))}
              />
              <input
                type="email"
                placeholder="Email"
                value={supplierQuickForm.email}
                onChange={(e) => setSupplierQuickForm((prev) => ({ ...prev, email: e.target.value }))}
              />
              <input
                type="text"
                placeholder="Địa chỉ"
                value={supplierQuickForm.address}
                onChange={(e) => setSupplierQuickForm((prev) => ({ ...prev, address: e.target.value }))}
              />
              <button
                type="button"
                className="btn-edit"
                onClick={handleCreateSupplierQuick}
                disabled={supplierCreating}
              >
                {supplierCreating ? "Đang tạo..." : "Tạo NCC"}
              </button>
              <button
                type="button"
                className="btn-add"
                onClick={handleAutoAssignSuppliers}
                disabled={supplierAssigning}
              >
                {supplierAssigning ? "Đang gán NCC..." : "Tự gán NCC cho SP chưa có"}
              </button>
            </div>

            <div className="table-container">
              <table className="admin-table inventory-history-table">
                <thead>
                  <tr>
                    <th>Tên NCC</th>
                    <th>Liên hệ</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {suppliers.slice(0, 8).map((supplier) => (
                    <tr key={supplier.id}>
                      <td className="product-name">{supplier.name}</td>
                      <td>{supplier.phone || supplier.email || "N/A"}</td>
                      <td>
                        <span className={supplier.isActive ? "stock-badge ok" : "stock-badge low"}>
                          {supplier.isActive ? "Đang hoạt động" : "Ngưng"}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {suppliers.length === 0 && (
                    <tr>
                      <td colSpan={3} className="empty-row">Chưa có nhà cung cấp</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </article>
        </section>

        <section className="inventory-history-panel">
          <div className="section-header">
            <h3>Lịch sử nhập/xuất kho gần đây</h3>
            <button type="button" className="btn-edit" onClick={loadInventoryHistory} disabled={inventoryHistoryLoading}>
              {inventoryHistoryLoading ? "Đang tải..." : "Tải lại"}
            </button>
          </div>

          <div className="table-container">
            <table className="admin-table inventory-history-table">
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Sản phẩm</th>
                  <th>Tồn cũ</th>
                  <th>Biến động</th>
                  <th>Giá nhập</th>
                  <th>Tồn mới</th>
                  <th>Lý do</th>
                  <th>Người thao tác</th>
                </tr>
              </thead>
              <tbody>
                {inventoryTransactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td>{transaction.createdAt ? new Date(transaction.createdAt).toLocaleString("vi-VN") : "N/A"}</td>
                    <td className="product-name">{transaction.productName} (#{transaction.productId})</td>
                    <td>{Number(transaction.previousStock || 0)}</td>
                    <td>
                      <span className={Number(transaction.changeQuantity || 0) >= 0 ? "stock-badge ok" : "stock-badge low"}>
                        {Number(transaction.changeQuantity || 0) > 0 ? "+" : ""}
                        {Number(transaction.changeQuantity || 0)}
                      </span>
                    </td>
                    <td>{getImportCostFromReason(transaction.reason)}</td>
                    <td>{Number(transaction.newStock || 0)}</td>
                    <td>{transaction.reason || "N/A"}</td>
                    <td>{transaction.actorName || "Hệ thống"}</td>
                  </tr>
                ))}

                {!inventoryHistoryLoading && inventoryTransactions.length === 0 && (
                  <tr>
                    <td colSpan={8} className="empty-row">Chưa có lịch sử điều chỉnh kho</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      )}

      {isAdmin && adminTab === "products" && (
      <div className="admin-section">
        <div className="section-header">
          <h3>Danh sách sản phẩm</h3>
          <button className="btn-add" onClick={() => openProductModal()}>+ Thêm sản phẩm</button>
        </div>
        <div className="table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>SKU</th>
                <th>Ảnh</th>
                <th>Tên sản phẩm</th>
                <th>Giá nhập</th>
                <th>Giá xuất</th>
                <th>Tồn kho</th>
                <th>Chất liệu</th>
                <th>Kích thước</th>
                <th>Màu</th>
                <th>Nhà cung cấp</th>
                <th>Danh mục</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const category = categories.find(
                  (c) => c.id === product.categoryId
                );
                return (
                  <tr key={product.id}>
                    <td>{product.id}</td>
                    <td>{product.sku || "-"}</td>
                    <td>
                      {product.imageUrl ? (
                        <img className="admin-product-thumb" src={product.imageUrl} alt={product.name} />
                      ) : (
                        <div className="admin-product-thumb placeholder">📦</div>
                      )}
                    </td>
                    <td className="product-name">{product.name}</td>
                    <td className="price-cell">
                      {Number(product.costPrice || 0).toLocaleString("vi-VN")} ₫
                    </td>
                    <td className="price-cell">
                      {Number(product.price || 0).toLocaleString("vi-VN")} ₫
                    </td>
                    <td>
                      <span
                        className={
                          product.stock === 0
                            ? "stock-badge out"
                            : product.stock < 5
                            ? "stock-badge low"
                            : "stock-badge ok"
                        }
                      >
                        {product.stock}
                      </span>
                    </td>
                    <td>{product.material || "N/A"}</td>
                    <td>{product.size || "N/A"}</td>
                    <td>{product.color || "N/A"}</td>
                    <td>{product.supplierName || "N/A"}</td>
                    <td>{category?.name || "N/A"}</td>
                    <td>
                      <div className="action-buttons">
                        <button className="btn-edit" onClick={() => openProductModal(product)}>✏️</button>
                        <button className="btn-delete" onClick={() => handleDeleteProduct(product.id)}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {isAdmin && adminTab === "categories" && (
      <div className="admin-section">
        <div className="section-header">
          <h3>Danh mục sản phẩm</h3>
          <button className="btn-add" onClick={() => openCategoryModal()}>+ Thêm danh mục</button>
        </div>
        <div className="categories-grid">
          {categories.map((category) => {
            const productCount = products.filter(
              (p) => p.categoryId === category.id
            ).length;
            return (
              <div key={category.id} className="category-card">
                <h4>{category.name}</h4>
                <p>{category.description}</p>
                <div className="category-count">{productCount} sản phẩm</div>
                <div className="action-buttons">
                  <button className="btn-edit" onClick={() => openCategoryModal(category)}>✏️ Sửa</button>
                  <button className="btn-delete" onClick={() => handleDeleteCategory(category.id)}>🗑️ Xóa</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}

      {adminTab === "orders" && (
      <div className="admin-section">
        <div className="section-header">
          <h3>Quản lý đơn hàng</h3>
          <span className="order-count">{filteredOrders.length}/{orders.length} đơn</span>
        </div>

        <div className="order-toolbar">
          <select
            className="order-filter-select"
            value={orderStatusFilter}
            onChange={(e) => setOrderStatusFilter(e.target.value)}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="awaiting_payment">Chờ xác nhận CK</option>
            <option value="pending">Chờ xử lý</option>
            <option value="confirmed">Đã xác nhận</option>
            <option value="shipping">Đang giao</option>
            <option value="completed">Hoàn tất</option>
            <option value="cancelled">Đã hủy</option>
          </select>

          <input
            type="text"
            className="order-search-input"
            placeholder="Tìm theo mã đơn hoặc SĐT"
            value={orderSearchKeyword}
            onChange={(e) => setOrderSearchKeyword(e.target.value)}
          />
        </div>

        <div className="table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Tổng tiền</th>
                <th>SĐT</th>
                <th>Địa chỉ giao</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => {
                const normalizedStatus = String(order.status || "pending").toLowerCase();
                const paymentInfo = getPaymentInfo(order.paymentMethod);

                return (
                  <tr key={order.orderId}>
                    <td>
                      <div>#{order.orderId}</div>
                      {paymentInfo.reference && <div className="admin-order-ref">CK: {paymentInfo.reference}</div>}
                    </td>
                    <td className="price-cell">
                      {Number(order.totalPrice || 0).toLocaleString("vi-VN")} ₫
                    </td>
                    <td>{order.phone || "N/A"}</td>
                    <td>{order.shippingAddress || "N/A"}</td>
                    <td>
                      <div className="admin-order-status-stack">
                        <span className={`order-status status-${normalizedStatus}`}>
                          {getAdminOrderStatusLabel(order)}
                        </span>
                        <small>{paymentInfo.label}</small>
                      </div>
                    </td>
                    <td>
                      {order.createdAt
                        ? new Date(order.createdAt).toLocaleString("vi-VN")
                        : "N/A"}
                    </td>
                    <td>
                      <div className="action-buttons order-actions order-actions-wrap">
                        <button
                          className="btn-edit"
                          onClick={() => handleOpenOrderDetailModal(order.orderId)}
                        >
                          Chi tiết
                        </button>
                        {normalizedStatus === "awaiting_payment" && paymentInfo.label === "Chuyển khoản" && (
                          <button
                            className="btn-edit btn-confirm-payment"
                            onClick={() => handleUpdateOrderStatus(order.orderId, "confirmed")}
                          >
                            Xác nhận đã nhận tiền
                          </button>
                        )}
                        <select
                          className="status-select"
                          value={order.status || "pending"}
                          onChange={(e) => handleUpdateOrderStatus(order.orderId, e.target.value)}
                          disabled={["completed", "cancelled"].includes(normalizedStatus)}
                        >
                          <option value="awaiting_payment">Chờ xác nhận CK</option>
                          <option value="pending">Chờ xử lý</option>
                          <option value="confirmed">Đã xác nhận</option>
                          <option value="shipping">Đang giao</option>
                          <option value="completed">Hoàn tất</option>
                          <option value="cancelled">Đã hủy</option>
                        </select>
                        <button
                          className="btn-delete"
                          onClick={() => handleUpdateOrderStatus(order.orderId, "cancelled")}
                          disabled={normalizedStatus === "cancelled" || normalizedStatus === "completed"}
                        >
                          Hủy đơn
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredOrders.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty-row">Không có đơn phù hợp bộ lọc</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {adminTab === "users" && (
      <div className="admin-section">
        <div className="section-header">
          <h3>Quản lý tài khoản</h3>
          <span className="order-count">{users.length} tài khoản</span>
        </div>
        <div className="table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Họ tên</th>
                <th>Email</th>
                <th>SĐT</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td>{user.fullName}</td>
                  <td>{user.email}</td>
                  <td>{user.phone || "N/A"}</td>
                  <td>
                    <select
                      className="status-select"
                      value={(user.role || "user").toLowerCase()}
                      onChange={(e) => handleSetUserRole(user.id, e.target.value)}
                      disabled={user.id === currentUser?.id}
                    >
                      <option value="user">user</option>
                      <option value="staff">staff</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td>
                    <span className={`order-status ${user.isBlocked ? "status-cancelled" : "status-completed"}`}>
                      {user.isBlocked ? "Đã khóa" : "Hoạt động"}
                    </span>
                  </td>
                  <td>{new Date(user.createdAt).toLocaleString("vi-VN")}</td>
                  <td>
                    <button
                      className={user.isBlocked ? "btn-edit" : "btn-delete"}
                      onClick={() => handleToggleUserBlock(user.id, !user.isBlocked)}
                    >
                      {user.isBlocked ? "Mở khóa" : "Khóa tài khoản"}
                    </button>
                  </td>
                </tr>
              ))}

              {users.length === 0 && (
                <tr>
                  <td colSpan={8} className="empty-row">Chưa có người dùng đăng ký</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {adminTab === "reviews" && (
      <div className="admin-section">
        <div className="section-header">
          <h3>Quản lý đánh giá</h3>
          <span className="order-count">{reviews.length} đánh giá</span>
        </div>
        <div className="table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Người dùng</th>
                <th>Product ID</th>
                <th>Số sao</th>
                <th>Nội dung</th>
                <th>Trạng thái</th>
                <th>Ngày gửi</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((review) => (
                <tr key={review.id}>
                  <td>{review.userName}</td>
                  <td>{review.productName || `#${review.productId}`}</td>
                  <td>{review.rating}/5</td>
                  <td>{review.comment}</td>
                  <td>
                    <span className={`order-status ${review.status === "approved" ? "status-completed" : "status-pending"}`}>
                      {review.status === "approved" ? "Đã duyệt" : "Chờ duyệt"}
                    </span>
                  </td>
                  <td>{new Date(review.createdAt).toLocaleString("vi-VN")}</td>
                  <td>
                    <div className="action-buttons order-actions">
                      <button
                        className="btn-edit"
                        onClick={() => handleApproveReview(review.id)}
                        disabled={review.status === "approved"}
                      >
                        Duyệt
                      </button>
                      <button className="btn-delete" onClick={() => handleDeleteReview(review.id)}>
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {reviews.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty-row">Chưa có đánh giá nào</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {showOrderDetailModal && (
        <div className="modal-overlay" onClick={closeOrderDetailModal}>
          <div className="modal-content order-detail-modal" onClick={(e) => e.stopPropagation()}>
            {orderDetailLoading ? (
              <p>Đang tải chi tiết đơn...</p>
            ) : selectedOrderDetail ? (
              <>
                <section className="invoice-print-only">
                  <header className="invoice-print-header">
                    <div>
                      <div className="invoice-brand">MOCA</div>
                      <h2>Hóa đơn bán hàng</h2>
                      <p>Nội thất Store - 127 Bình Lợi, Bình Thạnh, TP.HCM</p>
                    </div>
                    <div className="invoice-code-box">
                      <span>Mã hóa đơn</span>
                      <strong>#{selectedOrderDetail.order?.orderId}</strong>
                      <small>{selectedOrderDetail.order?.createdAt ? new Date(selectedOrderDetail.order.createdAt).toLocaleString("vi-VN") : "Chưa cập nhật"}</small>
                    </div>
                  </header>

                  <div className="invoice-print-grid">
                    <article className="invoice-print-card">
                      <span className="invoice-card-label">Khách hàng</span>
                      <strong>{selectedOrderDetail.order?.phone || "N/A"}</strong>
                      <p>{selectedOrderDetail.order?.shippingAddress || "N/A"}</p>
                    </article>
                    <article className="invoice-print-card">
                      <span className="invoice-card-label">Thanh toán</span>
                      <strong>{getPaymentInfo(selectedOrderDetail.order?.paymentMethod || selectedOrderDetail.payments?.[0]?.method).label}</strong>
                      {getPaymentInfo(selectedOrderDetail.order?.paymentMethod || selectedOrderDetail.payments?.[0]?.method).reference && (
                        <p>Mã CK: {getPaymentInfo(selectedOrderDetail.order?.paymentMethod || selectedOrderDetail.payments?.[0]?.method).reference}</p>
                      )}
                    </article>
                    <article className="invoice-print-card">
                      <span className="invoice-card-label">Trạng thái</span>
                      <strong>{selectedOrderDetail.order?.status || "Chưa rõ"}</strong>
                    </article>
                    <article className="invoice-print-card">
                      <span className="invoice-card-label">Tổng tiền</span>
                      <strong>{Number(selectedOrderDetail.order?.totalPrice || 0).toLocaleString("vi-VN")} ₫</strong>
                    </article>
                  </div>
                </section>

                <h3>Chi tiết đơn #{selectedOrderDetail.order?.orderId}</h3>

                <div className="order-detail-summary">
                  <p><strong>SĐT:</strong> {selectedOrderDetail.order?.phone || "N/A"}</p>
                  <p><strong>Địa chỉ:</strong> {selectedOrderDetail.order?.shippingAddress || "N/A"}</p>
                  <p>
                    <strong>Thanh toán:</strong> {getPaymentInfo(selectedOrderDetail.order?.paymentMethod || selectedOrderDetail.payments?.[0]?.method).label}
                  </p>
                  {getPaymentInfo(selectedOrderDetail.order?.paymentMethod || selectedOrderDetail.payments?.[0]?.method).reference && (
                    <p>
                      <strong>Mã chuyển khoản:</strong> {getPaymentInfo(selectedOrderDetail.order?.paymentMethod || selectedOrderDetail.payments?.[0]?.method).reference}
                    </p>
                  )}
                  <p>
                    <strong>Tổng tiền:</strong>{" "}
                    {Number(selectedOrderDetail.order?.totalPrice || 0).toLocaleString("vi-VN")} ₫
                  </p>
                </div>

                <h4>Danh sách sản phẩm trong đơn</h4>
                <div className="table-container">
                  <table className="admin-table order-items-table">
                    <thead>
                      <tr>
                        <th>OrderItem ID</th>
                        <th>Sản phẩm</th>
                        <th>Product ID</th>
                        <th>Số lượng</th>
                        <th>Đơn giá</th>
                        <th>Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrderDetail.items?.map((item) => {
                        const quantity = Number(item.quantity || 0);
                        const price = Number(item.price || 0);
                        const product = products.find((p) => p.id === item.productId);
                        return (
                          <tr key={item.orderItemId}>
                            <td>{item.orderItemId}</td>
                            <td>{product?.name || "Sản phẩm không xác định"}</td>
                            <td>{item.productId || "N/A"}</td>
                            <td>{quantity}</td>
                            <td>{price.toLocaleString("vi-VN")} ₫</td>
                            <td>{(quantity * price).toLocaleString("vi-VN")} ₫</td>
                          </tr>
                        );
                      })}

                      {(!selectedOrderDetail.items || selectedOrderDetail.items.length === 0) && (
                        <tr>
                          <td colSpan={6} className="empty-row">Đơn này chưa có item</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="modal-actions">
                  <button type="button" className="btn-add" onClick={handlePrintOrderInvoice}>In hóa đơn</button>
                  <button type="button" className="btn-cancel" onClick={closeOrderDetailModal}>Đóng</button>
                </div>
              </>
            ) : (
              <p>Không tìm thấy chi tiết đơn.</p>
            )}
          </div>
        </div>
      )}

      {/* Product Modal */}
      {showProductModal && (
        <div className="modal-overlay" onClick={closeProductModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>{editingProduct ? "Sửa sản phẩm" : "Thêm sản phẩm mới"}</h3>
            <form onSubmit={handleProductSubmit}>
              <div className="form-group">
                <label>SKU *</label>
                <input
                  type="text"
                  required
                  value={productForm.sku}
                  onChange={(e) => setProductForm({...productForm, sku: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label>Tên sản phẩm *</label>
                <input 
                  type="text" 
                  required 
                  value={productForm.name} 
                  onChange={(e) => setProductForm({...productForm, name: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label>URL hình ảnh</label>
                <input
                  type="text"
                  placeholder="https://example.com/image.jpg"
                  value={productForm.imageUrl}
                  onChange={(e) => setProductForm({...productForm, imageUrl: e.target.value})}
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleProductImageFile}
                  className="file-input"
                  disabled={submittingImage}
                />
                {submittingImage && <p className="cart-stock-note">Đang tải ảnh lên máy chủ...</p>}
                {productForm.imageUrl && (
                  <img className="admin-image-preview" src={productForm.imageUrl} alt="Xem trước ảnh" />
                )}
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Giá nhập *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={productForm.costPrice}
                    onChange={(e) => setProductForm({...productForm, costPrice: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label>Giá xuất *</label>
                  <input 
                    type="number" 
                    required 
                    value={productForm.price} 
                    onChange={(e) => setProductForm({...productForm, price: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label>Tồn kho *</label>
                  <input 
                    type="number" 
                    required 
                    value={productForm.stock} 
                    onChange={(e) => setProductForm({...productForm, stock: e.target.value})}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Mô tả</label>
                <textarea 
                  value={productForm.description} 
                  onChange={(e) => setProductForm({...productForm, description: e.target.value})}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Chất liệu</label>
                  <input 
                    type="text" 
                    value={productForm.material} 
                    onChange={(e) => setProductForm({...productForm, material: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label>Kích thước</label>
                  <input
                    type="text"
                    value={productForm.size}
                    onChange={(e) => setProductForm({...productForm, size: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label>Màu sắc</label>
                  <input 
                    type="text" 
                    value={productForm.color} 
                    onChange={(e) => setProductForm({...productForm, color: e.target.value})}
                  />
                </div>
              </div>
                <div className="form-group">
                  <label>Nhà cung cấp</label>
                  <select
                    value={productForm.supplierId}
                    onChange={(e) => setProductForm({...productForm, supplierId: e.target.value})}
                  >
                    <option value="">Chưa gắn NCC</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="supplier-quick-box">
                  <div className="supplier-quick-title">Tạo nhanh nhà cung cấp cho sản phẩm</div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Tên NCC</label>
                      <input
                        type="text"
                        value={supplierQuickForm.name}
                        onChange={(e) => setSupplierQuickForm({...supplierQuickForm, name: e.target.value})}
                        placeholder="VD: Nội thất An Phát"
                      />
                    </div>
                    <div className="form-group">
                      <label>SĐT</label>
                      <input
                        type="text"
                        value={supplierQuickForm.phone}
                        onChange={(e) => setSupplierQuickForm({...supplierQuickForm, phone: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Email</label>
                      <input
                        type="email"
                        value={supplierQuickForm.email}
                        onChange={(e) => setSupplierQuickForm({...supplierQuickForm, email: e.target.value})}
                      />
                    </div>
                    <div className="form-group">
                      <label>Địa chỉ</label>
                      <input
                        type="text"
                        value={supplierQuickForm.address}
                        onChange={(e) => setSupplierQuickForm({...supplierQuickForm, address: e.target.value})}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-edit"
                    onClick={handleCreateSupplierQuick}
                    disabled={supplierCreating}
                  >
                    {supplierCreating ? "Đang tạo NCC..." : "Tạo nhanh NCC"}
                  </button>
                </div>
              <div className="form-group">
                <label>Danh mục *</label>
                <select 
                  required 
                  value={productForm.categoryId} 
                  onChange={(e) => setProductForm({...productForm, categoryId: e.target.value})}
                >
                  <option value="">Chọn danh mục</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-cancel" onClick={closeProductModal}>Hủy</button>
                <button type="submit" className="btn-save">
                  {editingProduct ? "Cập nhật" : "Thêm mới"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Modal */}
      {showCategoryModal && (
        <div className="modal-overlay" onClick={closeCategoryModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>{editingCategory ? "Sửa danh mục" : "Thêm danh mục mới"}</h3>
            <form onSubmit={handleCategorySubmit}>
              <div className="form-group">
                <label>Tên danh mục *</label>
                <input 
                  type="text" 
                  required 
                  value={categoryForm.name} 
                  onChange={(e) => setCategoryForm({...categoryForm, name: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label>Mô tả</label>
                <textarea 
                  value={categoryForm.description} 
                  onChange={(e) => setCategoryForm({...categoryForm, description: e.target.value})}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-cancel" onClick={closeCategoryModal}>Hủy</button>
                <button type="submit" className="btn-save">
                  {editingCategory ? "Cập nhật" : "Thêm mới"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
