using NoiThatStore.Api.Models;
using NoiThatStore.Api.Repositories;

namespace NoiThatStore.Api.Services;

public sealed class ReviewService(IReviewRepository reviewRepository, IProductRepository productRepository) : IReviewService
{
    private static readonly HashSet<string> AllowedStatuses = new(StringComparer.OrdinalIgnoreCase)
    {
        "pending",
        "approved",
        "rejected"
    };

    public Task<IReadOnlyList<ProductReview>> GetApprovedByProductIdAsync(int productId, CancellationToken cancellationToken = default)
        => reviewRepository.GetApprovedByProductIdAsync(productId, cancellationToken);

    public Task<IReadOnlyList<ProductReview>> GetByUserIdAsync(int userId, CancellationToken cancellationToken = default)
        => reviewRepository.GetByUserIdAsync(userId, cancellationToken);

    public Task<IReadOnlyList<ProductReview>> GetAllAsync(CancellationToken cancellationToken = default)
        => reviewRepository.GetAllAsync(cancellationToken);

    public async Task<ProductReview> CreateAsync(int userId, string userName, CreateReviewRequest request, CancellationToken cancellationToken = default)
    {
        if (request.ProductId <= 0)
        {
            throw new InvalidOperationException("Vui lòng chọn sản phẩm.");
        }

        if (request.Rating is < 1 or > 5)
        {
            throw new InvalidOperationException("Số sao đánh giá phải nằm trong khoảng từ 1 đến 5.");
        }

        var product = await productRepository.GetByIdAsync(request.ProductId, cancellationToken);
        if (product is null)
        {
            throw new InvalidOperationException("Không tìm thấy sản phẩm.");
        }

        var review = new ProductReview
        {
            ProductId = request.ProductId,
            ProductName = product.Name,
            UserId = userId,
            UserName = userName,
            Rating = request.Rating,
            Comment = request.Comment.Trim(),
            Status = "pending",
            CreatedAt = DateTime.UtcNow
        };

        review.Id = await reviewRepository.CreateAsync(review, cancellationToken);
        return review;
    }

    public async Task<bool> UpdateStatusAsync(int reviewId, string status, CancellationToken cancellationToken = default)
    {
        var normalizedStatus = status.Trim().ToLowerInvariant();
        if (!AllowedStatuses.Contains(normalizedStatus))
        {
            throw new InvalidOperationException("Trạng thái đánh giá không hợp lệ.");
        }

        return await reviewRepository.UpdateStatusAsync(reviewId, normalizedStatus, cancellationToken);
    }

    public Task<bool> DeleteAsync(int reviewId, CancellationToken cancellationToken = default)
        => reviewRepository.DeleteAsync(reviewId, cancellationToken);
}
