using System.Net;
using System.Net.Http.Json;
using Service;

namespace Tests.Integration;

// The admin changes schedules and employees, and every change is written to the log.
public class AdminTests : IDisposable
{
    private readonly ApiFactory api = new();

    public void Dispose() => api.Dispose();

    private static DateOnly NextMonday()
    {
        var day = DateOnly.FromDateTime(DateTime.Today).AddDays(1);
        while (day.DayOfWeek != DayOfWeek.Monday)
            day = day.AddDays(1);
        return day;
    }

    // Mon-Thu 08:00-12:00, Friday off
    private static List<WorkDayDto> ShortWeek() =>
    [
        new(1, "08:00", "12:00"), new(2, "08:00", "12:00"), new(3, "08:00", "12:00"),
        new(4, "08:00", "12:00"), new(5, null, null),
    ];

    private static async Task<EmployeeDto> DemoEmployee(HttpClient owner)
    {
        var employees = await owner.GetFromJsonAsync<List<EmployeeDto>>("/api/Employee");
        return employees!.Single(e => e.FullName == "Demo Employee");
    }

    [Fact]
    public async Task New_schedule_version_is_kept_next_to_the_old_one_and_logged()
    {
        var owner = await api.Owner();
        var employee = await DemoEmployee(owner);
        var from = NextMonday();

        var response = await owner.PostAsJsonAsync($"/api/Employee/{employee.Id}/schedules",
            new AddScheduleRequest(from, ShortWeek()));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var schedules = await owner.GetFromJsonAsync<List<WorkScheduleDto>>("/api/Employee/schedules");
        var versions = schedules!.Where(s => s.EmployeeId == employee.Id).ToList();
        Assert.Equal(2, versions.Count);
        Assert.Equal(from, versions.Last().ValidFrom);

        var log = await owner.GetFromJsonAsync<List<ChangeLogEntryDto>>("/api/ChangeLog");
        Assert.Contains(log!, e => e.Text.Contains("New work schedule") && e.By == "owner@businessesbjerg.com");
    }

    [Fact]
    public async Task Schedule_that_does_not_start_on_a_Monday_is_refused()
    {
        var owner = await api.Owner();
        var employee = await DemoEmployee(owner);

        var response = await owner.PostAsJsonAsync($"/api/Employee/{employee.Id}/schedules",
            new AddScheduleRequest(NextMonday().AddDays(2), ShortWeek()));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Editing_an_employee_changes_the_name_and_is_logged()
    {
        var owner = await api.Owner();
        var employee = await DemoEmployee(owner);

        var response = await owner.PutAsJsonAsync($"/api/Employee/{employee.Id}",
            new UpdateEmployeeRequest("Demo Employee Jensen", employee.Email));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var employees = await owner.GetFromJsonAsync<List<EmployeeDto>>("/api/Employee");
        Assert.Contains(employees!, e => e.FullName == "Demo Employee Jensen");
        var log = await owner.GetFromJsonAsync<List<ChangeLogEntryDto>>("/api/ChangeLog");
        Assert.Contains(log!, e => e.Text.Contains("Demo Employee Jensen"));
    }

    [Fact]
    public async Task Email_already_used_by_another_login_is_a_conflict()
    {
        var owner = await api.Owner();
        var employee = await DemoEmployee(owner);

        var response = await owner.PutAsJsonAsync($"/api/Employee/{employee.Id}",
            new UpdateEmployeeRequest("Demo Employee", "accountant@businessesbjerg.com"));

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }
}
