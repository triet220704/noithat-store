namespace NoiThatStore.Api.Models;

public sealed class OrderItem
{
    public int OrderItemId { get; set; }
    public int? OrderId { get; set; }
    public int? ProductId { get; set; }
    public string? ProductName { get; set; }
    public int? Quantity { get; set; }
    public decimal? Price { get; set; }
}
