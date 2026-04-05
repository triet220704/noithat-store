namespace NoiThatStore.Api.Models;

public sealed class AdjustInventoryRequest
{
    public int ProductId { get; set; }
    public int Delta { get; set; }
    public string Reason { get; set; } = string.Empty;
}
