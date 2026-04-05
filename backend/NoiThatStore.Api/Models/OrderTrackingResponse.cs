namespace NoiThatStore.Api.Models;

public sealed class OrderTrackingResponse
{
    public int OrderId { get; set; }
    public string Status { get; set; } = "pending";
    public string StatusLabel { get; set; } = "Chờ xử lý";
    public string StatusNote { get; set; } = "Đơn hàng đang được xử lý.";
    public bool PaymentConfirmed { get; set; }
    public string PaymentMethod { get; set; } = "COD";
    public string? TransferReference { get; set; }
    public decimal TotalPrice { get; set; }
    public DateTime? CreatedAt { get; set; }
}