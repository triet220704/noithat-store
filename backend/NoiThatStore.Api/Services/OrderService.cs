using NoiThatStore.Api.Models;
using NoiThatStore.Api.Repositories;

namespace NoiThatStore.Api.Services;

public sealed class OrderService(IOrderRepository orderRepository, IProductRepository productRepository) : IOrderService
{
    private static readonly HashSet<string> AllowedStatuses = new(StringComparer.OrdinalIgnoreCase)
    {
        "awaiting_payment",
        "pending",
        "confirmed",
        "shipping",
        "completed",
        "cancelled"
    };

    public Task<IReadOnlyList<Order>> GetOrdersAsync(CancellationToken cancellationToken = default)
        => orderRepository.GetAllAsync(cancellationToken);

    public Task<IReadOnlyList<Order>> GetOrdersByUserAsync(int userId, CancellationToken cancellationToken = default)
        => orderRepository.GetByUserIdAsync(userId, cancellationToken);

    public async Task<OrderDetail?> GetOrderDetailAsync(
        int orderId,
        int? requesterUserId,
        bool isAdmin,
        string? phone,
        CancellationToken cancellationToken = default)
    {
        var order = await orderRepository.GetByIdAsync(orderId, cancellationToken);
        if (order is null)
        {
            return null;
        }

        var isOwner = requesterUserId.HasValue && order.UserId == requesterUserId.Value;
        var phoneMatches = !string.IsNullOrWhiteSpace(phone)
            && NormalizePhone(phone) == NormalizePhone(order.Phone);

        if (!isAdmin && !isOwner && !phoneMatches)
        {
            return null;
        }

        var itemsTask = orderRepository.GetItemsByOrderIdAsync(orderId, cancellationToken);
        var paymentsTask = orderRepository.GetPaymentsByOrderIdAsync(orderId, cancellationToken);
        await Task.WhenAll(itemsTask, paymentsTask);

        return new OrderDetail
        {
            Order = order,
            Items = itemsTask.Result,
            Payments = paymentsTask.Result
        };
    }

    public async Task<OrderTrackingResponse?> GetOrderTrackingAsync(
        int orderId,
        string? phone,
        int? requesterUserId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        var order = await orderRepository.GetByIdAsync(orderId, cancellationToken);
        if (order is null)
        {
            return null;
        }

        var isOwner = requesterUserId.HasValue && order.UserId == requesterUserId.Value;
        var phoneMatches = !string.IsNullOrWhiteSpace(phone)
            && NormalizePhone(phone) == NormalizePhone(order.Phone);

        if (!isAdmin && !isOwner && !phoneMatches)
        {
            return null;
        }

        var normalizedStatus = (order.Status ?? "pending").Trim().ToLowerInvariant();
        var paymentInfo = ParsePaymentMethod(order.PaymentMethod);
        var (statusLabel, statusNote) = BuildTrackingMeta(normalizedStatus, paymentInfo.IsBankTransfer);

        return new OrderTrackingResponse
        {
            OrderId = order.OrderId,
            Status = normalizedStatus,
            StatusLabel = statusLabel,
            StatusNote = statusNote,
            PaymentConfirmed = paymentInfo.IsBankTransfer && normalizedStatus is "confirmed" or "shipping" or "completed",
            PaymentMethod = paymentInfo.Label,
            TransferReference = paymentInfo.Reference,
            TotalPrice = order.TotalPrice ?? 0,
            CreatedAt = order.CreatedAt
        };
    }

    public async Task<CartSummaryResponse> PreviewCartAsync(IReadOnlyList<CartItemRequest> items, CancellationToken cancellationToken = default)
    {
        if (items.Count == 0)
        {
            throw new InvalidOperationException("Giỏ hàng đang trống.");
        }

        var summaryItems = new List<CartSummaryItem>();
        decimal totalPrice = 0;

        foreach (var item in items)
        {
            if (item.Quantity <= 0)
            {
                throw new InvalidOperationException("Số lượng sản phẩm phải lớn hơn 0.");
            }

            var product = await productRepository.GetByIdAsync(item.ProductId, cancellationToken);
            if (product is null)
            {
                throw new InvalidOperationException($"Không tìm thấy sản phẩm mã {item.ProductId}.");
            }

            if (product.Stock < item.Quantity)
            {
                throw new InvalidOperationException($"Sản phẩm '{product.Name}' chỉ còn {product.Stock} trong kho.");
            }

            var lineTotal = product.Price * item.Quantity;
            totalPrice += lineTotal;

            summaryItems.Add(new CartSummaryItem
            {
                ProductId = product.Id,
                ProductName = product.Name,
                UnitPrice = product.Price,
                Quantity = item.Quantity,
                LineTotal = lineTotal
            });
        }

        return new CartSummaryResponse
        {
            Items = summaryItems,
            TotalPrice = totalPrice
        };
    }

