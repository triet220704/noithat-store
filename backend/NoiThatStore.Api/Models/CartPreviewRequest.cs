namespace NoiThatStore.Api.Models;

public sealed class CartPreviewRequest
{
    public List<CartItemRequest> Items { get; set; } = [];
}
