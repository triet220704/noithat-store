using Microsoft.AspNetCore.Mvc;
using NoiThatStore.Api.Data;
using System.Data.Common;

namespace NoiThatStore.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class HealthController(IDbConnectionFactory dbConnectionFactory) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get(CancellationToken cancellationToken)
    {
        await using var connection = (DbConnection)dbConnectionFactory.CreateConnection();
        await connection.OpenAsync(cancellationToken);
        return Ok(new { status = "ok", database = "connected" });
    }
}
