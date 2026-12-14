using System.Globalization;
using Infra;
using Infra.Entities;
using LinqToDB;
using Service.Security;

namespace Service;

public class EmployeeService(AppDataConnection db, UserService userService, ChangeLogService changeLog)
{
    public Guid CreateEmployee(CreateEmployeeRequest request, Guid actorUserId)
    {
        if (request.HireDate == default)  // default means missing
            throw new ArgumentException("Hire date must be provided.");   

        var schedule = ParseSchedule(request.Days); // check schedule and validate BEFORE touching the database

        using var transaction = db.BeginTransaction(); // transaction means all or nothing, if anything fails, the database is rolled back to its previous state.(like a bank transfer)

        var employeeRole = db.Roles.Single(r => r.RoleName == RoleNames.Employee); // check the role and throws exception if not found, which will roll back the transaction and return 500 Internal Server Error to the client.

        var userId = userService.CreateUser(request.Email, employeeRole.Id, request.Password, actorUserId); //create the login with hashed password and returns a new  user id

        // Create the EMPLOYEE PROFILE linked to that login (UserId).
        var employee = new Employee
        {
            UserId = userId,
            FullName = request.FullName.Trim(),
            HireDate = request.HireDate
        };
        db.Insert(employee);
        var employeeId = employee.Id;

        // The first schedule starts on the Monday of the week of the hire date, or on the hire date itself if it is a Monday.
        InsertSchedule(employeeId, MondayOnOrBefore(request.HireDate), schedule);

        changeLog.Add(actorUserId, $"Employee {employee.FullName} created, hired {request.HireDate:yyyy-MM-dd}");
        transaction.Commit();
        return employeeId;
    }

    // Admin changes the name or the email (the email is stored on the login).
    public void UpdateEmployee(Guid employeeId, UpdateEmployeeRequest request, Guid actorUserId)
    {
        var employee = db.Employees.SingleOrDefault(e => e.Id == employeeId)
                       ?? throw new KeyNotFoundException("Employee not found.");
        var user = db.Users.Single(u => u.Id == employee.UserId);

        var email = request.Email.Trim().ToLowerInvariant();
        if (db.Users.Any(u => u.Email == email && u.Id != user.Id))
            throw new InvalidOperationException("Email already exists.");

        using var transaction = db.BeginTransaction();

        var oldName = employee.FullName;
        employee.FullName = request.FullName.Trim();
        db.Update(employee);

        user.Email = email;
        db.Update(user);

        changeLog.Add(actorUserId, $"Employee {oldName} updated: name {employee.FullName}, email {email}");
        transaction.Commit();
    }

    // Every schedule version of every employee, oldest first, so the admin can see the whole history.
    public List<WorkScheduleDto> GetSchedules()
    {
        var rows = db.WorkScheduleDays.ToList();

        // One version = all rows of one employee with the same ValidFrom
        return rows
            .GroupBy(r => new { r.EmployeeId, r.ValidFrom })
            .OrderBy(g => g.Key.ValidFrom)
            .Select(g => new WorkScheduleDto(g.Key.EmployeeId, g.Key.ValidFrom, ToWorkDays(g.ToList())))
            .ToList();
    }

    // A new version of the schedule. The old versions stay, so earlier dates still use the old hours.
    public void AddSchedule(Guid employeeId, AddScheduleRequest request, Guid actorUserId)
    {
        var employee = db.Employees.SingleOrDefault(e => e.Id == employeeId)
                       ?? throw new KeyNotFoundException("Employee not found.");

        if (request.ValidFrom.DayOfWeek != DayOfWeek.Monday)
            throw new ArgumentException("A schedule must start on a Monday.");
        if (request.ValidFrom < MondayOnOrBefore(employee.HireDate))
            throw new ArgumentException("A schedule cannot start before the hire date.");
        if (db.WorkScheduleDays.Any(d => d.EmployeeId == employeeId && d.ValidFrom == request.ValidFrom))
            throw new InvalidOperationException("There is already a schedule starting on that date.");

        var schedule = ParseSchedule(request.Days);

        using var transaction = db.BeginTransaction();
        InsertSchedule(employeeId, request.ValidFrom, schedule);
        changeLog.Add(actorUserId, $"New work schedule for {employee.FullName} from {request.ValidFrom:yyyy-MM-dd}");
        transaction.Commit();
    }

    public List<EmployeeDto> GetEmployees()
    {
        var today = DateOnly.FromDateTime(DateTime.Today);
        // This builds a SQL JOIN: for every employee also fetch the login's email.
        var employees = (from e in db.Employees
                         join u in db.Users on e.UserId equals u.Id
                         select new { e.Id, e.UserId, u.Email, e.FullName, e.HireDate, e.EndDate }).ToList();

        // Schedules are tiny (5 rows per version), so we load them and do the date logic in C#.
        var schedulesByEmployee = db.WorkScheduleDays.ToList().ToLookup(x => x.EmployeeId);

       // Return a list of EmployeeDto, which includes the weekly hours calculated from the schedule.
        return employees
            .Select(e => new EmployeeDto(e.Id, e.UserId, e.Email, e.FullName, e.HireDate, e.EndDate,
                WeeklyHoursOn(schedulesByEmployee[e.Id].ToList(), today)))
            .ToList();
    }

