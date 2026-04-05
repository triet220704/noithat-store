namespace NoiThatStore.Api.Models;

public sealed class InventoryOverviewResponse
{
    public int TotalProducts { get; set; }
    public int TotalStockUnits { get; set; }
    public decimal TotalStockValue { get; set; }
    public int OutOfStockCount { get; set; }
    public int LowStockCount { get; set; }
    public int SoldUnits { get; set; }
    public int PendingImportUnits { get; set; }
}

public sealed class InventoryProductStatus
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string CategoryName { get; set; } = string.Empty;
    public int CurrentStock { get; set; }
    public int SoldUnits { get; set; }
    public int PendingImportUnits { get; set; }
    public decimal SalePrice { get; set; }
    public decimal CostPrice { get; set; }
}

public sealed class InventoryAlert
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public int CurrentStock { get; set; }
    public int Threshold { get; set; }
    public string Severity { get; set; } = string.Empty;
    public string Recommendation { get; set; } = string.Empty;
}
