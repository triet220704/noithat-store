namespace NoiThatStore.Api.Models;

public sealed class AdjustProductStockRequest
{
    public int? Delta { get; set; }
    public int? TargetStock { get; set; }
    public string? Reason { get; set; }
}
