namespace NoiThatStore.Api.Models;

public sealed class CheckoutResponse
{
    public int OrderId { get; set; }
    public decimal TotalPrice { get; set; }
    public string Status { get; set; } = "pending";
    public string? PaymentMethod { get; set; }
    public string? TransferReference { get; set; }
}
