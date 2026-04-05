namespace NoiThatStore.Api.Models;

public sealed class AuthResponse
{
    public string AccessToken { get; set; } = string.Empty;
    public UserResponse User { get; set; } = new();
}
