using NoiThatStore.Api.Models;

namespace NoiThatStore.Api.Repositories;

public interface IInventoryRepository
{
    Task<InventoryOverviewResponse> GetOverviewAsync(int lowStockThreshold, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<InventoryProductStatus>> GetProductStatusesAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<InventoryAlert>> GetAlertsAsync(int lowStockThreshold, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Supplier>> GetSuppliersAsync(CancellationToken cancellationToken = default);
    Task<Supplier?> GetSupplierByIdAsync(int supplierId, CancellationToken cancellationToken = default);
    Task<int> CreateSupplierAsync(Supplier supplier, CancellationToken cancellationToken = default);
    Task<bool> UpdateSupplierAsync(Supplier supplier, CancellationToken cancellationToken = default);
    Task<bool> DeleteSupplierAsync(int supplierId, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<StockReceipt>> GetReceiptsAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<StockReceiptItem>> GetReceiptItemsAsync(int receiptId, CancellationToken cancellationToken = default);
    Task<int> CreateReceiptAsync(CreateStockReceiptRequest request, int? actorUserId, string actorName, CancellationToken cancellationToken = default);
    Task<bool> ConfirmReceiptAsync(int receiptId, int? actorUserId, string actorName, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<ProductVariant>> GetVariantsAsync(int? productId, CancellationToken cancellationToken = default);
    Task<int> CreateVariantAsync(ProductVariant variant, CancellationToken cancellationToken = default);
    Task<bool> UpdateVariantAsync(ProductVariant variant, CancellationToken cancellationToken = default);
    Task<bool> DeleteVariantAsync(int variantId, CancellationToken cancellationToken = default);
}
