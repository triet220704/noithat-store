namespace NoiThatStore.Api.Models;

public sealed class CheckoutRequest
{
    public int? UserId { get; set; }
    public string ShippingAddress { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? PaymentMethod { get; set; }
    public bool TransferConfirmed { get; set; }
    public string? TransferReference { get; set; }
    public List<CartItemRequest> Items { get; set; } = [];
}
