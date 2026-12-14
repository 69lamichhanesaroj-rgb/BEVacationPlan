using System.Net;
using System.Net.Http.Json;
using Service;

namespace Tests.Integration;

// Login, server side validation and who may call what
public class AuthTests : IDisposable
{
    private readonly ApiFactory api = new();

    public void Dispose() => api.Dispose();

    [Fact]
    public async Task Login_with_the_right_password_gives_a_token_and_the_role()
    {
        var response = await api.CreateClient().PostAsJsonAsync("/api/Auth/login",
            new LoginRequest("accountant@businessesbjerg.com", "accountant123"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var login = await response.Content.ReadFromJsonAsync<LoginResponse>();
        Assert.False(string.IsNullOrEmpty(login!.Token));
        Assert.Equal("accountant", login.Role);
    }

    [Fact]
    public async Task Login_with_a_wrong_password_is_refused()
    {
        var response = await api.CreateClient().PostAsJsonAsync("/api/Auth/login",
            new LoginRequest("accountant@businessesbjerg.com", "wrong-password"));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Login_without_a_valid_email_is_a_bad_request()
    {
        var response = await api.CreateClient().PostAsJsonAsync("/api/Auth/login",
            new LoginRequest("not-an-email", "x"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Calls_without_a_token_are_unauthorized()
    {
        var response = await api.CreateClient().GetAsync("/api/HolidayRequest/mine");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("/api/Employee")]          // the list of employees is for accountant and admin
    [InlineData("/api/HolidayRequest")]    // all requests are for accountant and admin
    [InlineData("/api/ChangeLog")]         // the log is for the admin only
    public async Task Employee_cannot_open_accountant_or_admin_data(string url)
    {
        var employee = await api.Employee();

        var response = await employee.GetAsync(url);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Accountant_cannot_open_the_change_log()
    {
        var accountant = await api.Accountant();

        var response = await accountant.GetAsync("/api/ChangeLog");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Admin_can_open_the_change_log()
    {
        var owner = await api.Owner();

        var response = await owner.GetAsync("/api/ChangeLog");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
