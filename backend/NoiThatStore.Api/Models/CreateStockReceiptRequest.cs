namespace NoiThatStore.Api.Models;

public sealed class CreateStockReceiptRequest
{
    public int SupplierId { get; set; }
    public string? Note { get; set; }
    public List<CreateStockReceiptItemRequest> Items { get; set; } = [];
}

public sealed class CreateStockReceiptItemRequest
{
    public int ProductId { get; set; }
    public int Quantity { get; set; }
    public decimal UnitCost { get; set; }
}
