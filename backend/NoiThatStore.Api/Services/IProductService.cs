using NoiThatStore.Api.Models;

namespace NoiThatStore.Api.Services;

public interface IProductService
{
    Task<IReadOnlyList<Product>> GetProductsAsync(CancellationToken cancellationToken = default);
    Task<Product?> GetProductByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<int> CreateProductAsync(Product product, CancellationToken cancellationToken = default);
    Task<bool> UpdateProductAsync(Product product, CancellationToken cancellationToken = default);
    Task<bool> DeleteProductAsync(int id, CancellationToken cancellationToken = default);
    Task<bool> AdjustProductStockAsync(int productId, int? delta, int? targetStock, string reason, int? actorUserId, string actorName, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<InventoryTransaction>> GetInventoryTransactionsAsync(int? productId, int limit, CancellationToken cancellationToken = default);
}
