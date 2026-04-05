using NoiThatStore.Api.Models;

namespace NoiThatStore.Api.Services;

public interface IUserService
{
    Task<IReadOnlyList<UserResponse>> GetUsersAsync(CancellationToken cancellationToken = default);
    Task<bool> SetBlockedAsync(int userId, bool isBlocked, CancellationToken cancellationToken = default);
    Task<bool> SetRoleAsync(int userId, string role, CancellationToken cancellationToken = default);
}
