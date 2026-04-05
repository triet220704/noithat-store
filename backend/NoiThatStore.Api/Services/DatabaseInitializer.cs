using Dapper;
using NoiThatStore.Api.Data;
using System.Data.Common;

namespace NoiThatStore.Api.Services;

public sealed class DatabaseInitializer(IDbConnectionFactory dbConnectionFactory) : IDatabaseInitializer
{
    public async Task InitializeAsync(CancellationToken cancellationToken = default)
    {
        using var connection = dbConnectionFactory.CreateConnection();
        if (connection is DbConnection dbConnection && dbConnection.State != System.Data.ConnectionState.Open)
        {
            await dbConnection.OpenAsync(cancellationToken);
        }

        var databaseName = connection.Database;

        await EnsureUsersTableAsync(connection, databaseName, cancellationToken);
        await EnsureProductWarehouseColumnsAsync(connection, databaseName, cancellationToken);
        await EnsureOrdersUserIdAsync(connection, databaseName, cancellationToken);
        await EnsureProductReviewsTableAsync(connection, databaseName, cancellationToken);
        await EnsureInventoryTransactionsTableAsync(connection, databaseName, cancellationToken);
        await EnsureSuppliersTableAsync(connection, databaseName, cancellationToken);
        await EnsureProductSupplierAsync(connection, databaseName, cancellationToken);
        await EnsureExistingProductsHaveSuppliersAsync(connection, cancellationToken);
        await EnsureStockReceiptsTablesAsync(connection, databaseName, cancellationToken);
        await EnsureProductVariantsTableAsync(connection, databaseName, cancellationToken);
        await EnsureSeededSampleReviewsAsync(connection, cancellationToken);
    }

    private static async Task EnsureProductWarehouseColumnsAsync(System.Data.IDbConnection connection, string databaseName, CancellationToken cancellationToken)
    {
        await EnsureColumnAsync(connection, databaseName, "products", "sku", "ALTER TABLE products ADD COLUMN sku VARCHAR(80) NOT NULL DEFAULT '' AFTER product_id;", cancellationToken);
        await EnsureColumnAsync(connection, databaseName, "products", "cost_price", "ALTER TABLE products ADD COLUMN cost_price DECIMAL(18,2) NOT NULL DEFAULT 0 AFTER image_url;", cancellationToken);
        await EnsureColumnAsync(connection, databaseName, "products", "size", "ALTER TABLE products ADD COLUMN size VARCHAR(80) NULL AFTER material;", cancellationToken);
        await EnsureIndexAsync(connection, databaseName, "products", "idx_products_sku", "CREATE INDEX idx_products_sku ON products(sku);", cancellationToken);
    }

    private static async Task EnsureProductSupplierAsync(System.Data.IDbConnection connection, string databaseName, CancellationToken cancellationToken)
    {
        await EnsureColumnAsync(connection, databaseName, "products", "supplier_id", "ALTER TABLE products ADD COLUMN supplier_id INT NULL AFTER category_id;", cancellationToken);
        await EnsureIndexAsync(connection, databaseName, "products", "idx_products_supplier_id", "CREATE INDEX idx_products_supplier_id ON products(supplier_id);", cancellationToken);
        await EnsureForeignKeyAsync(connection, databaseName, "products", "fk_products_supplier", @"ALTER TABLE products ADD CONSTRAINT fk_products_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id) ON DELETE SET NULL;", cancellationToken);
    }

