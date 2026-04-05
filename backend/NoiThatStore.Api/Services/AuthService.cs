using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using NoiThatStore.Api.Models;
using NoiThatStore.Api.Repositories;

namespace NoiThatStore.Api.Services;

public sealed class AuthService(IUserRepository userRepository, IConfiguration configuration) : IAuthService
{
    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken = default)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(request.FullName) || string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(request.Password))
        {
            throw new InvalidOperationException("Vui lòng nhập đầy đủ họ tên, email và mật khẩu.");
        }

        var existingUser = await userRepository.GetByEmailAsync(email, cancellationToken);
        if (existingUser is not null)
        {
            throw new InvalidOperationException("Email này đã được đăng ký.");
        }

        var user = new AppUser
        {
            FullName = request.FullName.Trim(),
            Email = email,
            Phone = request.Phone?.Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Role = "user",
            IsBlocked = false,
            CreatedAt = DateTime.UtcNow
        };

        user.Id = await userRepository.CreateAsync(user, cancellationToken);
        return BuildAuthResponse(user);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await userRepository.GetByEmailAsync(email, cancellationToken);
        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            throw new InvalidOperationException("Email hoặc mật khẩu không đúng.");
        }

        var isConfiguredDefaultAdmin = IsConfiguredDefaultAdmin(email);

        if (isConfiguredDefaultAdmin)
        {
            if (!string.Equals(user.Role, "admin", StringComparison.OrdinalIgnoreCase))
            {
                await userRepository.SetRoleAsync(user.Id, "admin", cancellationToken);
                user.Role = "admin";
            }

            if (user.IsBlocked)
            {
                await userRepository.SetBlockedAsync(user.Id, false, cancellationToken);
                user.IsBlocked = false;
            }
        }

        if (user.IsBlocked)
        {
            throw new InvalidOperationException("Tài khoản này đã bị khóa.");
        }

        return BuildAuthResponse(user);
    }

    public async Task ForgotPasswordAsync(ForgotPasswordRequest request, CancellationToken cancellationToken = default)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var phone = NormalizePhone(request.Phone);
        var newPassword = request.NewPassword?.Trim() ?? string.Empty;

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(phone) || string.IsNullOrWhiteSpace(newPassword))
        {
            throw new InvalidOperationException("Vui lòng nhập email, số điện thoại và mật khẩu mới.");
        }

        if (newPassword.Length < 6)
        {
            throw new InvalidOperationException("Mật khẩu mới phải có ít nhất 6 ký tự.");
        }

        var user = await userRepository.GetByEmailAsync(email, cancellationToken);
        if (user is null)
        {
            throw new InvalidOperationException("Không tìm thấy tài khoản.");
        }

        if (NormalizePhone(user.Phone) != phone)
        {
            throw new InvalidOperationException("Email và số điện thoại không khớp.");
        }

        var updated = await userRepository.SetPasswordHashAsync(
            user.Id,
            BCrypt.Net.BCrypt.HashPassword(newPassword),
            cancellationToken);

        if (!updated)
        {
            throw new InvalidOperationException("Không thể đặt lại mật khẩu.");
        }
    }

    public async Task ChangePasswordAsync(int userId, ChangePasswordRequest request, CancellationToken cancellationToken = default)
    {
        var currentPassword = request.CurrentPassword?.Trim() ?? string.Empty;
        var newPassword = request.NewPassword?.Trim() ?? string.Empty;

        if (string.IsNullOrWhiteSpace(currentPassword) || string.IsNullOrWhiteSpace(newPassword))
        {
            throw new InvalidOperationException("Vui lòng nhập mật khẩu hiện tại và mật khẩu mới.");
        }

        if (newPassword.Length < 6)
        {
            throw new InvalidOperationException("Mật khẩu mới phải có ít nhất 6 ký tự.");
        }

        var user = await userRepository.GetByIdAsync(userId, cancellationToken);
        if (user is null)
        {
            throw new InvalidOperationException("Không tìm thấy tài khoản.");
        }

        if (!BCrypt.Net.BCrypt.Verify(currentPassword, user.PasswordHash))
        {
            throw new InvalidOperationException("Mật khẩu hiện tại không đúng.");
        }

        if (BCrypt.Net.BCrypt.Verify(newPassword, user.PasswordHash))
        {
            throw new InvalidOperationException("Mật khẩu mới phải khác mật khẩu hiện tại.");
        }

        var updated = await userRepository.SetPasswordHashAsync(
            user.Id,
            BCrypt.Net.BCrypt.HashPassword(newPassword),
            cancellationToken);

        if (!updated)
        {
            throw new InvalidOperationException("Không thể đổi mật khẩu.");
        }
    }

    public async Task<UserResponse> UpdateProfileAsync(int userId, UpdateProfileRequest request, CancellationToken cancellationToken = default)
    {
        var fullName = request.FullName?.Trim() ?? string.Empty;
        var phone = request.Phone?.Trim();

        if (string.IsNullOrWhiteSpace(fullName))
        {
            throw new InvalidOperationException("Họ và tên không được để trống.");
        }

        var updated = await userRepository.UpdateProfileAsync(userId, fullName, phone, cancellationToken);
        if (!updated)
        {
            throw new InvalidOperationException("Không thể cập nhật thông tin tài khoản.");
        }

        var user = await userRepository.GetByIdAsync(userId, cancellationToken)
            ?? throw new InvalidOperationException("Không tìm thấy tài khoản.");

        return MapUser(user);
    }

    public async Task<UserResponse?> GetCurrentUserAsync(int userId, CancellationToken cancellationToken = default)
    {
        var user = await userRepository.GetByIdAsync(userId, cancellationToken);
        return user is null ? null : MapUser(user);
    }

    public async Task EnsureDefaultAdminAsync(CancellationToken cancellationToken = default)
    {
        var email = configuration["DefaultAdmin:Email"]?.Trim().ToLowerInvariant();
        var password = configuration["DefaultAdmin:Password"]?.Trim();
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            return;
        }

        var existing = await userRepository.GetByEmailAsync(email, cancellationToken);
        if (existing is not null)
        {
            if (!string.Equals(existing.Role, "admin", StringComparison.OrdinalIgnoreCase))
            {
                await userRepository.SetRoleAsync(existing.Id, "admin", cancellationToken);
            }

            if (existing.IsBlocked)
            {
                await userRepository.SetBlockedAsync(existing.Id, false, cancellationToken);
            }

            return;
        }

        await userRepository.CreateAsync(new AppUser
        {
            FullName = configuration["DefaultAdmin:FullName"]?.Trim() ?? "System Admin",
            Email = email,
            Phone = configuration["DefaultAdmin:Phone"]?.Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
            Role = "admin",
            IsBlocked = false,
            CreatedAt = DateTime.UtcNow
        }, cancellationToken);
    }

    private AuthResponse BuildAuthResponse(AppUser user)
    {
        return new AuthResponse
        {
            AccessToken = GenerateToken(user),
            User = MapUser(user)
        };
    }

    private UserResponse MapUser(AppUser user)
    {
        var normalizedRole = string.IsNullOrWhiteSpace(user.Role) ? "user" : user.Role.Trim().ToLowerInvariant();

        return new UserResponse
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Phone = user.Phone,
            Role = normalizedRole,
            IsBlocked = user.IsBlocked,
            CreatedAt = user.CreatedAt
        };
    }

    private string GenerateToken(AppUser user)
    {
        var jwtKey = configuration["Jwt:Key"] ?? throw new InvalidOperationException("Thiếu cấu hình Jwt:Key.");
        var issuer = configuration["Jwt:Issuer"] ?? "NoiThatStore.Api";
        var audience = configuration["Jwt:Audience"] ?? "NoiThatStore.Frontend";
        var expiresHours = int.TryParse(configuration["Jwt:ExpiresHours"], out var parsedHours) ? parsedHours : 12;
        var normalizedRole = string.IsNullOrWhiteSpace(user.Role) ? "user" : user.Role.Trim().ToLowerInvariant();

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Name, user.FullName),
            new(ClaimTypes.Email, user.Email),
            new(ClaimTypes.Role, normalizedRole)
        };

        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer,
            audience,
            claims,
            expires: DateTime.UtcNow.AddHours(expiresHours),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private bool IsConfiguredDefaultAdmin(string normalizedEmail)
    {
        var configuredEmail = configuration["DefaultAdmin:Email"]?.Trim().ToLowerInvariant();
        return !string.IsNullOrWhiteSpace(configuredEmail)
            && string.Equals(configuredEmail, normalizedEmail, StringComparison.Ordinal);
    }

    private static string NormalizePhone(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return string.Empty;
        }

        return new string(value.Where(char.IsDigit).ToArray());
    }
}
