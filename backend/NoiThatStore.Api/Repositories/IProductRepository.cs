using NoiThatStore.Api.Models;

namespace NoiThatStore.Api.Repositories;

public interface IProductRepository
{
    Task<IReadOnlyList<Product>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<Product?> GetByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<int> CreateAsync(Product product, CancellationToken cancellationToken = default);
    Task<bool> UpdateAsync(Product product, CancellationToken cancellationToken = default);
    Task<bool> DeleteAsync(int id, CancellationToken cancellationToken = default);
    Task<bool> AdjustStockAsync(int productId, int? delta, int? targetStock, string reason, int? actorUserId, string actorName, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<InventoryTransaction>> GetInventoryTransactionsAsync(int? productId, int limit, CancellationToken cancellationToken = default);
}