    private static async Task EnsureUsersTableAsync(System.Data.IDbConnection connection, string databaseName, CancellationToken cancellationToken)
    {
        const string createUsersTableSql = @"
            CREATE TABLE IF NOT EXISTS users (
                user_id INT AUTO_INCREMENT PRIMARY KEY,
                full_name VARCHAR(150) NOT NULL,
                email VARCHAR(150) NOT NULL,
                phone VARCHAR(30) NULL,
                password_hash VARCHAR(255) NOT NULL,
                role VARCHAR(20) NOT NULL DEFAULT 'user',
                is_blocked TINYINT(1) NOT NULL DEFAULT 0,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT uq_users_email UNIQUE (email)
            );";

        await connection.ExecuteAsync(new CommandDefinition(createUsersTableSql, cancellationToken: cancellationToken));

        await EnsureColumnAsync(connection, databaseName, "users", "full_name", "ALTER TABLE users ADD COLUMN full_name VARCHAR(150) NOT NULL DEFAULT '' AFTER user_id;", cancellationToken);
        await EnsureColumnAsync(connection, databaseName, "users", "email", "ALTER TABLE users ADD COLUMN email VARCHAR(150) NOT NULL DEFAULT '' AFTER full_name;", cancellationToken);
        await EnsureColumnAsync(connection, databaseName, "users", "phone", "ALTER TABLE users ADD COLUMN phone VARCHAR(30) NULL AFTER email;", cancellationToken);
        await EnsureColumnAsync(connection, databaseName, "users", "password_hash", "ALTER TABLE users ADD COLUMN password_hash VARCHAR(255) NOT NULL DEFAULT '' AFTER phone;", cancellationToken);
        await EnsureColumnAsync(connection, databaseName, "users", "role", "ALTER TABLE users ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'user' AFTER password_hash;", cancellationToken);
        await EnsureColumnAsync(connection, databaseName, "users", "is_blocked", "ALTER TABLE users ADD COLUMN is_blocked TINYINT(1) NOT NULL DEFAULT 0 AFTER role;", cancellationToken);
        await EnsureColumnAsync(connection, databaseName, "users", "created_at", "ALTER TABLE users ADD COLUMN created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER is_blocked;", cancellationToken);
        await EnsureUsersRoleColumnSupportsStaffAsync(connection, databaseName, cancellationToken);
        await EnsureIndexAsync(connection, databaseName, "users", "uq_users_email", "ALTER TABLE users ADD CONSTRAINT uq_users_email UNIQUE (email);", cancellationToken);
    }

    private static async Task EnsureUsersRoleColumnSupportsStaffAsync(System.Data.IDbConnection connection, string databaseName, CancellationToken cancellationToken)
    {
        const string columnTypeSql = @"
            SELECT COLUMN_TYPE
            FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = @DatabaseName
              AND TABLE_NAME = 'users'
              AND COLUMN_NAME = 'role'
            LIMIT 1;";

        var columnType = await connection.ExecuteScalarAsync<string?>(new CommandDefinition(
            columnTypeSql,
            new { DatabaseName = databaseName },
            cancellationToken: cancellationToken));

        if (!string.IsNullOrWhiteSpace(columnType))
        {
            var normalized = columnType.Trim().ToLowerInvariant();
            var needsWiden = normalized.StartsWith("enum(") && !normalized.Contains("'staff'");

            if (needsWiden)
            {
                const string alterRoleSql = "ALTER TABLE users MODIFY COLUMN role VARCHAR(20) NOT NULL DEFAULT 'user';";
                await connection.ExecuteAsync(new CommandDefinition(alterRoleSql, cancellationToken: cancellationToken));
            }
        }

        const string repairEmptyRoleSql = @"
            UPDATE users
            SET role = 'user'
            WHERE role IS NULL OR TRIM(role) = '';";

        await connection.ExecuteAsync(new CommandDefinition(repairEmptyRoleSql, cancellationToken: cancellationToken));
    }

    private static async Task EnsureOrdersUserIdAsync(System.Data.IDbConnection connection, string databaseName, CancellationToken cancellationToken)
    {
        await EnsureColumnAsync(connection, databaseName, "orders", "user_id", "ALTER TABLE orders ADD COLUMN user_id INT NULL AFTER order_id;", cancellationToken);
        await EnsureIndexAsync(connection, databaseName, "orders", "idx_orders_user_id", "CREATE INDEX idx_orders_user_id ON orders(user_id);", cancellationToken);
        await EnsureForeignKeyAsync(connection, databaseName, "orders", "fk_orders_user", @"ALTER TABLE orders ADD CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL;", cancellationToken);
    }

