namespace NoiThatStore.Api.Models;

public sealed class Order
{
    public int OrderId { get; set; }
    public int? UserId { get; set; }
    public decimal? TotalPrice { get; set; }
    public string? Status { get; set; }
    public string? PaymentMethod { get; set; }
    public string? ShippingAddress { get; set; }
    public string? Phone { get; set; }
    public DateTime? CreatedAt { get; set; }
}
