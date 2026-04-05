using Dapper;
using NoiThatStore.Api.Data;
using NoiThatStore.Api.Models;
using System.Data;
using System.Data.Common;

namespace NoiThatStore.Api.Repositories;

public sealed class OrderRepository(IDbConnectionFactory dbConnectionFactory) : IOrderRepository
{
    public async Task<IReadOnlyList<Order>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                o.order_id AS OrderId,
                o.user_id AS UserId,
                o.total_price AS TotalPrice,
                o.status AS Status,
                (
                    SELECT p.method
                    FROM payments p
                    WHERE p.order_id = o.order_id
                    ORDER BY p.payment_id
                    LIMIT 1
                ) AS PaymentMethod,
                o.shipping_address AS ShippingAddress,
                o.phone AS Phone,
                o.created_at AS CreatedAt
            FROM orders o
            ORDER BY o.order_id DESC;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, cancellationToken: cancellationToken);
        var rows = await connection.QueryAsync<Order>(command);
        return rows.ToList();
    }

    public async Task<IReadOnlyList<Order>> GetByUserIdAsync(int userId, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                o.order_id AS OrderId,
                o.user_id AS UserId,
                o.total_price AS TotalPrice,
                o.status AS Status,
                (
                    SELECT p.method
                    FROM payments p
                    WHERE p.order_id = o.order_id
                    ORDER BY p.payment_id
                    LIMIT 1
                ) AS PaymentMethod,
                o.shipping_address AS ShippingAddress,
                o.phone AS Phone,
                o.created_at AS CreatedAt
            FROM orders o
            WHERE o.user_id = @UserId
            ORDER BY o.order_id DESC;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { UserId = userId }, cancellationToken: cancellationToken);
        var rows = await connection.QueryAsync<Order>(command);
        return rows.ToList();
    }

    public async Task<Order?> GetByIdAsync(int orderId, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                o.order_id AS OrderId,
                o.user_id AS UserId,
                o.total_price AS TotalPrice,
                o.status AS Status,
                (
                    SELECT p.method
                    FROM payments p
                    WHERE p.order_id = o.order_id
                    ORDER BY p.payment_id
                    LIMIT 1
                ) AS PaymentMethod,
                o.shipping_address AS ShippingAddress,
                o.phone AS Phone,
                o.created_at AS CreatedAt
            FROM orders o
            WHERE o.order_id = @OrderId
            LIMIT 1;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { OrderId = orderId }, cancellationToken: cancellationToken);
        return await connection.QueryFirstOrDefaultAsync<Order>(command);
    }

    public async Task<IReadOnlyList<OrderItem>> GetItemsByOrderIdAsync(int orderId, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                oi.order_item_id AS OrderItemId,
                oi.order_id AS OrderId,
                oi.product_id AS ProductId,
                p.product_name AS ProductName,
                oi.quantity AS Quantity,
                oi.price AS Price
            FROM order_items oi
            LEFT JOIN products p ON p.product_id = oi.product_id
            WHERE oi.order_id = @OrderId
            ORDER BY oi.order_item_id;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { OrderId = orderId }, cancellationToken: cancellationToken);
        var rows = await connection.QueryAsync<OrderItem>(command);
        return rows.ToList();
    }

    public async Task<IReadOnlyList<Payment>> GetPaymentsByOrderIdAsync(int orderId, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                payment_id AS PaymentId,
                order_id AS OrderId,
                method AS Method
            FROM payments
            WHERE order_id = @OrderId
            ORDER BY payment_id;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { OrderId = orderId }, cancellationToken: cancellationToken);
        var rows = await connection.QueryAsync<Payment>(command);
        return rows.ToList();
    }

    public async Task<int> CreateOrderAsync(
        Order order,
        IReadOnlyList<OrderItem> items,
        string? paymentMethod,
        CancellationToken cancellationToken = default)
    {
        const string insertOrderSql = @"
            INSERT INTO orders (user_id, total_price, status, shipping_address, phone, created_at)
            VALUES (@UserId, @TotalPrice, @Status, @ShippingAddress, @Phone, @CreatedAt);
            SELECT LAST_INSERT_ID();";

        const string insertOrderItemSql = @"
            INSERT INTO order_items (order_id, product_id, quantity, price)
            VALUES (@OrderId, @ProductId, @Quantity, @Price);";

        const string decreaseStockSql = @"
            UPDATE products
            SET stock = stock - @Quantity
            WHERE product_id = @ProductId AND stock >= @Quantity;";

        const string insertPaymentSql = @"
            INSERT INTO payments (order_id, method)
            VALUES (@OrderId, @Method);";

        using var connection = dbConnectionFactory.CreateConnection();
        if (connection is DbConnection dbConnection && dbConnection.State != ConnectionState.Open)
        {
            await dbConnection.OpenAsync(cancellationToken);
        }

        using var transaction = connection.BeginTransaction();
        try
        {
            var orderCommand = new CommandDefinition(
                insertOrderSql,
                new
                {
                    order.UserId,
                    order.TotalPrice,
                    order.Status,
                    order.ShippingAddress,
                    order.Phone,
                    CreatedAt = DateTime.Now
                },
                transaction,
                cancellationToken: cancellationToken);

            var orderId = await connection.ExecuteScalarAsync<int>(orderCommand);

            foreach (var item in items)
            {
                var decreaseCommand = new CommandDefinition(
                    decreaseStockSql,
                    new { item.ProductId, item.Quantity },
                    transaction,
                    cancellationToken: cancellationToken);

                var updatedRows = await connection.ExecuteAsync(decreaseCommand);
                if (updatedRows == 0)
                {
                    throw new InvalidOperationException($"Insufficient stock for product {item.ProductId}.");
                }

                var itemCommand = new CommandDefinition(
                    insertOrderItemSql,
                    new
                    {
                        OrderId = orderId,
                        item.ProductId,
                        item.Quantity,
                        item.Price
                    },
                    transaction,
                    cancellationToken: cancellationToken);

                await connection.ExecuteAsync(itemCommand);
            }

            if (!string.IsNullOrWhiteSpace(paymentMethod))
            {
                var paymentCommand = new CommandDefinition(
                    insertPaymentSql,
                    new { OrderId = orderId, Method = paymentMethod },
                    transaction,
                    cancellationToken: cancellationToken);

                await connection.ExecuteAsync(paymentCommand);
            }

            transaction.Commit();
            return orderId;
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }

    public async Task<bool> UpdateStatusAsync(int orderId, string status, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            UPDATE orders
            SET status = @Status
            WHERE order_id = @OrderId;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(
            sql,
            new { OrderId = orderId, Status = status },
            cancellationToken: cancellationToken);

        var rowsAffected = await connection.ExecuteAsync(command);
        return rowsAffected > 0;
    }

    public async Task<bool> CancelOrderAsync(int orderId, CancellationToken cancellationToken = default)
    {
        const string getStatusSql = @"
            SELECT status
            FROM orders
            WHERE order_id = @OrderId
            LIMIT 1;";

        const string getItemsSql = @"
            SELECT
                product_id AS ProductId,
                quantity AS Quantity
            FROM order_items
            WHERE order_id = @OrderId;";

        const string restoreStockSql = @"
            UPDATE products
            SET stock = stock + @Quantity
            WHERE product_id = @ProductId;";

        const string cancelSql = @"
            UPDATE orders
            SET status = 'cancelled'
            WHERE order_id = @OrderId;";

        using var connection = dbConnectionFactory.CreateConnection();
        if (connection is DbConnection dbConnection && dbConnection.State != ConnectionState.Open)
        {
            await dbConnection.OpenAsync(cancellationToken);
        }

        using var transaction = connection.BeginTransaction();
        try
        {
            var statusCommand = new CommandDefinition(
                getStatusSql,
                new { OrderId = orderId },
                transaction,
                cancellationToken: cancellationToken);

            var currentStatus = await connection.ExecuteScalarAsync<string?>(statusCommand);
            if (currentStatus is null)
            {
                transaction.Rollback();
                return false;
            }

            var normalizedStatus = currentStatus.Trim().ToLowerInvariant();
            if (normalizedStatus is "cancelled" or "completed")
            {
                transaction.Rollback();
                return false;
            }

            var itemsCommand = new CommandDefinition(
                getItemsSql,
                new { OrderId = orderId },
                transaction,
                cancellationToken: cancellationToken);

            var items = (await connection.QueryAsync<OrderItem>(itemsCommand)).ToList();
            foreach (var item in items)
            {
                var restoreCommand = new CommandDefinition(
                    restoreStockSql,
                    new { item.ProductId, item.Quantity },
                    transaction,
                    cancellationToken: cancellationToken);

                await connection.ExecuteAsync(restoreCommand);
            }

            var cancelCommand = new CommandDefinition(
                cancelSql,
                new { OrderId = orderId },
                transaction,
                cancellationToken: cancellationToken);

            var updatedRows = await connection.ExecuteAsync(cancelCommand);
            transaction.Commit();
            return updatedRows > 0;
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }
}
