using Dapper;
using NoiThatStore.Api.Data;
using NoiThatStore.Api.Models;

namespace NoiThatStore.Api.Repositories;

public sealed class ReviewRepository(IDbConnectionFactory dbConnectionFactory) : IReviewRepository
{
    private const string BaseSelect = @"
        SELECT
            r.review_id AS Id,
            r.product_id AS ProductId,
            p.product_name AS ProductName,
            r.user_id AS UserId,
            u.full_name AS UserName,
            r.rating AS Rating,
            r.comment AS Comment,
            r.status AS Status,
            r.created_at AS CreatedAt
        FROM product_reviews r
        INNER JOIN users u ON u.user_id = r.user_id
        INNER JOIN products p ON p.product_id = r.product_id";

    public async Task<IReadOnlyList<ProductReview>> GetApprovedByProductIdAsync(int productId, CancellationToken cancellationToken = default)
    {
        var sql = $@"{BaseSelect}
            WHERE r.product_id = @ProductId AND r.status = 'approved'
            ORDER BY r.review_id DESC;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { ProductId = productId }, cancellationToken: cancellationToken);
        var rows = await connection.QueryAsync<ProductReview>(command);
        return rows.ToList();
    }

    public async Task<IReadOnlyList<ProductReview>> GetByUserIdAsync(int userId, CancellationToken cancellationToken = default)
    {
        var sql = $@"{BaseSelect}
            WHERE r.user_id = @UserId
            ORDER BY r.review_id DESC;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { UserId = userId }, cancellationToken: cancellationToken);
        var rows = await connection.QueryAsync<ProductReview>(command);
        return rows.ToList();
    }

    public async Task<IReadOnlyList<ProductReview>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        var sql = $@"{BaseSelect}
            ORDER BY r.review_id DESC;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, cancellationToken: cancellationToken);
        var rows = await connection.QueryAsync<ProductReview>(command);
        return rows.ToList();
    }

    public async Task<int> CreateAsync(ProductReview review, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            INSERT INTO product_reviews (product_id, user_id, rating, comment, status, created_at)
            VALUES (@ProductId, @UserId, @Rating, @Comment, @Status, @CreatedAt);
            SELECT LAST_INSERT_ID();";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new
        {
            review.ProductId,
            review.UserId,
            review.Rating,
            review.Comment,
            review.Status,
            CreatedAt = review.CreatedAt == default ? DateTime.UtcNow : review.CreatedAt
        }, cancellationToken: cancellationToken);

        return await connection.ExecuteScalarAsync<int>(command);
    }

    public async Task<bool> UpdateStatusAsync(int reviewId, string status, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            UPDATE product_reviews
            SET status = @Status
            WHERE review_id = @ReviewId;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { ReviewId = reviewId, Status = status }, cancellationToken: cancellationToken);
        var rows = await connection.ExecuteAsync(command);
        return rows > 0;
    }

    public async Task<bool> DeleteAsync(int reviewId, CancellationToken cancellationToken = default)
    {
        const string sql = "DELETE FROM product_reviews WHERE review_id = @ReviewId;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { ReviewId = reviewId }, cancellationToken: cancellationToken);
        var rows = await connection.ExecuteAsync(command);
        return rows > 0;
    }
}
