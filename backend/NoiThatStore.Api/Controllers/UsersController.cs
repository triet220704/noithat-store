using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NoiThatStore.Api.Models;
using NoiThatStore.Api.Services;

namespace NoiThatStore.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "admin")]
public sealed class UsersController(IUserService userService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetUsers(CancellationToken cancellationToken)
    {
        return Ok(await userService.GetUsersAsync(cancellationToken));
    }

    [HttpPut("{userId:int}/blocked")]
    public async Task<IActionResult> SetBlocked(int userId, [FromBody] SetUserBlockedRequest request, CancellationToken cancellationToken)
    {
        var success = await userService.SetBlockedAsync(userId, request.IsBlocked, cancellationToken);
        return success ? NoContent() : NotFound();
    }

    [HttpPut("{userId:int}/role")]
    public async Task<IActionResult> SetRole(int userId, [FromBody] SetUserRoleRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var success = await userService.SetRoleAsync(userId, request.Role, cancellationToken);
            return success ? NoContent() : NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
