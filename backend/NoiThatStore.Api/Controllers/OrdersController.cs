using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NoiThatStore.Api.Models;
using NoiThatStore.Api.Services;

namespace NoiThatStore.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class OrdersController(IOrderService orderService) : ControllerBase
{
    [Authorize(Roles = "admin,staff")]
    [HttpGet]
    public async Task<IActionResult> GetOrders(CancellationToken cancellationToken)
    {
        var orders = await orderService.GetOrdersAsync(cancellationToken);
        return Ok(orders);
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> GetMyOrders(CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized();
        }

        var orders = await orderService.GetOrdersByUserAsync(userId, cancellationToken);
        return Ok(orders);
    }

    [AllowAnonymous]
    [HttpGet("{orderId:int}/tracking")]
    public async Task<IActionResult> GetOrderTracking(int orderId, [FromQuery] string? phone, CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        int? requesterUserId = int.TryParse(userIdClaim, out var parsedUserId) ? parsedUserId : null;
        var isAdmin = User.IsInRole("admin");

        var tracking = await orderService.GetOrderTrackingAsync(
            orderId,
            phone,
            requesterUserId,
            isAdmin,
            cancellationToken);

        return tracking is null ? NotFound() : Ok(tracking);
    }

    [AllowAnonymous]
    [HttpGet("{orderId:int}")]
    public async Task<IActionResult> GetOrderDetail(int orderId, [FromQuery] string? phone, CancellationToken cancellationToken)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        int? requesterUserId = int.TryParse(userIdClaim, out var parsedUserId) ? parsedUserId : null;
        var isAdmin = User.IsInRole("admin");

        var detail = await orderService.GetOrderDetailAsync(orderId, requesterUserId, isAdmin, phone, cancellationToken);
        return detail is null ? NotFound() : Ok(detail);
    }

    [AllowAnonymous]
    [HttpPost("cart/preview")]
    public async Task<IActionResult> PreviewCart([FromBody] CartPreviewRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var result = await orderService.PreviewCartAsync(request.Items, cancellationToken);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [AllowAnonymous]
    [HttpPost("checkout")]
    public async Task<IActionResult> Checkout([FromBody] CheckoutRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdClaim, out var userId))
            {
                request.UserId = userId;
            }

            var result = await orderService.CheckoutAsync(request, cancellationToken);
            return CreatedAtAction(nameof(GetOrderDetail), new { orderId = result.OrderId }, result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize(Roles = "admin,staff")]
    [HttpPut("{orderId:int}/status")]
    public async Task<IActionResult> UpdateOrderStatus(int orderId, [FromBody] UpdateOrderStatusRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var success = await orderService.UpdateOrderStatusAsync(orderId, request.Status, cancellationToken);
            return success ? NoContent() : NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize(Roles = "admin,staff")]
    [HttpPost("{orderId:int}/cancel")]
    public async Task<IActionResult> CancelOrder(int orderId, CancellationToken cancellationToken)
    {
        try
        {
            var success = await orderService.CancelOrderAsync(orderId, cancellationToken);
            return success ? NoContent() : NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
