using NoiThatStore.Api.Models;
using NoiThatStore.Api.Repositories;

namespace NoiThatStore.Api.Services;

public sealed class CategoryService(ICategoryRepository categoryRepository) : ICategoryService
{
    public Task<IReadOnlyList<Category>> GetCategoriesAsync(CancellationToken cancellationToken = default)
        => categoryRepository.GetAllAsync(cancellationToken);

    public Task<Category?> GetCategoryByIdAsync(int id, CancellationToken cancellationToken = default)
        => categoryRepository.GetByIdAsync(id, cancellationToken);

    public Task<int> CreateCategoryAsync(Category category, CancellationToken cancellationToken = default)
        => categoryRepository.CreateAsync(category, cancellationToken);

    public Task<bool> UpdateCategoryAsync(Category category, CancellationToken cancellationToken = default)
        => categoryRepository.UpdateAsync(category, cancellationToken);

    public Task<bool> DeleteCategoryAsync(int id, CancellationToken cancellationToken = default)
        => categoryRepository.DeleteAsync(id, cancellationToken);
}
