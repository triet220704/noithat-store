using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NoiThatStore.Api.Models;
using NoiThatStore.Api.Services;

namespace NoiThatStore.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class ReviewsController(IReviewService reviewService) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet("product/{productId:int}")]
    public async Task<IActionResult> GetProductReviews(int productId, CancellationToken cancellationToken)
    {
        return Ok(await reviewService.GetApprovedByProductIdAsync(productId, cancellationToken));
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> GetMyReviews(CancellationToken cancellationToken)
    {
        if (!TryGetCurrentUser(out var userId, out _))
        {
            return Unauthorized();
        }

        return Ok(await reviewService.GetByUserIdAsync(userId, cancellationToken));
    }

    [Authorize(Roles = "admin,staff")]
    [HttpGet]
    public async Task<IActionResult> GetAllReviews(CancellationToken cancellationToken)
    {
        return Ok(await reviewService.GetAllAsync(cancellationToken));
    }

    [Authorize]
    [HttpPost]
    public async Task<IActionResult> CreateReview([FromBody] CreateReviewRequest request, CancellationToken cancellationToken)
    {
        if (!TryGetCurrentUser(out var userId, out var userName))
        {
            return Unauthorized();
        }

        try
        {
            var review = await reviewService.CreateAsync(userId, userName, request, cancellationToken);
            return Ok(review);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize(Roles = "admin,staff")]
    [HttpPut("{reviewId:int}/status")]
    public async Task<IActionResult> UpdateReviewStatus(int reviewId, [FromBody] UpdateReviewStatusRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var success = await reviewService.UpdateStatusAsync(reviewId, request.Status, cancellationToken);
            return success ? NoContent() : NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize(Roles = "admin,staff")]
    [HttpDelete("{reviewId:int}")]
    public async Task<IActionResult> DeleteReview(int reviewId, CancellationToken cancellationToken)
    {
        var success = await reviewService.DeleteAsync(reviewId, cancellationToken);
        return success ? NoContent() : NotFound();
    }

    private bool TryGetCurrentUser(out int userId, out string userName)
    {
        userName = User.FindFirstValue(ClaimTypes.Name) ?? "Khách hàng";
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(userIdClaim, out userId);
    }
}
