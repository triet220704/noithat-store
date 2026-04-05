using Dapper;
using NoiThatStore.Api.Data;
using NoiThatStore.Api.Models;

namespace NoiThatStore.Api.Repositories;

public sealed class UserRepository(IDbConnectionFactory dbConnectionFactory) : IUserRepository
{
    public async Task<IReadOnlyList<AppUser>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                user_id AS Id,
                full_name AS FullName,
                email AS Email,
                phone AS Phone,
                password_hash AS PasswordHash,
                role AS Role,
                is_blocked AS IsBlocked,
                created_at AS CreatedAt
            FROM users
            ORDER BY user_id DESC;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, cancellationToken: cancellationToken);
        var rows = await connection.QueryAsync<AppUser>(command);
        return rows.ToList();
    }

    public async Task<AppUser?> GetByIdAsync(int userId, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                user_id AS Id,
                full_name AS FullName,
                email AS Email,
                phone AS Phone,
                password_hash AS PasswordHash,
                role AS Role,
                is_blocked AS IsBlocked,
                created_at AS CreatedAt
            FROM users
            WHERE user_id = @UserId
            LIMIT 1;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { UserId = userId }, cancellationToken: cancellationToken);
        return await connection.QueryFirstOrDefaultAsync<AppUser>(command);
    }

    public async Task<AppUser?> GetByEmailAsync(string email, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            SELECT
                user_id AS Id,
                full_name AS FullName,
                email AS Email,
                phone AS Phone,
                password_hash AS PasswordHash,
                role AS Role,
                is_blocked AS IsBlocked,
                created_at AS CreatedAt
            FROM users
            WHERE LOWER(email) = LOWER(@Email)
            LIMIT 1;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { Email = email }, cancellationToken: cancellationToken);
        return await connection.QueryFirstOrDefaultAsync<AppUser>(command);
    }

    public async Task<int> CreateAsync(AppUser user, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            INSERT INTO users (full_name, email, phone, password_hash, role, is_blocked, created_at)
            VALUES (@FullName, @Email, @Phone, @PasswordHash, @Role, @IsBlocked, @CreatedAt);
            SELECT LAST_INSERT_ID();";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new
        {
            user.FullName,
            user.Email,
            user.Phone,
            user.PasswordHash,
            user.Role,
            user.IsBlocked,
            CreatedAt = user.CreatedAt == default ? DateTime.UtcNow : user.CreatedAt
        }, cancellationToken: cancellationToken);

        return await connection.ExecuteScalarAsync<int>(command);
    }

    public async Task<bool> UpdateProfileAsync(int userId, string fullName, string? phone, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            UPDATE users
            SET full_name = @FullName,
                phone = @Phone
            WHERE user_id = @UserId;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new
        {
            UserId = userId,
            FullName = fullName,
            Phone = string.IsNullOrWhiteSpace(phone) ? null : phone.Trim()
        }, cancellationToken: cancellationToken);
        var rows = await connection.ExecuteAsync(command);
        return rows > 0;
    }

    public async Task<bool> SetPasswordHashAsync(int userId, string passwordHash, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            UPDATE users
            SET password_hash = @PasswordHash
            WHERE user_id = @UserId;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { UserId = userId, PasswordHash = passwordHash }, cancellationToken: cancellationToken);
        var rows = await connection.ExecuteAsync(command);
        return rows > 0;
    }

    public async Task<bool> SetBlockedAsync(int userId, bool isBlocked, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            UPDATE users
            SET is_blocked = @IsBlocked
            WHERE user_id = @UserId;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { UserId = userId, IsBlocked = isBlocked }, cancellationToken: cancellationToken);
        var rows = await connection.ExecuteAsync(command);
        return rows > 0;
    }

    public async Task<bool> SetRoleAsync(int userId, string role, CancellationToken cancellationToken = default)
    {
        const string sql = @"
            UPDATE users
            SET role = @Role
            WHERE user_id = @UserId;";

        using var connection = dbConnectionFactory.CreateConnection();
        var command = new CommandDefinition(sql, new { UserId = userId, Role = role }, cancellationToken: cancellationToken);
        var rows = await connection.ExecuteAsync(command);
        return rows > 0;
    }
}
