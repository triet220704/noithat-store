using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NoiThatStore.Api.Models;
using NoiThatStore.Api.Services;
using System.Security.Claims;

namespace NoiThatStore.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "admin,staff")]
public sealed class InventoryController(IInventoryService inventoryService, IProductService productService) : ControllerBase
{
    [HttpGet("overview")]
    public async Task<IActionResult> GetOverview([FromQuery] int lowStockThreshold = 5, CancellationToken cancellationToken = default)
    {
        var data = await inventoryService.GetOverviewAsync(lowStockThreshold, cancellationToken);
        return Ok(data);
    }

    [HttpGet("product-status")]
    public async Task<IActionResult> GetProductStatus(CancellationToken cancellationToken = default)
    {
        var data = await inventoryService.GetProductStatusesAsync(cancellationToken);
        return Ok(data);
    }

    [HttpGet("alerts")]
    public async Task<IActionResult> GetAlerts([FromQuery] int lowStockThreshold = 5, CancellationToken cancellationToken = default)
    {
        var data = await inventoryService.GetAlertsAsync(lowStockThreshold, cancellationToken);
        return Ok(data);
    }

    [HttpPost("adjust")]
    public async Task<IActionResult> AdjustInventory([FromBody] AdjustInventoryRequest request, CancellationToken cancellationToken = default)
    {
        if (request is null || request.ProductId <= 0)
        {
            return BadRequest(new { message = "Dữ liệu điều chỉnh kho không hợp lệ." });
        }

        if (request.Delta == 0)
        {
            return BadRequest(new { message = "Số lượng thay đổi phải khác 0." });
        }

        var role = User.FindFirstValue(ClaimTypes.Role)?.Trim().ToLowerInvariant();
        var actorIdRaw = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var actorName = User.FindFirstValue(ClaimTypes.Name) ?? "Nhân viên kho";
        int? actorId = int.TryParse(actorIdRaw, out var parsedId) ? parsedId : null;

        try
        {
            var success = await productService.AdjustProductStockAsync(
                request.ProductId,
                request.Delta,
                null,
                request.Reason,
                actorId,
                actorName,
                cancellationToken);

            if (!success)
            {
                return NotFound(new { message = "Không tìm thấy sản phẩm để điều chỉnh kho." });
            }

            var adjustedProduct = await productService.GetProductByIdAsync(request.ProductId, cancellationToken);
            return Ok(new
            {
                product = adjustedProduct,
                adjustedByRole = role
            });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("transactions")]
    public async Task<IActionResult> GetTransactions([FromQuery] int? productId, [FromQuery] int limit = 50, CancellationToken cancellationToken = default)
    {
        var rows = await productService.GetInventoryTransactionsAsync(productId, limit, cancellationToken);
        return Ok(rows);
    }

    [HttpGet("suppliers")]
    public async Task<IActionResult> GetSuppliers(CancellationToken cancellationToken = default)
    {
        var rows = await inventoryService.GetSuppliersAsync(cancellationToken);
        return Ok(rows);
    }

    [HttpGet("suppliers/{id:int}")]
    public async Task<IActionResult> GetSupplier(int id, CancellationToken cancellationToken = default)
    {
        var supplier = await inventoryService.GetSupplierByIdAsync(id, cancellationToken);
        return supplier is null ? NotFound() : Ok(supplier);
    }

    [Authorize(Roles = "admin")]
    [HttpPost("suppliers")]
    public async Task<IActionResult> CreateSupplier([FromBody] Supplier supplier, CancellationToken cancellationToken = default)
    {
        try
        {
            var id = await inventoryService.CreateSupplierAsync(supplier, cancellationToken);
            supplier.Id = id;
            return CreatedAtAction(nameof(GetSupplier), new { id }, supplier);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize(Roles = "admin")]
    [HttpPut("suppliers/{id:int}")]
    public async Task<IActionResult> UpdateSupplier(int id, [FromBody] Supplier supplier, CancellationToken cancellationToken = default)
    {
        if (id != supplier.Id)
        {
            return BadRequest(new { message = "ID không khớp." });
        }

        try
        {
            var ok = await inventoryService.UpdateSupplierAsync(supplier, cancellationToken);
            return ok ? Ok(supplier) : NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize(Roles = "admin")]
    [HttpDelete("suppliers/{id:int}")]
    public async Task<IActionResult> DeleteSupplier(int id, CancellationToken cancellationToken = default)
    {
        var ok = await inventoryService.DeleteSupplierAsync(id, cancellationToken);
        return ok ? NoContent() : NotFound();
    }

    [HttpGet("receipts")]
    public async Task<IActionResult> GetReceipts(CancellationToken cancellationToken = default)
    {
        var rows = await inventoryService.GetReceiptsAsync(cancellationToken);
        return Ok(rows);
    }

    [HttpGet("receipts/{receiptId:int}/items")]
    public async Task<IActionResult> GetReceiptItems(int receiptId, CancellationToken cancellationToken = default)
    {
        var rows = await inventoryService.GetReceiptItemsAsync(receiptId, cancellationToken);
        return Ok(rows);
    }

    [HttpPost("receipts")]
    public async Task<IActionResult> CreateReceipt([FromBody] CreateStockReceiptRequest request, CancellationToken cancellationToken = default)
    {
        var actorIdRaw = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var actorName = User.FindFirstValue(ClaimTypes.Name) ?? "Nhân viên kho";
        int? actorId = int.TryParse(actorIdRaw, out var parsedId) ? parsedId : null;

        try
        {
            var receiptId = await inventoryService.CreateReceiptAsync(request, actorId, actorName, cancellationToken);
            return Ok(new { receiptId });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("receipts/{receiptId:int}/confirm")]
    public async Task<IActionResult> ConfirmReceipt(int receiptId, CancellationToken cancellationToken = default)
    {
        var actorIdRaw = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var actorName = User.FindFirstValue(ClaimTypes.Name) ?? "Nhân viên kho";
        int? actorId = int.TryParse(actorIdRaw, out var parsedId) ? parsedId : null;

        var ok = await inventoryService.ConfirmReceiptAsync(receiptId, actorId, actorName, cancellationToken);
        return ok ? Ok(new { message = "Đã xác nhận phiếu nhập." }) : NotFound(new { message = "Không tìm thấy phiếu nhập chờ xác nhận." });
    }

    [HttpGet("variants")]
    public async Task<IActionResult> GetVariants([FromQuery] int? productId, CancellationToken cancellationToken = default)
    {
        var rows = await inventoryService.GetVariantsAsync(productId, cancellationToken);
        return Ok(rows);
    }

    [Authorize(Roles = "admin")]
    [HttpPost("variants")]
    public async Task<IActionResult> CreateVariant([FromBody] ProductVariant variant, CancellationToken cancellationToken = default)
    {
        try
        {
            var id = await inventoryService.CreateVariantAsync(variant, cancellationToken);
            variant.Id = id;
            return Ok(variant);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize(Roles = "admin")]
    [HttpPut("variants/{id:int}")]
    public async Task<IActionResult> UpdateVariant(int id, [FromBody] ProductVariant variant, CancellationToken cancellationToken = default)
    {
        if (id != variant.Id)
        {
            return BadRequest(new { message = "ID không khớp." });
        }

        try
        {
            var ok = await inventoryService.UpdateVariantAsync(variant, cancellationToken);
            return ok ? Ok(variant) : NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [Authorize(Roles = "admin")]
    [HttpDelete("variants/{id:int}")]
    public async Task<IActionResult> DeleteVariant(int id, CancellationToken cancellationToken = default)
    {
        var ok = await inventoryService.DeleteVariantAsync(id, cancellationToken);
        return ok ? NoContent() : NotFound();
    }
}
