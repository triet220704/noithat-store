using NoiThatStore.Api.Models;

namespace NoiThatStore.Api.Services;

public interface IOrderService
{
    Task<IReadOnlyList<Order>> GetOrdersAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Order>> GetOrdersByUserAsync(int userId, CancellationToken cancellationToken = default);
    Task<OrderDetail?> GetOrderDetailAsync(
        int orderId,
        int? requesterUserId,
        bool isAdmin,
        string? phone,
        CancellationToken cancellationToken = default);
    Task<OrderTrackingResponse?> GetOrderTrackingAsync(
        int orderId,
        string? phone,
        int? requesterUserId,
        bool isAdmin,
        CancellationToken cancellationToken = default);
    Task<CartSummaryResponse> PreviewCartAsync(IReadOnlyList<CartItemRequest> items, CancellationToken cancellationToken = default);
    Task<CheckoutResponse> CheckoutAsync(CheckoutRequest request, CancellationToken cancellationToken = default);
    Task<bool> UpdateOrderStatusAsync(int orderId, string status, CancellationToken cancellationToken = default);
    Task<bool> CancelOrderAsync(int orderId, CancellationToken cancellationToken = default);
}
