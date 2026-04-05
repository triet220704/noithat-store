using NoiThatStore.Api.Models;

namespace NoiThatStore.Api.Repositories;

public interface IOrderRepository
{
    Task<IReadOnlyList<Order>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Order>> GetByUserIdAsync(int userId, CancellationToken cancellationToken = default);
    Task<Order?> GetByIdAsync(int orderId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<OrderItem>> GetItemsByOrderIdAsync(int orderId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Payment>> GetPaymentsByOrderIdAsync(int orderId, CancellationToken cancellationToken = default);
    Task<int> CreateOrderAsync(
        Order order,
        IReadOnlyList<OrderItem> items,
        string? paymentMethod,
        CancellationToken cancellationToken = default);
    Task<bool> UpdateStatusAsync(int orderId, string status, CancellationToken cancellationToken = default);
    Task<bool> CancelOrderAsync(int orderId, CancellationToken cancellationToken = default);
}