    public void DeactivateEmployee(Guid employeeId, DateOnly endDate, Guid actorUserId)
    {
        // SingleOrDefault gives null when nothing is found.
        var employee = db.Employees.SingleOrDefault(e => e.Id == employeeId)
                       ?? throw new KeyNotFoundException("Employee not found.");        

        if (employee.EndDate is not null)      
            throw new InvalidOperationException("Employee is already deactivated.");
        if (endDate < employee.HireDate)
            throw new ArgumentException("End date cannot be before hire date.");       

        using var transaction = db.BeginTransaction();
        employee.EndDate = endDate;
        db.Update(employee);
        changeLog.Add(actorUserId, $"Employee {employee.FullName} deactivated, last day {endDate:yyyy-MM-dd}");
        transaction.Commit();
    }

    // Helper methods

    // One database row per working weekday. A day off gets no row at all.
    private void InsertSchedule(Guid employeeId, DateOnly validFrom, List<(int Weekday, int Start, int End)> schedule)
    {
        foreach (var day in schedule)
        {
            db.Insert(new WorkScheduleDay
            {
                EmployeeId = employeeId,
                ValidFrom = validFrom,
                Weekday = day.Weekday,
                StartMinutes = day.Start,
                EndMinutes = day.End
            });
        }
    }

    // The rows of one version back to Monday-Friday. A weekday without a row is a day off (From/To null).
    private static List<WorkDayDto> ToWorkDays(List<WorkScheduleDay> rows)
    {
        var days = new List<WorkDayDto>();
        for (var weekday = 1; weekday <= 5; weekday++)
        {
            var row = rows.FirstOrDefault(r => r.Weekday == weekday);
            if (row == null)
                days.Add(new WorkDayDto(weekday, null, null));
            else
                days.Add(new WorkDayDto(weekday, ToTime(row.StartMinutes), ToTime(row.EndMinutes)));
        }
        return days;
    }

    // Minutes since midnight to "HH:mm", e.g. 570 => "09:30"
    private static string ToTime(int minutes) => $"{minutes / 60:00}:{minutes % 60:00}";

    private static List<(int Weekday, int Start, int End)> ParseSchedule(List<WorkDayDto> days)   
    {
        var result = new List<(int Weekday, int Start, int End)>();
        var seen = new HashSet<int>(); // to check for duplicates,HashSet is a collection that contains no duplicate elements, and it provides fast lookup for checking if an element is already present in the set.

        foreach (var day in days)
        {
            if (day.Weekday < 1 || day.Weekday > 5)
                throw new ArgumentException("Weekday must be 1-5.");

            if (!seen.Add(day.Weekday))
                throw new ArgumentException($"Weekday is listed twice: {day.Weekday}");

            if (day.From is null && day.To is null)
            {
                continue; // day off
            }

            if (day.From is null || day.To is null)
                throw new ArgumentException($"Both From and To must be provided for weekday {day.Weekday}.");

            var start = ToMinutes(day.From);
            var end = ToMinutes(day.To);

            if (start >= end)
                throw new ArgumentException($"Weekday {day.Weekday}: To must be later than From.");
            result.Add((day.Weekday, start, end));
        }
        if (result.Count == 0)
            throw new ArgumentException("At least one workday must be provided.");
        return result;
    }

    // Converts "HH:mm" to minutes since midnight, e.g. "09:30" => 570
    // TryParseExact is used to parse the time string in a specific format, and it returns a boolean indicating whether the parsing was successful or not.
    // If the parsing fails, an ArgumentException is thrown with a message indicating the expected format.
    private static int ToMinutes(string text)
    {   
        if (!TimeOnly.TryParseExact(text, "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var time))
            throw new ArgumentException($"Invalid time format: {text}. Expected HH:mm.");
        return time.Hour * 60 + time.Minute;
    }

    private static DateOnly MondayOnOrBefore(DateOnly date)
    {
        // (n+6) % 7 means that Monday is 0, Tuesday is 1, Sunday is 6. So if today is Wednesday (3), then daysSinceMonday = (3+6)%7 = 2, and we subtract 2 days to get back to Monday.
        var daysSinceMonday = ((int)date.DayOfWeek + 6) % 7;
        return date.AddDays(-daysSinceMonday);   //  Subtract that many days to get back to Monday
    }

    public static decimal WeeklyHoursOn(List<WorkScheduleDay> rows, DateOnly date)
    {
        if (rows.Count == 0)
            return 0;

        // Find the most recent version of the schedule that is valid on or before the given date. If there is no such version, use the oldest version.
        var started = rows.Where(r => r.ValidFrom <= date).ToList();
        var version = started.Count > 0 ? started.Max(r => r.ValidFrom) : rows.Min(r => r.ValidFrom);

        // Sum the minutes for that version and convert to hours, rounded to 2 decimal places.
        var minutes = rows.Where(r => r.ValidFrom == version).Sum(r => r.EndMinutes - r.StartMinutes);
        return Math.Round(minutes / 60m, 2);
    }
    
    public static int WorkMinutesOn(List<WorkScheduleDay> rows, DateOnly date)
    {
        // Find the most recent version of the schedule that is valid on or before the given date. If there is no such version, use the oldest version.
        var started = rows.Where(r => r.ValidFrom <= date).ToList();
        if (started.Count == 0)
            return 0;
        var version = started.Max(r => r.ValidFrom); // choose the current schedule version.
        var weekday = ((int)date.DayOfWeek + 6) % 7 + 1; // .NET's DayOfWeek is Sunday = 0, Monday = 1 ... Saturday = 6
        
        var row = rows.FirstOrDefault(r => r.ValidFrom == version && r.Weekday == weekday);
        if (row == null)
            return 0; // no row means day off or weekend

        return row.EndMinutes - row.StartMinutes;
    }

}