    private static async Task EnsureProductReviewsTableAsync(System.Data.IDbConnection connection, string databaseName, CancellationToken cancellationToken)
    {
        const string createReviewsTableSql = @"
            CREATE TABLE IF NOT EXISTS product_reviews (
                review_id INT AUTO_INCREMENT PRIMARY KEY,
                product_id INT NOT NULL,
                user_id INT NOT NULL,
                rating INT NOT NULL,
                comment TEXT NOT NULL,
                status VARCHAR(20) NOT NULL DEFAULT 'pending',
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_reviews_product FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
                CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
            );";

        await connection.ExecuteAsync(new CommandDefinition(createReviewsTableSql, cancellationToken: cancellationToken));
        await EnsureIndexAsync(connection, databaseName, "product_reviews", "idx_reviews_product_status", "CREATE INDEX idx_reviews_product_status ON product_reviews(product_id, status);", cancellationToken);
        await EnsureIndexAsync(connection, databaseName, "product_reviews", "idx_reviews_user_id", "CREATE INDEX idx_reviews_user_id ON product_reviews(user_id);", cancellationToken);
    }

    private static async Task EnsureInventoryTransactionsTableAsync(System.Data.IDbConnection connection, string databaseName, CancellationToken cancellationToken)
    {
        const string createSql = @"
            CREATE TABLE IF NOT EXISTS inventory_transactions (
                transaction_id INT AUTO_INCREMENT PRIMARY KEY,
                product_id INT NOT NULL,
                previous_stock INT NOT NULL,
                change_quantity INT NOT NULL,
                new_stock INT NOT NULL,
                action_type VARCHAR(20) NOT NULL,
                reason VARCHAR(255) NOT NULL,
                actor_user_id INT NULL,
                actor_name VARCHAR(150) NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_inventory_transaction_product FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
                CONSTRAINT fk_inventory_transaction_user FOREIGN KEY (actor_user_id) REFERENCES users(user_id) ON DELETE SET NULL
            );";

        await connection.ExecuteAsync(new CommandDefinition(createSql, cancellationToken: cancellationToken));
        await EnsureIndexAsync(connection, databaseName, "inventory_transactions", "idx_inventory_transactions_product", "CREATE INDEX idx_inventory_transactions_product ON inventory_transactions(product_id);", cancellationToken);
        await EnsureIndexAsync(connection, databaseName, "inventory_transactions", "idx_inventory_transactions_created", "CREATE INDEX idx_inventory_transactions_created ON inventory_transactions(created_at);", cancellationToken);
    }

    private static async Task EnsureSuppliersTableAsync(System.Data.IDbConnection connection, string databaseName, CancellationToken cancellationToken)
    {
        const string createSql = @"
            CREATE TABLE IF NOT EXISTS suppliers (
                supplier_id INT AUTO_INCREMENT PRIMARY KEY,
                supplier_name VARCHAR(180) NOT NULL,
                phone VARCHAR(30) NULL,
                email VARCHAR(150) NULL,
                address VARCHAR(255) NULL,
                is_active TINYINT(1) NOT NULL DEFAULT 1,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            );";

        await connection.ExecuteAsync(new CommandDefinition(createSql, cancellationToken: cancellationToken));
        await EnsureIndexAsync(connection, databaseName, "suppliers", "idx_suppliers_name", "CREATE INDEX idx_suppliers_name ON suppliers(supplier_name);", cancellationToken);
    }

