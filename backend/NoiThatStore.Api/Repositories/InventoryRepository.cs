using Dapper;
using NoiThatStore.Api.Data;
using NoiThatStore.Api.Models;
using System.Data;
using System.Data.Common;

namespace NoiThatStore.Api.Repositories;

public sealed class InventoryRepository(IDbConnectionFactory dbConnectionFactory) : IInventoryRepository
{
    public async Task<InventoryOverviewResponse> GetOverviewAsync(int lowStockThreshold, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                COUNT(*) AS TotalProducts,
                COALESCE(SUM(p.stock), 0) AS TotalStockUnits,
                COALESCE(SUM(p.stock * p.price), 0) AS TotalStockValue,
                COALESCE(SUM(CASE WHEN p.stock = 0 THEN 1 ELSE 0 END), 0) AS OutOfStockCount,
                COALESCE(SUM(CASE WHEN p.stock > 0 AND p.stock < @LowStockThreshold THEN 1 ELSE 0 END), 0) AS LowStockCount,
                COALESCE((
                    SELECT SUM(oi.quantity)
                    FROM order_items oi
                    INNER JOIN orders o ON o.order_id = oi.order_id
                    WHERE LOWER(o.status) <> 'cancelled'
                ), 0) AS SoldUnits,
                COALESCE((
                    SELECT SUM(sri.quantity)
                    FROM stock_receipt_items sri
                    INNER JOIN stock_receipts sr ON sr.receipt_id = sri.receipt_id
                    WHERE LOWER(sr.status) = 'pending'
                ), 0) AS PendingImportUnits
            FROM products p;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { LowStockThreshold = lowStockThreshold }, cancellationToken: cancellationToken);
        return await connection.QuerySingleAsync<InventoryOverviewResponse>(command);
    }

    public async Task<IReadOnlyList<InventoryProductStatus>> GetProductStatusesAsync(CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                p.product_id AS ProductId,
                p.product_name AS ProductName,
                COALESCE(c.category_name, 'N/A') AS CategoryName,
                p.stock AS CurrentStock,
                COALESCE(sold.sold_units, 0) AS SoldUnits,
                COALESCE(pending.pending_units, 0) AS PendingImportUnits,
                p.price AS SalePrice,
                p.cost_price AS CostPrice
            FROM products p
            LEFT JOIN categories c ON c.category_id = p.category_id
            LEFT JOIN (
                SELECT
                    oi.product_id,
                    SUM(oi.quantity) AS sold_units
                FROM order_items oi
                INNER JOIN orders o ON o.order_id = oi.order_id
                WHERE LOWER(o.status) <> 'cancelled'
                GROUP BY oi.product_id
            ) sold ON sold.product_id = p.product_id
            LEFT JOIN (
                SELECT
                    sri.product_id,
                    SUM(sri.quantity) AS pending_units
                FROM stock_receipt_items sri
                INNER JOIN stock_receipts sr ON sr.receipt_id = sri.receipt_id
                WHERE LOWER(sr.status) = 'pending'
                GROUP BY sri.product_id
            ) pending ON pending.product_id = p.product_id
            ORDER BY p.stock ASC, p.product_id DESC;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, cancellationToken: cancellationToken);
        var rows = await connection.QueryAsync<InventoryProductStatus>(command);
        return rows.ToList();
    }

    public async Task<IReadOnlyList<InventoryAlert>> GetAlertsAsync(int lowStockThreshold, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                p.product_id AS ProductId,
                p.product_name AS ProductName,
                p.stock AS CurrentStock
            FROM products p
            WHERE p.stock <= @LowStockThreshold
            ORDER BY p.stock ASC, p.product_id DESC;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { LowStockThreshold = lowStockThreshold }, cancellationToken: cancellationToken);
        var rows = await connection.QueryAsync<(int ProductId, string ProductName, int CurrentStock)>(command);

        return rows
            .Select(item =>
            {
                var severity = item.CurrentStock == 0 ? "out" : "low";
                return new InventoryAlert
                {
                    ProductId = item.ProductId,
                    ProductName = item.ProductName,
                    CurrentStock = item.CurrentStock,
                    Threshold = lowStockThreshold,
                    Severity = severity,
                    Recommendation = item.CurrentStock == 0
                        ? "Hết hàng, cần tạo phiếu nhập ngay."
                        : "Sắp hết hàng, nên lên kế hoạch nhập bổ sung."
                };
            })
            .ToList();
    }

    public async Task<IReadOnlyList<Supplier>> GetSuppliersAsync(CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                supplier_id AS Id,
                supplier_name AS Name,
                phone AS Phone,
                email AS Email,
                address AS Address,
                is_active AS IsActive,
                created_at AS CreatedAt
            FROM suppliers
            ORDER BY supplier_id DESC;";

        using var connection = dbConnectionFactory.CreateConnection();
        var rows = await connection.QueryAsync<Supplier>(new CommandDefinition(sql, cancellationToken: cancellationToken));
        return rows.ToList();
    }

    public async Task<Supplier?> GetSupplierByIdAsync(int supplierId, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                supplier_id AS Id,
                supplier_name AS Name,
                phone AS Phone,
                email AS Email,
                address AS Address,
                is_active AS IsActive,
                created_at AS CreatedAt
            FROM suppliers
            WHERE supplier_id = @SupplierId
            LIMIT 1;";

        using var connection = dbConnectionFactory.CreateConnection();
        return await connection.QueryFirstOrDefaultAsync<Supplier>(new CommandDefinition(sql, new { SupplierId = supplierId }, cancellationToken: cancellationToken));
    }

    public async Task<int> CreateSupplierAsync(Supplier supplier, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            INSERT INTO suppliers (supplier_name, phone, email, address, is_active, created_at)
            VALUES (@Name, @Phone, @Email, @Address, @IsActive, @CreatedAt);
            SELECT LAST_INSERT_ID();";

        using var connection = dbConnectionFactory.CreateConnection();
        return await connection.ExecuteScalarAsync<int>(new CommandDefinition(sql, new
        {
            supplier.Name,
            supplier.Phone,
            supplier.Email,
            supplier.Address,
            supplier.IsActive,
            CreatedAt = DateTime.Now
        }, cancellationToken: cancellationToken));
    }

    public async Task<bool> UpdateSupplierAsync(Supplier supplier, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            UPDATE suppliers
            SET supplier_name = @Name,
                phone = @Phone,
                email = @Email,
                address = @Address,
                is_active = @IsActive
            WHERE supplier_id = @Id;";

        using var connection = dbConnectionFactory.CreateConnection();
        var rows = await connection.ExecuteAsync(new CommandDefinition(sql, supplier, cancellationToken: cancellationToken));
        return rows > 0;
    }

    public async Task<bool> DeleteSupplierAsync(int supplierId, CancellationToken cancellationToken = default)
    {
        const string sql = "DELETE FROM suppliers WHERE supplier_id = @SupplierId;";
        using var connection = dbConnectionFactory.CreateConnection();
        var rows = await connection.ExecuteAsync(new CommandDefinition(sql, new { SupplierId = supplierId }, cancellationToken: cancellationToken));
        return rows > 0;
    }

    public async Task<IReadOnlyList<StockReceipt>> GetReceiptsAsync(CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                sr.receipt_id AS Id,
                sr.supplier_id AS SupplierId,
                s.supplier_name AS SupplierName,
                sr.status AS Status,
                sr.note AS Note,
                sr.created_by_user_id AS CreatedByUserId,
                COALESCE(NULLIF(sr.created_by_name, ''), u.full_name, 'Hệ thống') AS CreatedByName,
                sr.created_at AS CreatedAt,
                COALESCE(SUM(sri.quantity), 0) AS TotalItems,
                COALESCE(SUM(sri.quantity * sri.unit_cost), 0) AS TotalCost
            FROM stock_receipts sr
            INNER JOIN suppliers s ON s.supplier_id = sr.supplier_id
            LEFT JOIN users u ON u.user_id = sr.created_by_user_id
            LEFT JOIN stock_receipt_items sri ON sri.receipt_id = sr.receipt_id
            GROUP BY sr.receipt_id, sr.supplier_id, s.supplier_name, sr.status, sr.note, sr.created_by_user_id, sr.created_by_name, u.full_name, sr.created_at
            ORDER BY sr.receipt_id DESC;";

        using var connection = dbConnectionFactory.CreateConnection();
        var rows = await connection.QueryAsync<StockReceipt>(new CommandDefinition(sql, cancellationToken: cancellationToken));
        return rows.ToList();
    }

    public async Task<IReadOnlyList<StockReceiptItem>> GetReceiptItemsAsync(int receiptId, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                sri.receipt_item_id AS Id,
                sri.receipt_id AS ReceiptId,
                sri.product_id AS ProductId,
                p.product_name AS ProductName,
                sri.quantity AS Quantity,
                sri.unit_cost AS UnitCost
            FROM stock_receipt_items sri
            INNER JOIN products p ON p.product_id = sri.product_id
            WHERE sri.receipt_id = @ReceiptId
            ORDER BY sri.receipt_item_id;";

        using var connection = dbConnectionFactory.CreateConnection();
        var rows = await connection.QueryAsync<StockReceiptItem>(new CommandDefinition(sql, new { ReceiptId = receiptId }, cancellationToken: cancellationToken));
        return rows.ToList();
    }

    public async Task<int> CreateReceiptAsync(CreateStockReceiptRequest request, int? actorUserId, string actorName, CancellationToken cancellationToken = default)
    {
        using var connection = dbConnectionFactory.CreateConnection();
        if (connection is DbConnection dbConnection && dbConnection.State != ConnectionState.Open)
        {
            await dbConnection.OpenAsync(cancellationToken);
        }

        using var transaction = connection.BeginTransaction();
        try
        {
            const string insertReceiptSql = @"
                INSERT INTO stock_receipts (supplier_id, status, note, created_by_user_id, created_by_name, created_at)
                VALUES (@SupplierId, 'pending', @Note, @CreatedByUserId, @CreatedByName, @CreatedAt);
                SELECT LAST_INSERT_ID();";

            var receiptId = await connection.ExecuteScalarAsync<int>(new CommandDefinition(insertReceiptSql, new
            {
                request.SupplierId,
                request.Note,
                CreatedByUserId = actorUserId,
                CreatedByName = string.IsNullOrWhiteSpace(actorName) ? "Hệ thống" : actorName,
                CreatedAt = DateTime.Now
            }, transaction, cancellationToken: cancellationToken));

            const string insertItemSql = @"
                INSERT INTO stock_receipt_items (receipt_id, product_id, quantity, unit_cost)
                VALUES (@ReceiptId, @ProductId, @Quantity, @UnitCost);";

            foreach (var item in request.Items)
            {
                await connection.ExecuteAsync(new CommandDefinition(insertItemSql, new
                {
                    ReceiptId = receiptId,
                    item.ProductId,
                    item.Quantity,
                    item.UnitCost
                }, transaction, cancellationToken: cancellationToken));
            }

            transaction.Commit();
            return receiptId;
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }

    public async Task<bool> ConfirmReceiptAsync(int receiptId, int? actorUserId, string actorName, CancellationToken cancellationToken = default)
    {
        using var connection = dbConnectionFactory.CreateConnection();
        if (connection is DbConnection dbConnection && dbConnection.State != ConnectionState.Open)
        {
            await dbConnection.OpenAsync(cancellationToken);
        }

        using var transaction = connection.BeginTransaction();
        try
        {
            const string getReceiptSql = @"
                SELECT status
                FROM stock_receipts
                WHERE receipt_id = @ReceiptId
                FOR UPDATE;";

            var status = await connection.ExecuteScalarAsync<string?>(new CommandDefinition(
                getReceiptSql,
                new { ReceiptId = receiptId },
                transaction,
                cancellationToken: cancellationToken));

            if (status is null || !string.Equals(status.Trim(), "pending", StringComparison.OrdinalIgnoreCase))
            {
                transaction.Rollback();
                return false;
            }

            const string getItemsSql = @"
                SELECT product_id AS ProductId, quantity AS Quantity
                FROM stock_receipt_items
                WHERE receipt_id = @ReceiptId;";

            var items = (await connection.QueryAsync<(int ProductId, int Quantity)>(new CommandDefinition(
                getItemsSql,
                new { ReceiptId = receiptId },
                transaction,
                cancellationToken: cancellationToken))).ToList();

            const string updateStockSql = @"
                UPDATE products
                SET stock = stock + @Quantity
                WHERE product_id = @ProductId;";

            const string getStockSql = @"
                SELECT stock
                FROM products
                WHERE product_id = @ProductId
                LIMIT 1;";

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
                    'import',
                    @Reason,
                    @ActorUserId,
                    @ActorName,
                    @CreatedAt
                );";

            foreach (var item in items)
            {
                var previousStock = await connection.ExecuteScalarAsync<int>(new CommandDefinition(
                    getStockSql,
                    new { item.ProductId },
                    transaction,
                    cancellationToken: cancellationToken));

                await connection.ExecuteAsync(new CommandDefinition(
                    updateStockSql,
                    new { item.ProductId, item.Quantity },
                    transaction,
                    cancellationToken: cancellationToken));

                var newStock = previousStock + item.Quantity;
                await connection.ExecuteAsync(new CommandDefinition(insertLogSql, new
                {
                    ProductId = item.ProductId,
                    PreviousStock = previousStock,
                    ChangeQuantity = item.Quantity,
                    NewStock = newStock,
                    Reason = $"Nhập kho từ phiếu #{receiptId}",
                    ActorUserId = actorUserId,
                    ActorName = string.IsNullOrWhiteSpace(actorName) ? "Hệ thống" : actorName,
                    CreatedAt = DateTime.Now
                }, transaction, cancellationToken: cancellationToken));
            }

            const string confirmSql = @"
                UPDATE stock_receipts
                SET status = 'confirmed',
                    confirmed_at = @ConfirmedAt
                WHERE receipt_id = @ReceiptId;";

            await connection.ExecuteAsync(new CommandDefinition(confirmSql, new { ReceiptId = receiptId, ConfirmedAt = DateTime.Now }, transaction, cancellationToken: cancellationToken));

            transaction.Commit();
            return true;
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }

    public async Task<IReadOnlyList<ProductVariant>> GetVariantsAsync(int? productId, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                variant_id AS Id,
                product_id AS ProductId,
                sku AS Sku,
                color AS Color,
                size AS Size,
                sale_price AS SalePrice,
                stock AS Stock,
                is_active AS IsActive,
                created_at AS CreatedAt
            FROM product_variants
            WHERE (@ProductId IS NULL OR product_id = @ProductId)
            ORDER BY variant_id DESC;";

        using var connection = dbConnectionFactory.CreateConnection();
        var rows = await connection.QueryAsync<ProductVariant>(new CommandDefinition(sql, new { ProductId = productId }, cancellationToken: cancellationToken));
        return rows.ToList();
    }

    public async Task<int> CreateVariantAsync(ProductVariant variant, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            INSERT INTO product_variants (product_id, sku, color, size, sale_price, stock, is_active, created_at)
            VALUES (@ProductId, @Sku, @Color, @Size, @SalePrice, @Stock, @IsActive, @CreatedAt);
            SELECT LAST_INSERT_ID();";

        using var connection = dbConnectionFactory.CreateConnection();
        return await connection.ExecuteScalarAsync<int>(new CommandDefinition(sql, new
        {
            variant.ProductId,
            variant.Sku,
            variant.Color,
            variant.Size,
            variant.SalePrice,
            variant.Stock,
            variant.IsActive,
            CreatedAt = DateTime.Now
        }, cancellationToken: cancellationToken));
    }

    public async Task<bool> UpdateVariantAsync(ProductVariant variant, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            UPDATE product_variants
            SET product_id = @ProductId,
                sku = @Sku,
                color = @Color,
                size = @Size,
                sale_price = @SalePrice,
                stock = @Stock,
                is_active = @IsActive
            WHERE variant_id = @Id;";

        using var connection = dbConnectionFactory.CreateConnection();
        var rows = await connection.ExecuteAsync(new CommandDefinition(sql, variant, cancellationToken: cancellationToken));
        return rows > 0;
    }

    public async Task<bool> DeleteVariantAsync(int variantId, CancellationToken cancellationToken = default)
    {
        const string sql = "DELETE FROM product_variants WHERE variant_id = @VariantId;";
        using var connection = dbConnectionFactory.CreateConnection();
        var rows = await connection.ExecuteAsync(new CommandDefinition(sql, new { VariantId = variantId }, cancellationToken: cancellationToken));
        return rows > 0;
    }
}
