namespace NoiThatStore.Api.Models;

public sealed class CartItemRequest
{
    public int ProductId { get; set; }
    public int Quantity { get; set; }
}
