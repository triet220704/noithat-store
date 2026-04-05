using NoiThatStore.Api.Models;
using NoiThatStore.Api.Repositories;

namespace NoiThatStore.Api.Services;

public sealed class UserService(IUserRepository userRepository) : IUserService
{
    public async Task<IReadOnlyList<UserResponse>> GetUsersAsync(CancellationToken cancellationToken = default)
    {
        var users = await userRepository.GetAllAsync(cancellationToken);
        return users.Select(user => new UserResponse
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Phone = user.Phone,
            Role = user.Role,
            IsBlocked = user.IsBlocked,
            CreatedAt = user.CreatedAt
        }).ToList();
    }

    public Task<bool> SetBlockedAsync(int userId, bool isBlocked, CancellationToken cancellationToken = default)
        => userRepository.SetBlockedAsync(userId, isBlocked, cancellationToken);

    public Task<bool> SetRoleAsync(int userId, string role, CancellationToken cancellationToken = default)
    {
        var normalizedRole = role.Trim().ToLowerInvariant();
        if (normalizedRole is not ("admin" or "staff" or "user"))
        {
            throw new InvalidOperationException("Vai trò chỉ được phép là 'admin', 'staff' hoặc 'user'.");
        }

        return userRepository.SetRoleAsync(userId, normalizedRole, cancellationToken);
    }
}
