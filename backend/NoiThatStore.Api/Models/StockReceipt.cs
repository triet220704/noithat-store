namespace NoiThatStore.Api.Models;

public sealed class StockReceipt
{
    public int Id { get; set; }
    public int SupplierId { get; set; }
    public string SupplierName { get; set; } = string.Empty;
    public string Status { get; set; } = "pending";
    public string? Note { get; set; }
    public int? CreatedByUserId { get; set; }
    public string CreatedByName { get; set; } = string.Empty;
    public DateTime? CreatedAt { get; set; }
    public int TotalItems { get; set; }
    public decimal TotalCost { get; set; }
}
