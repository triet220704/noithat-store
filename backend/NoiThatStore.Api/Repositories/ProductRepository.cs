using Dapper;
using NoiThatStore.Api.Data;
using NoiThatStore.Api.Models;
using System.Data.Common;

namespace NoiThatStore.Api.Repositories;

public sealed class ProductRepository(IDbConnectionFactory dbConnectionFactory) : IProductRepository
{
    public async Task<IReadOnlyList<Product>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                p.product_id AS Id,
                p.sku AS Sku,
                p.product_name AS Name,
                p.image_url AS ImageUrl,
                p.supplier_id AS SupplierId,
                sp.supplier_name AS SupplierName,
                p.cost_price AS CostPrice,
                p.price AS Price,
                p.description AS Description,
                p.material AS Material,
                p.size AS Size,
                p.color AS Color,
                p.stock AS Stock,
                p.category_id AS CategoryId,
                COALESCE(rs.average_rating, 0) AS AverageRating,
                COALESCE(rs.review_count, 0) AS ReviewCount,
                p.created_at AS CreatedAt
            FROM products p
            LEFT JOIN suppliers sp ON sp.supplier_id = p.supplier_id
            LEFT JOIN (
                SELECT
                    product_id,
                    ROUND(AVG(rating), 1) AS average_rating,
                    COUNT(*) AS review_count
                FROM product_reviews
                WHERE status = 'approved'
                GROUP BY product_id
            ) rs ON rs.product_id = p.product_id
            ORDER BY p.product_id DESC;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, cancellationToken: cancellationToken);
        var rows = await connection.QueryAsync<Product>(command);
        return rows.ToList();
    }

    public async Task<Product?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                p.product_id AS Id,
                p.sku AS Sku,
                p.product_name AS Name,
                p.image_url AS ImageUrl,
                p.supplier_id AS SupplierId,
                sp.supplier_name AS SupplierName,
                p.cost_price AS CostPrice,
                p.price AS Price,
                p.description AS Description,
                p.material AS Material,
                p.size AS Size,
                p.color AS Color,
                p.stock AS Stock,
                p.category_id AS CategoryId,
                COALESCE(rs.average_rating, 0) AS AverageRating,
                COALESCE(rs.review_count, 0) AS ReviewCount,
                p.created_at AS CreatedAt
            FROM products p
            LEFT JOIN suppliers sp ON sp.supplier_id = p.supplier_id
            LEFT JOIN (
                SELECT
                    product_id,
                    ROUND(AVG(rating), 1) AS average_rating,
                    COUNT(*) AS review_count
                FROM product_reviews
                WHERE status = 'approved'
                GROUP BY product_id
            ) rs ON rs.product_id = p.product_id
            WHERE p.product_id = @Id
            LIMIT 1;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { Id = id }, cancellationToken: cancellationToken);
        return await connection.QueryFirstOrDefaultAsync<Product>(command);
    }

    public async Task<int> CreateAsync(Product product, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            INSERT INTO products (sku, product_name, image_url, supplier_id, cost_price, price, description, material, size, color, stock, category_id, created_at)
            VALUES (@Sku, @Name, @ImageUrl, @SupplierId, @CostPrice, @Price, @Description, @Material, @Size, @Color, @Stock, @CategoryId, @CreatedAt);
            SELECT LAST_INSERT_ID();";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new
        {
            product.Sku,
            product.Name,
            product.ImageUrl,
            product.SupplierId,
            product.CostPrice,
            product.Price,
            product.Description,
            product.Material,
            product.Size,
            product.Color,
            product.Stock,
            product.CategoryId,
            CreatedAt = DateTime.Now
        }, cancellationToken: cancellationToken);

        return await connection.ExecuteScalarAsync<int>(command);
    }

    public async Task<bool> UpdateAsync(Product product, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            UPDATE products
            SET sku = @Sku,
                product_name = @Name,
                image_url = @ImageUrl,
                supplier_id = @SupplierId,
                cost_price = @CostPrice,
                price = @Price,
                description = @Description,
                material = @Material,
                size = @Size,
                color = @Color,
                stock = @Stock,
                category_id = @CategoryId
            WHERE product_id = @Id;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new
        {
            product.Id,
            product.Sku,
            product.Name,
            product.ImageUrl,
            product.SupplierId,
            product.CostPrice,
            product.Price,
            product.Description,
            product.Material,
            product.Size,
            product.Color,
            product.Stock,
            product.CategoryId
        }, cancellationToken: cancellationToken);

        var rowsAffected = await connection.ExecuteAsync(command);
        return rowsAffected > 0;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        const string sql = "DELETE FROM products WHERE product_id = @Id;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { Id = id }, cancellationToken: cancellationToken);

        var rowsAffected = await connection.ExecuteAsync(command);
        return rowsAffected > 0;
    }

    public async Task<bool> AdjustStockAsync(
        int productId,
        int? delta,
        int? targetStock,
        string reason,
        int? actorUserId,
        string actorName,
        CancellationToken cancellationToken = default)
    {
        using var connection = dbConnectionFactory.CreateConnection();
        if (connection is DbConnection dbConnection && dbConnection.State != System.Data.ConnectionState.Open)
        {
            await dbConnection.OpenAsync(cancellationToken);
        }

        using var transaction = connection.BeginTransaction();

        const string lockSql = @"
            SELECT product_name AS Name, stock AS Stock
            FROM products
            WHERE product_id = @ProductId
            FOR UPDATE;";

        var current = await connection.QueryFirstOrDefaultAsync<ProductStockLockRow>(
            new CommandDefinition(lockSql, new { ProductId = productId }, transaction, cancellationToken: cancellationToken));

        if (current is null)
        {
            transaction.Rollback();
            return false;
        }

        var previousStock = current.Stock;
        int nextStock;
        int changeQuantity;
        string actionType;

        if (targetStock.HasValue)
        {
            nextStock = targetStock.Value;
            changeQuantity = nextStock - previousStock;
            actionType = changeQuantity > 0 ? "in" : changeQuantity < 0 ? "out" : "set";
        }
        else
        {
            changeQuantity = delta ?? 0;
            nextStock = previousStock + changeQuantity;
            actionType = changeQuantity >= 0 ? "in" : "out";
        }

        if (nextStock < 0)
        {
            transaction.Rollback();
            throw new InvalidOperationException("Tồn kho không được nhỏ hơn 0.");
        }

        const string updateSql = @"
            UPDATE products
            SET stock = @NextStock
            WHERE product_id = @ProductId;";

        await connection.ExecuteAsync(new CommandDefinition(
            updateSql,
            new { ProductId = productId, NextStock = nextStock },
            transaction,
            cancellationToken: cancellationToken));

        const string insertLogSql = @"
            INSERT INTO inventory_transactions
            (
                product_id,
                previous_stock,
                change_quantity,
                new_stock,
                action_type,
                reason,
                actor_user_id,
                actor_name,
                created_at
            )
            VALUES
            (
                @ProductId,
                @PreviousStock,
                @ChangeQuantity,
                @NewStock,
                @ActionType,
                @Reason,
                @ActorUserId,
                @ActorName,
                @CreatedAt
            );";

        await connection.ExecuteAsync(new CommandDefinition(
            insertLogSql,
            new
            {
                ProductId = productId,
                PreviousStock = previousStock,
                ChangeQuantity = changeQuantity,
                NewStock = nextStock,
                ActionType = actionType,
                Reason = reason,
                ActorUserId = actorUserId,
                ActorName = string.IsNullOrWhiteSpace(actorName) ? "Hệ thống" : actorName.Trim(),
                CreatedAt = DateTime.Now
            },
            transaction,
            cancellationToken: cancellationToken));

        transaction.Commit();
        return true;
    }

    public async Task<IReadOnlyList<InventoryTransaction>> GetInventoryTransactionsAsync(int? productId, int limit, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                it.transaction_id AS Id,
                it.product_id AS ProductId,
                p.product_name AS ProductName,
                it.previous_stock AS PreviousStock,
                it.change_quantity AS ChangeQuantity,
                it.new_stock AS NewStock,
                it.action_type AS ActionType,
                it.reason AS Reason,
                it.actor_user_id AS ActorUserId,
                COALESCE(NULLIF(it.actor_name, ''), u.full_name, 'Hệ thống') AS ActorName,
                it.created_at AS CreatedAt
            FROM inventory_transactions it
            INNER JOIN products p ON p.product_id = it.product_id
            LEFT JOIN users u ON u.user_id = it.actor_user_id
            WHERE (@ProductId IS NULL OR it.product_id = @ProductId)
            ORDER BY it.transaction_id DESC
            LIMIT @Limit;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { ProductId = productId, Limit = limit }, cancellationToken: cancellationToken);
        var rows = await connection.QueryAsync<InventoryTransaction>(command);
        return rows.ToList();
    }

    private sealed class ProductStockLockRow
    {
        public string Name { get; set; } = string.Empty;
        public int Stock { get; set; }
    }
}