    private static async Task EnsureExistingProductsHaveSuppliersAsync(System.Data.IDbConnection connection, CancellationToken cancellationToken)
    {
        const string productsSql = @"
            SELECT
                p.product_id AS ProductId,
                p.category_id AS CategoryId,
                COALESCE(NULLIF(c.category_name, ''), 'Khác') AS CategoryName
            FROM products p
            LEFT JOIN categories c ON c.category_id = p.category_id
            WHERE p.supplier_id IS NULL;";

        var unassignedProducts = (await connection.QueryAsync<BackfillProductRow>(new CommandDefinition(
            productsSql,
            cancellationToken: cancellationToken))).ToList();

        if (unassignedProducts.Count == 0)
        {
            return;
        }

        using var transaction = connection.BeginTransaction();
        try
        {
            const string findSupplierSql = @"
                SELECT supplier_id AS Id, supplier_name AS Name
                FROM suppliers
                WHERE supplier_name = @Name
                LIMIT 1;";

            const string createSupplierSql = @"
                INSERT INTO suppliers (supplier_name, phone, email, address, is_active, created_at)
                VALUES (@Name, NULL, NULL, NULL, 1, @CreatedAt);
                SELECT LAST_INSERT_ID();";

            const string updateProductSql = @"
                UPDATE products
                SET supplier_id = @SupplierId
                WHERE product_id = @ProductId;";

            var supplierCache = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);

            foreach (var group in unassignedProducts.GroupBy(item => item.CategoryName.Trim()))
            {
                var categoryName = string.IsNullOrWhiteSpace(group.Key) ? "Khác" : group.Key;
                var supplierName = $"NCC {categoryName}".Trim();

                if (!supplierCache.TryGetValue(supplierName, out var supplierId))
                {
                    var existingSupplier = await connection.QueryFirstOrDefaultAsync<SupplierLookupRow>(new CommandDefinition(
                        findSupplierSql,
                        new { Name = supplierName },
                        transaction,
                        cancellationToken: cancellationToken));

                    if (existingSupplier is not null)
                    {
                        supplierId = existingSupplier.Id;
                    }
                    else
                    {
                        supplierId = await connection.ExecuteScalarAsync<int>(new CommandDefinition(
                            createSupplierSql,
                            new { Name = supplierName, CreatedAt = DateTime.Now },
                            transaction,
                            cancellationToken: cancellationToken));
                    }

                    supplierCache[supplierName] = supplierId;
                }

                foreach (var product in group)
                {
                    await connection.ExecuteAsync(new CommandDefinition(
                        updateProductSql,
                        new { SupplierId = supplierId, ProductId = product.ProductId },
                        transaction,
                        cancellationToken: cancellationToken));
                }
            }

            transaction.Commit();
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
    }

    private static async Task EnsureStockReceiptsTablesAsync(System.Data.IDbConnection connection, string databaseName, CancellationToken cancellationToken)
    {
        const string createReceiptSql = @"
            CREATE TABLE IF NOT EXISTS stock_receipts (
                receipt_id INT AUTO_INCREMENT PRIMARY KEY,
                supplier_id INT NOT NULL,
                status VARCHAR(20) NOT NULL DEFAULT 'pending',
                note VARCHAR(255) NULL,
                created_by_user_id INT NULL,
                created_by_name VARCHAR(150) NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                confirmed_at DATETIME NULL,
                CONSTRAINT fk_stock_receipts_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id) ON DELETE RESTRICT,
                CONSTRAINT fk_stock_receipts_user FOREIGN KEY (created_by_user_id) REFERENCES users(user_id) ON DELETE SET NULL
            );";

        const string createReceiptItemSql = @"
            CREATE TABLE IF NOT EXISTS stock_receipt_items (
                receipt_item_id INT AUTO_INCREMENT PRIMARY KEY,
                receipt_id INT NOT NULL,
                product_id INT NOT NULL,
                quantity INT NOT NULL,
                unit_cost DECIMAL(18,2) NOT NULL,
                CONSTRAINT fk_stock_receipt_items_receipt FOREIGN KEY (receipt_id) REFERENCES stock_receipts(receipt_id) ON DELETE CASCADE,
                CONSTRAINT fk_stock_receipt_items_product FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE RESTRICT
            );";

