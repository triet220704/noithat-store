using NoiThatStore.Api.Models;
using NoiThatStore.Api.Repositories;

namespace NoiThatStore.Api.Services;

public sealed class InventoryService(IInventoryRepository inventoryRepository) : IInventoryService
{
    public Task<InventoryOverviewResponse> GetOverviewAsync(int lowStockThreshold, CancellationToken cancellationToken = default)
        => inventoryRepository.GetOverviewAsync(Math.Max(1, lowStockThreshold), cancellationToken);

    public Task<IReadOnlyList<InventoryProductStatus>> GetProductStatusesAsync(CancellationToken cancellationToken = default)
        => inventoryRepository.GetProductStatusesAsync(cancellationToken);

    public Task<IReadOnlyList<InventoryAlert>> GetAlertsAsync(int lowStockThreshold, CancellationToken cancellationToken = default)
        => inventoryRepository.GetAlertsAsync(Math.Max(1, lowStockThreshold), cancellationToken);

    public Task<IReadOnlyList<Supplier>> GetSuppliersAsync(CancellationToken cancellationToken = default)
        => inventoryRepository.GetSuppliersAsync(cancellationToken);

    public Task<Supplier?> GetSupplierByIdAsync(int supplierId, CancellationToken cancellationToken = default)
        => inventoryRepository.GetSupplierByIdAsync(supplierId, cancellationToken);

    public Task<int> CreateSupplierAsync(Supplier supplier, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(supplier.Name))
        {
            throw new InvalidOperationException("Tên nhà cung cấp không được để trống.");
        }

        return inventoryRepository.CreateSupplierAsync(supplier, cancellationToken);
    }

    public Task<bool> UpdateSupplierAsync(Supplier supplier, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(supplier.Name))
        {
            throw new InvalidOperationException("Tên nhà cung cấp không được để trống.");
        }

        return inventoryRepository.UpdateSupplierAsync(supplier, cancellationToken);
    }

    public Task<bool> DeleteSupplierAsync(int supplierId, CancellationToken cancellationToken = default)
        => inventoryRepository.DeleteSupplierAsync(supplierId, cancellationToken);

    public Task<IReadOnlyList<StockReceipt>> GetReceiptsAsync(CancellationToken cancellationToken = default)
        => inventoryRepository.GetReceiptsAsync(cancellationToken);

    public Task<IReadOnlyList<StockReceiptItem>> GetReceiptItemsAsync(int receiptId, CancellationToken cancellationToken = default)
        => inventoryRepository.GetReceiptItemsAsync(receiptId, cancellationToken);

    public Task<int> CreateReceiptAsync(CreateStockReceiptRequest request, int? actorUserId, string actorName, CancellationToken cancellationToken = default)
    {
        if (request.SupplierId <= 0)
        {
            throw new InvalidOperationException("Vui lòng chọn nhà cung cấp.");
        }

        if (request.Items.Count == 0)
        {
            throw new InvalidOperationException("Phiếu nhập phải có ít nhất một sản phẩm.");
        }

        foreach (var item in request.Items)
        {
            if (item.ProductId <= 0 || item.Quantity <= 0)
            {
                throw new InvalidOperationException("Sản phẩm nhập kho không hợp lệ.");
            }

            if (item.UnitCost < 0)
            {
                throw new InvalidOperationException("Giá nhập không được nhỏ hơn 0.");
            }
        }

        return inventoryRepository.CreateReceiptAsync(request, actorUserId, actorName, cancellationToken);
    }

    public Task<bool> ConfirmReceiptAsync(int receiptId, int? actorUserId, string actorName, CancellationToken cancellationToken = default)
        => inventoryRepository.ConfirmReceiptAsync(receiptId, actorUserId, actorName, cancellationToken);

    public Task<IReadOnlyList<ProductVariant>> GetVariantsAsync(int? productId, CancellationToken cancellationToken = default)
        => inventoryRepository.GetVariantsAsync(productId, cancellationToken);

    public Task<int> CreateVariantAsync(ProductVariant variant, CancellationToken cancellationToken = default)
    {
        ValidateVariant(variant);
        return inventoryRepository.CreateVariantAsync(variant, cancellationToken);
    }

    public Task<bool> UpdateVariantAsync(ProductVariant variant, CancellationToken cancellationToken = default)
    {
        ValidateVariant(variant);
        return inventoryRepository.UpdateVariantAsync(variant, cancellationToken);
    }

    public Task<bool> DeleteVariantAsync(int variantId, CancellationToken cancellationToken = default)
        => inventoryRepository.DeleteVariantAsync(variantId, cancellationToken);

    private static void ValidateVariant(ProductVariant variant)
    {
        if (variant.ProductId <= 0)
        {
            throw new InvalidOperationException("Biến thể phải gắn với sản phẩm hợp lệ.");
        }

        if (string.IsNullOrWhiteSpace(variant.Sku))
        {
            throw new InvalidOperationException("SKU biến thể không được để trống.");
        }

        if (variant.SalePrice < 0 || variant.Stock < 0)
        {
            throw new InvalidOperationException("Giá bán và tồn kho biến thể phải lớn hơn hoặc bằng 0.");
        }
    }
}
