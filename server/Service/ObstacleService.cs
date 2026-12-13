using Infra;
using Infra.Entities;
using LinqToDB;

namespace Service;

public static class ObstacleTypes
{
    public const string Illness = "Illness";
    public const string ParentalLeave = "ParentalLeave";
    public const string Strike = "Strike";
    public const string Other = "Other";

    public static readonly string[] All = [Illness, ParentalLeave, Strike, Other];
}

// Holiday obstacles (05.11 §§ 19, 21): the employee reports them, the accountant decides.
public class ObstacleService(AppDataConnection db, LedgerService ledger, NonWorkingDayService nonWorkingDays)
{
    // Employee

    public Guid Report(Guid userId, ReportObstacleRequest request)
    {
        var employeeId = ledger.GetEmployeeIdForUser(userId);

        // nonsense input -> ArgumentException (400)
        if (!ObstacleTypes.All.Contains(request.Type))
            throw new ArgumentException($"Type must be one of: {string.Join(", ", ObstacleTypes.All)}.");
        if (request.ToDate < request.FromDate)
            throw new ArgumentException("The end date cannot be before the start date.");
        if (string.IsNullOrWhiteSpace(request.DocumentationReference))
            throw new ArgumentException("A reference to the documentation is required.");

        // Someone else's holiday looks exactly like "not found"
        var holiday = db.HolidayRequests.SingleOrDefault(r => r.Id == request.HolidayRequestId && r.EmployeeId == employeeId)
                      ?? throw new KeyNotFoundException("Holiday request not found.");

        // does it fit the data? -> InvalidOperationException (409)
        if (holiday.Status != HolidayRequestStatuses.Approved)
            throw new InvalidOperationException("An obstacle can only be reported on an approved holiday.");
        if (request.FromDate < holiday.StartDate || request.ToDate > holiday.EndDate)
            throw new InvalidOperationException(
                $"The dates must be inside the holiday ({holiday.StartDate:yyyy-MM-dd} to {holiday.EndDate:yyyy-MM-dd}).");

        // One obstacle per holiday keeps the ledger simple. A rejected one does not count.
        if (db.Obstacles.Any(o => o.HolidayRequestId == holiday.Id && o.Status != HolidayRequestStatuses.Rejected))
            throw new InvalidOperationException("An obstacle has already been reported for this holiday.");

        var hundredths = WorkHundredths(employeeId, request.FromDate, request.ToDate);
        if (hundredths == 0)
            throw new InvalidOperationException("Those dates have no working days, so there are no hours to give back.");

        var obstacle = new Obstacle
        {
            HolidayRequestId = holiday.Id,
            EmployeeId = employeeId,
            Type = request.Type,
            FromDate = request.FromDate,
            ToDate = request.ToDate,
            Hundredths = hundredths,
            DocumentationReference = request.DocumentationReference.Trim(),
            Status = HolidayRequestStatuses.Pending,
            CreatedAtUtc = DateTime.UtcNow
        };
        db.Insert(obstacle);
        return obstacle.Id;
    }

    public List<ObstacleDto> GetMine(Guid userId)
    {
        var employeeId = ledger.GetEmployeeIdForUser(userId);
        return ToDtos(db.Obstacles.Where(o => o.EmployeeId == employeeId).ToList());
    }

    // Accountant / System owner

    public List<ObstacleDto> GetAll()
    {
        return ToDtos(db.Obstacles.ToList());
    }

    // helper methods

    // The hours of the working days from - to, in hundredths. Weekends, public holidays and days off cost nothing.
    private int WorkHundredths(Guid employeeId, DateOnly from, DateOnly to)
    {
        var schedule = db.WorkScheduleDays.Where(d => d.EmployeeId == employeeId).ToList();
        var nonWorking = nonWorkingDays.GetRange(from, to).Select(d => d.Date).ToHashSet();

        var minutes = 0;
        for (var date = from; date <= to; date = date.AddDays(1))
        {
            if (date.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday || nonWorking.Contains(date))
                continue;
            minutes += EmployeeService.WorkMinutesOn(schedule, date);
        }

        return (int)Math.Round(minutes / 60m * 100, MidpointRounding.AwayFromZero);
    }

    private List<ObstacleDto> ToDtos(List<Obstacle> obstacles)
    {
        var names = db.Employees.ToList().ToDictionary(e => e.Id, e => e.FullName);

        return obstacles
            .OrderByDescending(o => o.CreatedAtUtc)
            .Select(o => new ObstacleDto(o.Id, o.HolidayRequestId, o.EmployeeId, names.GetValueOrDefault(o.EmployeeId, "?"),
                o.Type, o.FromDate, o.ToDate, o.Hundredths / 100m, o.DocumentationReference, o.Status,
                o.CreatedAtUtc, o.DecisionNote, o.DecidedAtUtc))
            .ToList();
    }
}
