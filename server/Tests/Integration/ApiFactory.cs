using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Service;

namespace Tests.Integration;

// Starts the real API in memory, with its own empty SQLite database file.
// Program.cs creates the tables and seeds the demo users, rules and the demo employee.
public class ApiFactory : WebApplicationFactory<Program>
{
    private readonly string dbPath = Path.Combine(Path.GetTempPath(), $"holiday-test-{Guid.NewGuid()}.db");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ConnectionStrings:Default", $"Data Source={dbPath};Pooling=False");
        builder.UseSetting("Jwt:Key", "integration-test-key-that-is-at-least-32-characters");
    }

    // A client that is logged in as one of the seeded users
    public async Task<HttpClient> LoginAs(string email, string password)
    {
        var client = CreateClient();
        var response = await client.PostAsJsonAsync("/api/Auth/login", new LoginRequest(email, password));
        response.EnsureSuccessStatusCode();
        var login = await response.Content.ReadFromJsonAsync<LoginResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login!.Token);
        return client;
    }

    public Task<HttpClient> Employee() => LoginAs("employee@businessesbjerg.com", "employee123");
    public Task<HttpClient> Accountant() => LoginAs("accountant@businessesbjerg.com", "accountant123");
    public Task<HttpClient> Owner() => LoginAs("owner@businessesbjerg.com", "owner123");

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        try
        {
            File.Delete(dbPath);
            // With WAL mode (enabled in Program.cs) SQLite keeps two side files next to the database.
            File.Delete(dbPath + "-wal");
            File.Delete(dbPath + "-shm");
        }
        catch (IOException) { } // never let cleanup fail a test
    }
}
