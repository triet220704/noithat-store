namespace NoiThatStore.Api.Models;

public sealed class ForgotPasswordRequest
{
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string NewPassword { get; set; } = string.Empty;
}
