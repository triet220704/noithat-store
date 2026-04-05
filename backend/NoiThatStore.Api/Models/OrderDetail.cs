namespace NoiThatStore.Api.Models;

public sealed class OrderDetail
{
    public Order Order { get; set; } = new();
    public IReadOnlyList<OrderItem> Items { get; set; } = [];
    public IReadOnlyList<Payment> Payments { get; set; } = [];
}
