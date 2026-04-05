using NoiThatStore.Api.Models;

namespace NoiThatStore.Api.Services;

public interface IReviewService
{
    Task<IReadOnlyList<ProductReview>> GetApprovedByProductIdAsync(int productId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ProductReview>> GetByUserIdAsync(int userId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ProductReview>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<ProductReview> CreateAsync(int userId, string userName, CreateReviewRequest request, CancellationToken cancellationToken = default);
    Task<bool> UpdateStatusAsync(int reviewId, string status, CancellationToken cancellationToken = default);
    Task<bool> DeleteAsync(int reviewId, CancellationToken cancellationToken = default);
}
