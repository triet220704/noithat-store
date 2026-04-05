namespace NoiThatStore.Api.Models;

public sealed class ChatAdviceRequest
{
    public string Message { get; set; } = string.Empty;
    public List<ChatHistoryMessage> History { get; set; } = [];
    public List<ChatProductContext> ProductCatalog { get; set; } = [];
}

public sealed class ChatHistoryMessage
{
    public string Role { get; set; } = "user";
    public string Text { get; set; } = string.Empty;
}

public sealed class ChatProductContext
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string CategoryName { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public int Stock { get; set; }
    public string? Material { get; set; }
    public string? Color { get; set; }
    public string? Description { get; set; }
}