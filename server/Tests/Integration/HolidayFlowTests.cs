using System.Net;
using System.Net.Http.Json;
using Service;

namespace Tests.Integration;

// The main flow: an employee asks for holiday, the accountant decides, and the balance follows.
public class HolidayFlowTests : IDisposable
{
    private readonly ApiFactory api = new();

    // The seeded employee works Mon-Thu 7.5 h and Friday 7 h, so a full week costs 37 h.
    private const decimal WeekHours = 37m;

    // A Monday a few weeks from now, so the dates are always in the future
    private static readonly DateOnly Monday = NextMonday().AddDays(21);
    private static readonly DateOnly Friday = Monday.AddDays(4);

    public void Dispose() => api.Dispose();

    private static DateOnly NextMonday()
    {
        var day = DateOnly.FromDateTime(DateTime.Today).AddDays(1);
        while (day.DayOfWeek != DayOfWeek.Monday)
            day = day.AddDays(1);
        return day;
    }

    private static async Task<Guid> Submit(HttpClient employee, DateOnly start, DateOnly end)
    {
        var response = await employee.PostAsJsonAsync("/api/HolidayRequest",
            new SubmitHolidayRequest(LedgerAccounts.Week15, start, end, null));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await response.Content.ReadFromJsonAsync<Guid>();
    }

    private static async Task<decimal> Available(HttpClient employee)
    {
        var balance = await employee.GetFromJsonAsync<BalanceDto>($"/api/Ledger/me/balance?date={Friday:yyyy-MM-dd}");
        return balance!.Accounts.Single(a => a.Account == LedgerAccounts.Week15).AvailableHours;
    }

    private static async Task<HolidayRequestDto> Find(HttpClient employee, Guid id)
    {
        var mine = await employee.GetFromJsonAsync<List<HolidayRequestDto>>("/api/HolidayRequest/mine");
        return mine!.Single(r => r.Id == id);
    }

    [Fact]
    public async Task Approved_holiday_takes_the_hours_from_the_balance()
    {
        var employee = await api.Employee();
        var accountant = await api.Accountant();
        var before = await Available(employee);

        var id = await Submit(employee, Monday, Friday);
        Assert.Equal(before, await Available(employee)); // pending costs nothing yet

        var approve = await accountant.PostAsJsonAsync($"/api/HolidayRequest/{id}/approve", new DecideRequest(null));

        Assert.Equal(HttpStatusCode.OK, approve.StatusCode);
        Assert.Equal("Approved", (await Find(employee, id)).Status);
        Assert.Equal(before - WeekHours, await Available(employee));
    }

    [Fact]
    public async Task Approving_twice_is_a_conflict()
    {
        var employee = await api.Employee();
        var accountant = await api.Accountant();
        var id = await Submit(employee, Monday, Friday);

        await accountant.PostAsJsonAsync($"/api/HolidayRequest/{id}/approve", new DecideRequest(null));
        var second = await accountant.PostAsJsonAsync($"/api/HolidayRequest/{id}/approve", new DecideRequest(null));

        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);
    }

    [Fact]
    public async Task End_date_before_start_date_is_a_bad_request()
    {
        var employee = await api.Employee();

        var response = await employee.PostAsJsonAsync("/api/HolidayRequest",
            new SubmitHolidayRequest(LedgerAccounts.Week15, Friday, Monday, null));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Overlapping_request_is_refused()
    {
        var employee = await api.Employee();
        await Submit(employee, Monday, Friday);

        var response = await employee.PostAsJsonAsync("/api/HolidayRequest",
            new SubmitHolidayRequest(LedgerAccounts.Week15, Monday.AddDays(2), Monday.AddDays(2), null));

        Assert.NotEqual(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Employee_cannot_approve_their_own_request()
    {
        var employee = await api.Employee();
        var id = await Submit(employee, Monday, Friday);

        var response = await employee.PostAsJsonAsync($"/api/HolidayRequest/{id}/approve", new DecideRequest(null));

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Approved_cancellation_gives_the_hours_back()
    {
        var employee = await api.Employee();
        var accountant = await api.Accountant();
        var before = await Available(employee);
        var id = await Submit(employee, Monday, Friday);
        await accountant.PostAsJsonAsync($"/api/HolidayRequest/{id}/approve", new DecideRequest(null));

        var cancel = await employee.PostAsJsonAsync($"/api/HolidayRequest/{id}/cancel-request",
            new CancellationReasonRequest("Plans changed"));
        Assert.Equal("CancellationRequested", (await Find(employee, id)).Status);
        await accountant.PostAsJsonAsync($"/api/HolidayRequest/{id}/approve-cancellation", new DecideRequest(null));

        Assert.Equal(HttpStatusCode.OK, cancel.StatusCode);
        Assert.Equal("Cancelled", (await Find(employee, id)).Status);
        Assert.Equal(before, await Available(employee));
    }

    [Fact]
    public async Task Approved_illness_gives_the_hours_of_those_days_back()
    {
        var employee = await api.Employee();
        var accountant = await api.Accountant();
        var before = await Available(employee);
        var id = await Submit(employee, Monday, Friday);
        await accountant.PostAsJsonAsync($"/api/HolidayRequest/{id}/approve", new DecideRequest(null));

        // ill on Monday and Tuesday: 2 x 7.5 h
        var report = await employee.PostAsJsonAsync("/api/Obstacle",
            new ReportObstacleRequest(id, "Illness", Monday, Monday.AddDays(1), "Doctor note 1"));
        var obstacleId = await report.Content.ReadFromJsonAsync<Guid>();
        var approve = await accountant.PostAsJsonAsync($"/api/Obstacle/{obstacleId}/approve", new DecideRequest(null));

        Assert.Equal(HttpStatusCode.OK, approve.StatusCode);
        Assert.Equal(before - WeekHours + 15m, await Available(employee));
        Assert.Equal(WeekHours - 15m, (await Find(employee, id)).Hours);
    }
}
