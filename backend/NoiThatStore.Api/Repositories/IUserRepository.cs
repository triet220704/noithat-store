using NoiThatStore.Api.Models;

namespace NoiThatStore.Api.Repositories;

public interface IUserRepository
{
    Task<IReadOnlyList<AppUser>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<AppUser?> GetByIdAsync(int userId, CancellationToken cancellationToken = default);
    Task<AppUser?> GetByEmailAsync(string email, CancellationToken cancellationToken = default);
    Task<int> CreateAsync(AppUser user, CancellationToken cancellationToken = default);
    Task<bool> UpdateProfileAsync(int userId, string fullName, string? phone, CancellationToken cancellationToken = default);
    Task<bool> SetPasswordHashAsync(int userId, string passwordHash, CancellationToken cancellationToken = default);
    Task<bool> SetBlockedAsync(int userId, bool isBlocked, CancellationToken cancellationToken = default);
    Task<bool> SetRoleAsync(int userId, string role, CancellationToken cancellationToken = default);
}
