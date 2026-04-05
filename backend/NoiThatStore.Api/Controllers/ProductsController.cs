using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NoiThatStore.Api.Models;
using NoiThatStore.Api.Services;
using System.Security.Claims;

namespace NoiThatStore.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class ProductsController(IProductService productService, IWebHostEnvironment environment) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet]
    public async Task<IActionResult> GetProducts(CancellationToken cancellationToken)
    {
        var products = await productService.GetProductsAsync(cancellationToken);
        return Ok(products);
    }

    [AllowAnonymous]
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetProductById(int id, CancellationToken cancellationToken)
    {
        var product = await productService.GetProductByIdAsync(id, cancellationToken);
        return product is null ? NotFound() : Ok(product);
    }

    [Authorize(Roles = "admin")]
    [HttpPost]
    public async Task<IActionResult> CreateProduct([FromBody] Product product, CancellationToken cancellationToken)
    {
        if (product is null)
            return BadRequest("Product data is required");

        var newId = await productService.CreateProductAsync(product, cancellationToken);
        product.Id = newId;

        return CreatedAtAction(nameof(GetProductById), new { id = newId }, product);
    }

    [Authorize(Roles = "admin")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateProduct(int id, [FromBody] Product product, CancellationToken cancellationToken)
    {
        if (product is null)
            return BadRequest("Product data is required");

        if (id != product.Id)
            return BadRequest("ID mismatch");

        var success = await productService.UpdateProductAsync(product, cancellationToken);
        return success ? Ok(product) : NotFound();
    }

    [Authorize(Roles = "admin")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteProduct(int id, CancellationToken cancellationToken)
    {
        var success = await productService.DeleteProductAsync(id, cancellationToken);
        return success ? NoContent() : NotFound();
    }

    [Authorize(Roles = "admin")]
    [HttpPost("{id:int}/stock-adjust")]
    public async Task<IActionResult> AdjustStock(int id, [FromBody] AdjustProductStockRequest request, CancellationToken cancellationToken)
    {
        if (request is null)
        {
            return BadRequest(new { message = "Dữ liệu điều chỉnh kho không hợp lệ." });
        }

        try
        {
            var actorIdRaw = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var actorName = User.FindFirstValue(ClaimTypes.Name) ?? "Admin";
            int? actorId = int.TryParse(actorIdRaw, out var parsedId) ? parsedId : null;

            var success = await productService.AdjustProductStockAsync(
                id,
                request.Delta,
                request.TargetStock,
                request.Reason ?? string.Empty,
                actorId,
                actorName,
                cancellationToken);

            if (!success)
            {
                return NotFound(new { message = "Không tìm thấy sản phẩm cần điều chỉnh tồn kho." });
            }

            var updatedProduct = await productService.GetProductByIdAsync(id, cancellationToken);
            return Ok(updatedProduct);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize(Roles = "admin")]
    [HttpGet("inventory-transactions")]
    public async Task<IActionResult> GetInventoryTransactions([FromQuery] int? productId, [FromQuery] int limit = 50, CancellationToken cancellationToken = default)
    {
        var transactions = await productService.GetInventoryTransactionsAsync(productId, limit, cancellationToken);
        return Ok(transactions);
    }

    [Authorize(Roles = "admin")]
    [HttpPost("upload-image")]
    public async Task<IActionResult> UploadImage(IFormFile file, CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
        {
            return BadRequest(new { message = "Image file is required." });
        }

        if (string.IsNullOrWhiteSpace(file.ContentType) || !file.ContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { message = "Only image files are allowed." });
        }

        var uploadsRoot = Path.Combine(environment.WebRootPath ?? Path.Combine(environment.ContentRootPath, "wwwroot"), "uploads", "products");
        Directory.CreateDirectory(uploadsRoot);

        var extension = Path.GetExtension(file.FileName);
        var fileName = $"{Guid.NewGuid():N}{extension}";
        var filePath = Path.Combine(uploadsRoot, fileName);

        await using (var stream = System.IO.File.Create(filePath))
        {
            await file.CopyToAsync(stream, cancellationToken);
        }

        var imageUrl = $"{Request.Scheme}://{Request.Host}/uploads/products/{fileName}";
        return Ok(new UploadProductImageResponse { ImageUrl = imageUrl });
    }
}
