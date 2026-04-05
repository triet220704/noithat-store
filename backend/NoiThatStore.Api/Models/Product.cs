namespace NoiThatStore.Api.Models;

public sealed class Product
{
    public int Id { get; set; }
    public string Sku { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? ImageUrl { get; set; }
    public int? SupplierId { get; set; }
    public string? SupplierName { get; set; }
    public decimal CostPrice { get; set; }
    public decimal Price { get; set; }
    public string? Description { get; set; }
    public string? Material { get; set; }
    public string? Size { get; set; }
    public string? Color { get; set; }
    public int Stock { get; set; }
    public int CategoryId { get; set; }
    public decimal AverageRating { get; set; }
    public int ReviewCount { get; set; }
    public DateTime? CreatedAt { get; set; }
}
