using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using TransitPlanner.API.Middleware;
using Xunit;

namespace TransitPlanner.Tests;

public class MiddlewareTests
{
    private static async Task<DefaultHttpContext> SendAsync(string method, string? configured, params string[] keys)
    {
        var configuration = new ConfigurationBuilder().AddInMemoryCollection().Build();
        configuration["AdminApiKey"] = configured;
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();
        context.Request.Method = method;
        foreach (var key in keys)
            context.Request.Headers.Append("X-API-Key", key);

        var guard = new ApiKeyMiddleware(ctx =>
        {
            ctx.Response.StatusCode = StatusCodes.Status204NoContent;
            return Task.CompletedTask;
        }, configuration);
        await new ErrorMiddleware(guard.InvokeAsync, NullLogger<ErrorMiddleware>.Instance).InvokeAsync(context);
        return context;
    }

    [Theory]
    [InlineData("GET")]
    [InlineData("OPTIONS")]
    public async Task PublicRequestsDoNotNeedAKey(string method)
    {
        var context = await SendAsync(method, null);
        Assert.Equal(204, context.Response.StatusCode);
    }

    [Theory]
    [InlineData("POST")]
    [InlineData("PUT")]
    [InlineData("DELETE")]
    [InlineData("PATCH")]
    [InlineData("post")]
    public async Task WriteRequiresExactlyOneMatchingKey(string method)
    {
        var key = Guid.NewGuid().ToString("N");
        Assert.Equal(401, (await SendAsync(method, key)).Response.StatusCode);
        Assert.Equal(401, (await SendAsync(method, null, key)).Response.StatusCode);
        Assert.Equal(401, (await SendAsync(method, key, key, key)).Response.StatusCode);
        Assert.Equal(401, (await SendAsync(method, key, key + "x")).Response.StatusCode);
        Assert.Equal(204, (await SendAsync(method, key, key)).Response.StatusCode);
    }

    [Fact]
    public async Task UnexpectedExceptionReturnsProblemWithoutInternalDetails()
    {
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();
        var errors = new ErrorMiddleware(_ => throw new InvalidOperationException("internal detail"),
            NullLogger<ErrorMiddleware>.Instance);

        await errors.InvokeAsync(context);

        Assert.Equal(500, context.Response.StatusCode);
        Assert.StartsWith("application/problem+json", context.Response.ContentType);
        context.Response.Body.Position = 0;
        using var json = await JsonDocument.ParseAsync(context.Response.Body);
        Assert.Equal(500, json.RootElement.GetProperty("status").GetInt32());
        Assert.DoesNotContain("internal detail", json.RootElement.GetRawText());
    }
}
