using NoiThatStore.Api.Models;
using NoiThatStore.Api.Repositories;

namespace NoiThatStore.Api.Services;

public sealed class ProductService(IProductRepository productRepository) : IProductService
{
    public Task<IReadOnlyList<Product>> GetProductsAsync(CancellationToken cancellationToken = default)
        => productRepository.GetAllAsync(cancellationToken);

    public Task<Product?> GetProductByIdAsync(int id, CancellationToken cancellationToken = default)
        => productRepository.GetByIdAsync(id, cancellationToken);

    public Task<int> CreateProductAsync(Product product, CancellationToken cancellationToken = default)
        => productRepository.CreateAsync(product, cancellationToken);

    public Task<bool> UpdateProductAsync(Product product, CancellationToken cancellationToken = default)
        => productRepository.UpdateAsync(product, cancellationToken);

    public Task<bool> DeleteProductAsync(int id, CancellationToken cancellationToken = default)
        => productRepository.DeleteAsync(id, cancellationToken);

    public Task<bool> AdjustProductStockAsync(
        int productId,
        int? delta,
        int? targetStock,
        string reason,
        int? actorUserId,
        string actorName,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(reason))
        {
            throw new InvalidOperationException("Vui lòng nhập lý do điều chỉnh kho.");
        }

        if (!delta.HasValue && !targetStock.HasValue)
        {
            throw new InvalidOperationException("Cần truyền số lượng thay đổi hoặc tồn kho mục tiêu.");
        }

        if (targetStock.HasValue && targetStock.Value < 0)
        {
            throw new InvalidOperationException("Tồn kho không được nhỏ hơn 0.");
        }

        return productRepository.AdjustStockAsync(productId, delta, targetStock, reason.Trim(), actorUserId, actorName, cancellationToken);
    }

    public Task<IReadOnlyList<InventoryTransaction>> GetInventoryTransactionsAsync(int? productId, int limit, CancellationToken cancellationToken = default)
    {
        var normalizedLimit = Math.Clamp(limit, 1, 200);
        return productRepository.GetInventoryTransactionsAsync(productId, normalizedLimit, cancellationToken);
    }
}
