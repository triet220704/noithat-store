using NoiThatStore.Api.Models;

namespace NoiThatStore.Api.Repositories;

public interface IReviewRepository
{
    Task<IReadOnlyList<ProductReview>> GetApprovedByProductIdAsync(int productId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ProductReview>> GetByUserIdAsync(int userId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ProductReview>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<int> CreateAsync(ProductReview review, CancellationToken cancellationToken = default);
    Task<bool> UpdateStatusAsync(int reviewId, string status, CancellationToken cancellationToken = default);
    Task<bool> DeleteAsync(int reviewId, CancellationToken cancellationToken = default);
}
