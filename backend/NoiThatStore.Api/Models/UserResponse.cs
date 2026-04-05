namespace NoiThatStore.Api.Models;

public sealed class UserResponse
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string Role { get; set; } = "user";
    public bool IsBlocked { get; set; }
    public DateTime CreatedAt { get; set; }
}