        await connection.ExecuteAsync(new CommandDefinition(createReceiptSql, cancellationToken: cancellationToken));
        await connection.ExecuteAsync(new CommandDefinition(createReceiptItemSql, cancellationToken: cancellationToken));
        await EnsureIndexAsync(connection, databaseName, "stock_receipts", "idx_stock_receipts_status", "CREATE INDEX idx_stock_receipts_status ON stock_receipts(status);", cancellationToken);
        await EnsureIndexAsync(connection, databaseName, "stock_receipt_items", "idx_stock_receipt_items_product", "CREATE INDEX idx_stock_receipt_items_product ON stock_receipt_items(product_id);", cancellationToken);
    }

    private static async Task EnsureProductVariantsTableAsync(System.Data.IDbConnection connection, string databaseName, CancellationToken cancellationToken)
    {
        const string createSql = @"
            CREATE TABLE IF NOT EXISTS product_variants (
                variant_id INT AUTO_INCREMENT PRIMARY KEY,
                product_id INT NOT NULL,
                sku VARCHAR(80) NOT NULL,
                color VARCHAR(80) NULL,
                size VARCHAR(80) NULL,
                sale_price DECIMAL(18,2) NOT NULL DEFAULT 0,
                stock INT NOT NULL DEFAULT 0,
                is_active TINYINT(1) NOT NULL DEFAULT 1,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_product_variants_product FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
            );";

        await connection.ExecuteAsync(new CommandDefinition(createSql, cancellationToken: cancellationToken));
        await EnsureIndexAsync(connection, databaseName, "product_variants", "idx_product_variants_product", "CREATE INDEX idx_product_variants_product ON product_variants(product_id);", cancellationToken);
        await EnsureIndexAsync(connection, databaseName, "product_variants", "idx_product_variants_sku", "CREATE INDEX idx_product_variants_sku ON product_variants(sku);", cancellationToken);
    }

    private static async Task EnsureSeededSampleReviewsAsync(System.Data.IDbConnection connection, CancellationToken cancellationToken)
    {
        const int minExistingReviewsToSkip = 20;
        const int maxReviewsPerUser = 3;
        const int maxInsertedReviews = 120;

        const string existingCountSql = "SELECT COUNT(*) FROM product_reviews;";
        var existingCount = await connection.ExecuteScalarAsync<int>(new CommandDefinition(existingCountSql, cancellationToken: cancellationToken));
        if (existingCount >= minExistingReviewsToSkip)
        {
            return;
        }

        const string usersSql = @"
            SELECT user_id AS Id, full_name AS FullName
            FROM users
            WHERE role = 'user' AND is_blocked = 0
            ORDER BY user_id ASC;";

        var users = (await connection.QueryAsync<SeedUser>(new CommandDefinition(usersSql, cancellationToken: cancellationToken))).ToList();
        if (users.Count == 0)
        {
            return;
        }

        const string productsSql = @"
            SELECT product_id AS Id, product_name AS Name
            FROM products
            ORDER BY product_id ASC;";

        var products = (await connection.QueryAsync<SeedProduct>(new CommandDefinition(productsSql, cancellationToken: cancellationToken))).ToList();
        if (products.Count == 0)
        {
            return;
        }

        const string existingPairsSql = "SELECT user_id AS UserId, product_id AS ProductId FROM product_reviews;";
        var existingPairsRows = await connection.QueryAsync<SeedReviewPair>(new CommandDefinition(existingPairsSql, cancellationToken: cancellationToken));
        var existingPairs = new HashSet<(int UserId, int ProductId)>();
        foreach (var pair in existingPairsRows)
        {
            existingPairs.Add((pair.UserId, pair.ProductId));
        }

        var comments = new[]
        {
            "San pham dep, dung nhu mo ta.",
            "Dong go chac chan, giao hang nhanh.",
            "Gia hop ly, se ung ho tiep.",
            "Su dung on dinh, nhin rat sang.",
            "Chat lieu tot, de phoi voi noi that nha.",
            "Dong go can than, nhan vien giao nhiet tinh."
        };

        const string insertSql = @"
            INSERT INTO product_reviews (product_id, user_id, rating, comment, status, created_at)
            VALUES (@ProductId, @UserId, @Rating, @Comment, 'approved', @CreatedAt);";

        var random = new Random(20260317);
        var inserted = 0;

        foreach (var user in users)
        {
            var createdForUser = 0;
            var attempts = 0;
            var maxAttempts = products.Count * 3;

            while (createdForUser < maxReviewsPerUser && attempts < maxAttempts)
            {
                attempts++;
                var product = products[random.Next(products.Count)];
                var key = (user.Id, product.Id);
                if (existingPairs.Contains(key))
                {
                    continue;
                }

                var roll = random.Next(100);
                var rating = roll < 60 ? 5 : roll < 90 ? 4 : 3;
                var comment = comments[random.Next(comments.Length)];
                var createdAt = DateTime.UtcNow.AddDays(-random.Next(3, 150));

                await connection.ExecuteAsync(new CommandDefinition(
                    insertSql,
                    new
                    {
                        ProductId = product.Id,
                        UserId = user.Id,
                        Rating = rating,
                        Comment = comment,
                        CreatedAt = createdAt
                    },
                    cancellationToken: cancellationToken));

                existingPairs.Add(key);
                createdForUser++;
                inserted++;

                if (inserted >= maxInsertedReviews)
                {
                    return;
                }
            }
        }
    }

    private static async Task EnsureColumnAsync(System.Data.IDbConnection connection, string databaseName, string tableName, string columnName, string alterSql, CancellationToken cancellationToken)
    {
        const string existsSql = @"
            SELECT COUNT(*)
            FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = @DatabaseName
              AND TABLE_NAME = @TableName
              AND COLUMN_NAME = @ColumnName;";

        var exists = await connection.ExecuteScalarAsync<int>(new CommandDefinition(
            existsSql,
            new { DatabaseName = databaseName, TableName = tableName, ColumnName = columnName },
            cancellationToken: cancellationToken));

        if (exists == 0)
        {
            await connection.ExecuteAsync(new CommandDefinition(alterSql, cancellationToken: cancellationToken));
        }
    }

    private static async Task EnsureIndexAsync(System.Data.IDbConnection connection, string databaseName, string tableName, string indexName, string createSql, CancellationToken cancellationToken)
    {
        const string existsSql = @"
            SELECT COUNT(*)
            FROM information_schema.STATISTICS
            WHERE TABLE_SCHEMA = @DatabaseName
              AND TABLE_NAME = @TableName
              AND INDEX_NAME = @IndexName;";

        var exists = await connection.ExecuteScalarAsync<int>(new CommandDefinition(
            existsSql,
            new { DatabaseName = databaseName, TableName = tableName, IndexName = indexName },
            cancellationToken: cancellationToken));

        if (exists == 0)
        {
            await connection.ExecuteAsync(new CommandDefinition(createSql, cancellationToken: cancellationToken));
        }
    }

    private static async Task EnsureForeignKeyAsync(System.Data.IDbConnection connection, string databaseName, string tableName, string constraintName, string createSql, CancellationToken cancellationToken)
    {
        const string existsSql = @"
            SELECT COUNT(*)
            FROM information_schema.REFERENTIAL_CONSTRAINTS
            WHERE CONSTRAINT_SCHEMA = @DatabaseName
              AND TABLE_NAME = @TableName
              AND CONSTRAINT_NAME = @ConstraintName;";

        var exists = await connection.ExecuteScalarAsync<int>(new CommandDefinition(
            existsSql,
            new { DatabaseName = databaseName, TableName = tableName, ConstraintName = constraintName },
            cancellationToken: cancellationToken));

        if (exists == 0)
        {
            await connection.ExecuteAsync(new CommandDefinition(createSql, cancellationToken: cancellationToken));
        }
    }

    private sealed class SeedUser
    {
        public int Id { get; set; }
        public string FullName { get; set; } = string.Empty;
    }

    private sealed class SeedProduct
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
    }

    private sealed class SeedReviewPair
    {
        public int UserId { get; set; }
        public int ProductId { get; set; }
    }

    private sealed class BackfillProductRow
    {
        public int ProductId { get; set; }
        public int? CategoryId { get; set; }
        public string CategoryName { get; set; } = string.Empty;
    }

    private sealed class SupplierLookupRow
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
    }
}
