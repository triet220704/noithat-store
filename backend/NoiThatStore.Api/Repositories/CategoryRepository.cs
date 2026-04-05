using Dapper;
using NoiThatStore.Api.Data;
using NoiThatStore.Api.Models;

namespace NoiThatStore.Api.Repositories;

public sealed class CategoryRepository(IDbConnectionFactory dbConnectionFactory) : ICategoryRepository
{
    public async Task<IReadOnlyList<Category>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                category_id AS Id,
                category_name AS Name,
                description AS Description
            FROM categories
            ORDER BY category_name;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, cancellationToken: cancellationToken);
        var rows = await connection.QueryAsync<Category>(command);
        return rows.ToList();
    }

    public async Task<Category?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                category_id AS Id,
                category_name AS Name,
                description AS Description
            FROM categories
            WHERE category_id = @Id
            LIMIT 1;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { Id = id }, cancellationToken: cancellationToken);
        return await connection.QueryFirstOrDefaultAsync<Category>(command);
    }

    public async Task<int> CreateAsync(Category category, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            INSERT INTO categories (category_name, description)
            VALUES (@Name, @Description);
            SELECT LAST_INSERT_ID();";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new
        {
            category.Name,
            category.Description
        }, cancellationToken: cancellationToken);

        return await connection.ExecuteScalarAsync<int>(command);
    }

    public async Task<bool> UpdateAsync(Category category, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            UPDATE categories
            SET category_name = @Name,
                description = @Description
            WHERE category_id = @Id;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new
        {
            category.Id,
            category.Name,
            category.Description
        }, cancellationToken: cancellationToken);

        var rowsAffected = await connection.ExecuteAsync(command);
        return rowsAffected > 0;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        const string sql = "DELETE FROM categories WHERE category_id = @Id;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { Id = id }, cancellationToken: cancellationToken);

        var rowsAffected = await connection.ExecuteAsync(command);
        return rowsAffected > 0;
    }
}
