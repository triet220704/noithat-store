using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NoiThatStore.Api.Models;
using NoiThatStore.Api.Services;

namespace NoiThatStore.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class CategoriesController(ICategoryService categoryService) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet]
    public async Task<IActionResult> GetCategories(CancellationToken cancellationToken)
    {
        var categories = await categoryService.GetCategoriesAsync(cancellationToken);
        return Ok(categories);
    }

    [AllowAnonymous]
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetCategoryById(int id, CancellationToken cancellationToken)
    {
        var category = await categoryService.GetCategoryByIdAsync(id, cancellationToken);
        return category is null ? NotFound() : Ok(category);
    }

    [Authorize(Roles = "admin")]
    [HttpPost]
    public async Task<IActionResult> CreateCategory([FromBody] Category category, CancellationToken cancellationToken)
    {
        if (category is null)
            return BadRequest("Category data is required");

        var newId = await categoryService.CreateCategoryAsync(category, cancellationToken);
        category.Id = newId;

        return CreatedAtAction(nameof(GetCategoryById), new { id = newId }, category);
    }

    [Authorize(Roles = "admin")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateCategory(int id, [FromBody] Category category, CancellationToken cancellationToken)
    {
        if (category is null)
            return BadRequest("Category data is required");

        if (id != category.Id)
            return BadRequest("ID mismatch");

        var success = await categoryService.UpdateCategoryAsync(category, cancellationToken);
        return success ? Ok(category) : NotFound();
    }

    [Authorize(Roles = "admin")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteCategory(int id, CancellationToken cancellationToken)
    {
        var success = await categoryService.DeleteCategoryAsync(id, cancellationToken);
        return success ? NoContent() : NotFound();
    }
}
