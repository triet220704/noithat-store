namespace NoiThatStore.Api.Models;

public sealed class CartSummaryResponse
{
    public IReadOnlyList<CartSummaryItem> Items { get; set; } = [];
    public decimal TotalPrice { get; set; }
}

public sealed class CartSummaryItem
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public decimal UnitPrice { get; set; }
    public int Quantity { get; set; }
    public decimal LineTotal { get; set; }
}
