using System.Net.Http.Json;
using System.Net;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Caching.Memory;
using NoiThatStore.Api.Models;

namespace NoiThatStore.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class ChatController(
    IHttpClientFactory httpClientFactory,
    IConfiguration configuration,
    ILogger<ChatController> logger,
    IMemoryCache memoryCache) : ControllerBase
{
    private static readonly object DailyQuotaLock = new();
    private static DateOnly DailyQuotaDate = DateOnly.FromDateTime(DateTime.UtcNow);
    private static int DailyQuotaCount;
    private static DateTime GeminiCooldownUntilUtc = DateTime.MinValue;

    [AllowAnonymous]
    [HttpPost("advice")]
    public async Task<IActionResult> GetAdvice([FromBody] ChatAdviceRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Message))
        {
            return BadRequest(new { message = "Message is required." });
        }

        var apiKey = configuration["Gemini:ApiKey"];
        if (string.IsNullOrWhiteSpace(apiKey))
        {
            apiKey = Environment.GetEnvironmentVariable("GEMINI_API_KEY");
        }

        if (string.IsNullOrWhiteSpace(apiKey))
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new { message = "Gemini API key is not configured." });
        }

        var nowUtc = DateTime.UtcNow;
        if (GeminiCooldownUntilUtc > nowUtc)
        {
            var retryAfterSeconds = Math.Max(1, (int)(GeminiCooldownUntilUtc - nowUtc).TotalSeconds);
            return StatusCode(StatusCodes.Status429TooManyRequests, new
            {
                message = "Gemini đang tạm quá tải, vui lòng thử lại sau.",
                retryAfterSeconds
            });
        }

        var maxRequestsPerMinutePerIp = configuration.GetValue<int?>("Gemini:Quota:MaxRequestsPerMinutePerIp") ?? 10;
        var maxRequestsPerDay = configuration.GetValue<int?>("Gemini:Quota:MaxRequestsPerDay") ?? 1200;
        var cooldownSecondsAfterLimit = configuration.GetValue<int?>("Gemini:Quota:CooldownSecondsAfterLimit") ?? 120;

        var ip = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var minuteQuotaKey = $"gemini:minute:{ip}:{DateTime.UtcNow:yyyyMMddHHmm}";
        var minuteCount = memoryCache.GetOrCreate(minuteQuotaKey, entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(1);
            return 0;
        });

        if (minuteCount >= maxRequestsPerMinutePerIp)
        {
            return StatusCode(StatusCodes.Status429TooManyRequests, new
            {
                message = "Bạn đang gửi quá nhanh, vui lòng thử lại sau 1 phút."
            });
        }

        memoryCache.Set(minuteQuotaKey, minuteCount + 1, TimeSpan.FromMinutes(1));

        lock (DailyQuotaLock)
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            if (DailyQuotaDate != today)
            {
                DailyQuotaDate = today;
                DailyQuotaCount = 0;
            }

            if (DailyQuotaCount >= maxRequestsPerDay)
            {
                return StatusCode(StatusCodes.Status429TooManyRequests, new
                {
                    message = "Hệ thống tư vấn AI đã đạt quota trong hôm nay, vui lòng thử lại sau."
                });
            }

            DailyQuotaCount += 1;
        }

        var model = configuration["Gemini:Model"] ?? "gemini-2.0-flash";
        var endpoint = $"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={Uri.EscapeDataString(apiKey)}";

        var cacheKey = BuildCacheKey(request);
        if (memoryCache.TryGetValue<string>(cacheKey, out var cachedReply) && !string.IsNullOrWhiteSpace(cachedReply))
        {
            return Ok(new ChatAdviceResponse { Reply = cachedReply });
        }

        var historyText = string.Join('\n', request.History
            .TakeLast(6)
            .Select(item => $"{(item.Role ?? "user").Trim()}: {(item.Text ?? string.Empty).Trim()}"));

        var catalogText = string.Join('\n', request.ProductCatalog
            .Where(item => item.Stock > 0)
            .Take(40)
            .Select(item =>
            {
                var description = string.IsNullOrWhiteSpace(item.Description) ? string.Empty : item.Description.Trim();
                if (description.Length > 90)
                {
                    description = description[..90] + "...";
                }

                var material = string.IsNullOrWhiteSpace(item.Material) ? "N/A" : item.Material.Trim();
                var color = string.IsNullOrWhiteSpace(item.Color) ? "N/A" : item.Color.Trim();
                return $"ID:{item.Id} | {item.Name} | Danh muc:{item.CategoryName} | Gia:{item.Price:N0} VND | Ton:{item.Stock} | Chat lieu:{material} | Mau:{color} | Mo ta:{description}";
            }));

        var promptBuilder = new StringBuilder();
        promptBuilder.AppendLine("Ban la tu van vien noi that cho website Noi That Store.");
        promptBuilder.AppendLine("Tra loi bang tieng Viet, ngan gon, than thien, de hieu.");
        promptBuilder.AppendLine("Chi goi y theo danh sach san pham duoc cung cap, khong tu tao san pham moi.");
        promptBuilder.AppendLine("Neu khach chua ro nhu cau, hay hoi lai 1-2 cau hoi de lam ro phong su dung, ngan sach, chat lieu.");
        promptBuilder.AppendLine();
        promptBuilder.AppendLine("Lich su hoi thoai gan day:");
        promptBuilder.AppendLine(string.IsNullOrWhiteSpace(historyText) ? "(khong co)" : historyText);
        promptBuilder.AppendLine();
        promptBuilder.AppendLine("Danh sach san pham hien co:");
        promptBuilder.AppendLine(string.IsNullOrWhiteSpace(catalogText) ? "(khong co du lieu san pham)" : catalogText);
        promptBuilder.AppendLine();
        promptBuilder.AppendLine($"Tin nhan moi cua khach: {request.Message.Trim()}");
        promptBuilder.AppendLine("Hay tra loi voi toi da 6 dong, khong dung markdown.");

        var payload = new
        {
            contents = new[]
            {
                new
                {
                    role = "user",
                    parts = new[] { new { text = promptBuilder.ToString() } }
                }
            },
            generationConfig = new
            {
                temperature = 0.6,
                topP = 0.9,
                maxOutputTokens = 420
            }
        };

        var httpClient = httpClientFactory.CreateClient();
        using var response = await SendGeminiWithRetryAsync(httpClient, endpoint, payload, cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            var errorBody = await response.Content.ReadAsStringAsync(cancellationToken);
            logger.LogWarning("Gemini call failed with status {StatusCode}. Body: {Body}", response.StatusCode, errorBody);

            var message = "Gemini service is unavailable.";
            var statusCode = StatusCodes.Status502BadGateway;

            if (response.StatusCode == HttpStatusCode.TooManyRequests)
            {
                GeminiCooldownUntilUtc = DateTime.UtcNow.AddSeconds(cooldownSecondsAfterLimit);
                statusCode = StatusCodes.Status429TooManyRequests;
                message = "Gemini quota exceeded. Please check billing/quota settings.";
            }
            else if (response.StatusCode == HttpStatusCode.Unauthorized || response.StatusCode == HttpStatusCode.Forbidden)
            {
                statusCode = StatusCodes.Status502BadGateway;
                message = "Gemini API key is invalid or not authorized.";
            }
            else if (response.StatusCode == HttpStatusCode.NotFound)
            {
                statusCode = StatusCodes.Status502BadGateway;
                message = "Gemini model is not available. Please update Gemini:Model.";
            }

            return StatusCode(statusCode, new { message });
        }

        await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
        using var document = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);
        var reply = ExtractReply(document.RootElement);

        if (string.IsNullOrWhiteSpace(reply))
        {
            logger.LogWarning("Gemini returned empty reply payload.");
            return StatusCode(StatusCodes.Status502BadGateway, new { message = "Gemini returned empty content." });
        }

        memoryCache.Set(cacheKey, reply.Trim(), TimeSpan.FromMinutes(2));

        return Ok(new ChatAdviceResponse { Reply = reply.Trim() });
    }

    private static string BuildCacheKey(ChatAdviceRequest request)
    {
        var history = string.Join('|', request.History.TakeLast(2).Select(item =>
            $"{item.Role?.Trim().ToLowerInvariant()}:{item.Text?.Trim().ToLowerInvariant()}"));

        var message = request.Message.Trim().ToLowerInvariant();
        var catalogSnapshot = string.Join('|', request.ProductCatalog
            .Where(item => item.Stock > 0)
            .Take(8)
            .Select(item => $"{item.Id}:{item.Price}:{item.Stock}"));

        return $"gemini:chat:{message}:{history}:{catalogSnapshot}";
    }

    private static async Task<HttpResponseMessage> SendGeminiWithRetryAsync(
        HttpClient httpClient,
        string endpoint,
        object payload,
        CancellationToken cancellationToken)
    {
        var delays = new[] { 600, 1200 };
        HttpResponseMessage? lastResponse = null;

        for (var attempt = 0; attempt <= delays.Length; attempt += 1)
        {
            lastResponse?.Dispose();
            lastResponse = await httpClient.PostAsJsonAsync(endpoint, payload, cancellationToken);

            if (lastResponse.IsSuccessStatusCode)
            {
                return lastResponse;
            }

            var shouldRetry =
                lastResponse.StatusCode == HttpStatusCode.TooManyRequests ||
                (int)lastResponse.StatusCode >= 500;

            if (!shouldRetry || attempt == delays.Length)
            {
                return lastResponse;
            }

            await Task.Delay(delays[attempt], cancellationToken);
        }

        return lastResponse ?? new HttpResponseMessage(HttpStatusCode.ServiceUnavailable);
    }

    private static string ExtractReply(JsonElement root)
    {
        if (!root.TryGetProperty("candidates", out var candidates) || candidates.ValueKind != JsonValueKind.Array)
        {
            return string.Empty;
        }

        foreach (var candidate in candidates.EnumerateArray())
        {
            if (!candidate.TryGetProperty("content", out var content) || content.ValueKind != JsonValueKind.Object)
            {
                continue;
            }

            if (!content.TryGetProperty("parts", out var parts) || parts.ValueKind != JsonValueKind.Array)
            {
                continue;
            }

            foreach (var part in parts.EnumerateArray())
            {
                if (part.TryGetProperty("text", out var text) && text.ValueKind == JsonValueKind.String)
                {
                    return text.GetString() ?? string.Empty;
                }
            }
        }

        return string.Empty;
    }
}