    public async Task<CheckoutResponse> CheckoutAsync(CheckoutRequest request, CancellationToken cancellationToken = default)
    {
        if (request.Items.Count == 0)
        {
            throw new InvalidOperationException("Giỏ hàng đang trống.");
        }

        if (string.IsNullOrWhiteSpace(request.ShippingAddress) || string.IsNullOrWhiteSpace(request.Phone))
        {
            throw new InvalidOperationException("Vui lòng nhập địa chỉ giao hàng và số điện thoại.");
        }

        var paymentMethod = (request.PaymentMethod ?? "COD").Trim();
        var isBankTransfer = paymentMethod.Equals("BankTransfer", StringComparison.OrdinalIgnoreCase);
        if (isBankTransfer && !request.TransferConfirmed)
        {
            throw new InvalidOperationException("Cần xác nhận đã chuyển khoản khi thanh toán bằng chuyển khoản ngân hàng.");
        }

        var transferReference = request.TransferReference?.Trim();
        if (isBankTransfer && string.IsNullOrWhiteSpace(transferReference))
        {
            throw new InvalidOperationException("Vui lòng nhập mã giao dịch chuyển khoản.");
        }

        var paymentRecordMethod = isBankTransfer
            ? $"BankTransfer|ref:{transferReference}"
            : paymentMethod;
        var orderStatus = isBankTransfer ? "awaiting_payment" : "pending";

        var cart = await PreviewCartAsync(request.Items, cancellationToken);
        var orderItems = cart.Items
            .Select(item => new OrderItem
            {
                ProductId = item.ProductId,
                Quantity = item.Quantity,
                Price = item.UnitPrice
            })
            .ToList();

        var newOrderId = await orderRepository.CreateOrderAsync(
            new Order
            {
                UserId = request.UserId,
                TotalPrice = cart.TotalPrice,
                Status = orderStatus,
                ShippingAddress = request.ShippingAddress,
                Phone = request.Phone
            },
            orderItems,
            paymentRecordMethod,
            cancellationToken);

        return new CheckoutResponse
        {
            OrderId = newOrderId,
            TotalPrice = cart.TotalPrice,
            Status = orderStatus,
            PaymentMethod = paymentMethod,
            TransferReference = isBankTransfer ? transferReference : null
        };
    }

    public async Task<bool> UpdateOrderStatusAsync(int orderId, string status, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(status))
        {
            throw new InvalidOperationException("Vui lòng cung cấp trạng thái đơn hàng.");
        }

        var normalized = status.Trim().ToLowerInvariant();
        if (!AllowedStatuses.Contains(normalized))
        {
            throw new InvalidOperationException("Giá trị trạng thái không hợp lệ.");
        }

        if (normalized == "cancelled")
        {
            return await CancelOrderAsync(orderId, cancellationToken);
        }

        var existingOrder = await orderRepository.GetByIdAsync(orderId, cancellationToken);
        if (existingOrder is null)
        {
            return false;
        }

        var currentStatus = existingOrder.Status?.Trim().ToLowerInvariant() ?? string.Empty;
        if (currentStatus is "cancelled" or "completed")
        {
            throw new InvalidOperationException("Không thể cập nhật đơn hàng đã hoàn tất hoặc đã hủy.");
        }

        return await orderRepository.UpdateStatusAsync(orderId, normalized, cancellationToken);
    }

    public async Task<bool> CancelOrderAsync(int orderId, CancellationToken cancellationToken = default)
    {
        return await orderRepository.CancelOrderAsync(orderId, cancellationToken);
    }

    private static (string Label, string? Reference, bool IsBankTransfer) ParsePaymentMethod(string? paymentMethod)
    {
        var value = (paymentMethod ?? "COD").Trim();
        if (value.StartsWith("BankTransfer", StringComparison.OrdinalIgnoreCase))
        {
            var parts = value.Split("|ref:", StringSplitOptions.None);
            return ("Chuyển khoản ngân hàng", parts.Length > 1 ? parts[1] : null, true);
        }

        if (value.Equals("COD", StringComparison.OrdinalIgnoreCase))
        {
            return ("Thanh toán khi nhận hàng", null, false);
        }

        return (value, null, false);
    }

    private static (string Label, string Note) BuildTrackingMeta(string status, bool isBankTransfer)
    {
        return (status, isBankTransfer) switch
        {
            ("awaiting_payment", true) => (
                "Chờ xác nhận chuyển khoản",
                "Shop đã nhận đơn và đang đối chiếu giao dịch của bạn. Khi xác nhận xong, trạng thái sẽ tự đổi tại đây."
            ),
            ("confirmed", true) => (
                "Đã xác nhận chuyển khoản",
                "Shop đã kiểm tra thành công giao dịch chuyển khoản của bạn."
            ),
            ("shipping", true) => (
                "Đã xác nhận thanh toán",
                "Giao dịch chuyển khoản đã được xác nhận và đơn hàng đang được giao."
            ),
            ("completed", true) => (
                "Thanh toán thành công",
                "Chuyển khoản đã được xác nhận và đơn hàng đã hoàn tất."
            ),
            ("cancelled", _) => (
                "Đã hủy",
                "Đơn hàng này đã bị hủy."
            ),
            ("pending", _) => (
                "Chờ xử lý",
                "Đơn hàng đã được ghi nhận và đang chờ xử lý."
            ),
            ("confirmed", _) => (
                "Đã xác nhận",
                "Cửa hàng đã xác nhận đơn hàng của bạn."
            ),
            ("shipping", _) => (
                "Đang giao hàng",
                "Đơn hàng đang được vận chuyển đến bạn."
            ),
            ("completed", _) => (
                "Hoàn tất",
                "Đơn hàng đã được giao thành công."
            ),
            _ => (
                status,
                "Trạng thái đơn hàng sẽ được cập nhật sớm."
            )
        };
    }

    private static string NormalizePhone(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return string.Empty;
        }

        return new string(value.Where(char.IsDigit).ToArray());
    }
}
