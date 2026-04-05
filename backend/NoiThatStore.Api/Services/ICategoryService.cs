using NoiThatStore.Api.Models;

namespace NoiThatStore.Api.Services;

public interface ICategoryService
{
    Task<IReadOnlyList<Category>> GetCategoriesAsync(CancellationToken cancellationToken = default);
    Task<Category?> GetCategoryByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<int> CreateCategoryAsync(Category category, CancellationToken cancellationToken = default);
    Task<bool> UpdateCategoryAsync(Category category, CancellationToken cancellationToken = default);
    Task<bool> DeleteCategoryAsync(int id, CancellationToken cancellationToken = default);
}
