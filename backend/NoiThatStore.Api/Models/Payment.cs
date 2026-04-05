namespace NoiThatStore.Api.Models;

public sealed class Payment
{
    public int PaymentId { get; set; }
    public int? OrderId { get; set; }
    public string? Method { get; set; }
}
