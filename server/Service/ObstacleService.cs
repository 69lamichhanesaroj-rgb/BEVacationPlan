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
public class ObstacleService(AppDataConnection db, LedgerService ledger, NonWorkingDayService nonWorkingDays,
    ChangeLogService changeLog)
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

        using var transaction = db.BeginTransaction();
        db.Insert(obstacle);
        Log(userId, obstacle, "reported");
        transaction.Commit();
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

    // The accountant says yes and the hours of the affected days come back to the same account.
    // In the ledger: the whole holiday is given back ("Restored", like a cancellation),
    // then booked again with only the days that were not affected ("Taken" with the obstacle's id).
    public void Approve(Guid accountantUserId, Guid obstacleId, string? note)
    {
        var obstacle = db.Obstacles.SingleOrDefault(o => o.Id == obstacleId)
                       ?? throw new KeyNotFoundException("Obstacle not found.");

        if (obstacle.Status != HolidayRequestStatuses.Pending)
            throw new InvalidOperationException(
                $"Only pending obstacles can be approved. This one is {obstacle.Status.ToLowerInvariant()}.");

        var holiday = db.HolidayRequests.Single(r => r.Id == obstacle.HolidayRequestId);
        if (holiday.Status != HolidayRequestStatuses.Approved)
            throw new InvalidOperationException(
                $"The holiday is no longer approved, it is {holiday.Status.ToLowerInvariant()}. Reject the obstacle instead.");

        // The entry that approving the holiday wrote
        var taken = db.LedgerEntries.ToList()
                        .SingleOrDefault(e => e.RequestId == holiday.Id && e.EntryType == LedgerEntryTypes.Taken)
                    ?? throw new InvalidOperationException("The ledger entry for this holiday was not found.");

        var stillTaken = Math.Max(0, -taken.Hundredths - obstacle.Hundredths); // hours of the days that were not affected

        using var transaction = db.BeginTransaction();

        db.Insert(new LedgerEntry
        {
            EmployeeId = holiday.EmployeeId,
            Account = taken.Account,
            EntryType = LedgerEntryTypes.Restored,
            EntryDate = taken.EntryDate,
            Hundredths = -taken.Hundredths,         // positive: the whole holiday comes back
            RequestId = holiday.Id,
            Note = $"Obstacle ({obstacle.Type}) {obstacle.FromDate:yyyy-MM-dd} to {obstacle.ToDate:yyyy-MM-dd}",
            CreatedByUserId = accountantUserId,
            CreatedAtUtc = DateTime.UtcNow
        });

        if (stillTaken > 0)
        {
            db.Insert(new LedgerEntry
            {
                EmployeeId = holiday.EmployeeId,
                Account = taken.Account,
                EntryType = LedgerEntryTypes.Taken,
                EntryDate = taken.EntryDate,
                Hundredths = -stillTaken,            // negative: only the days that were not affected
                RequestId = obstacle.Id,             // the obstacle's id, the holiday's id is already used by the first "Taken"
                Note = $"Holiday {holiday.StartDate:yyyy-MM-dd} to {holiday.EndDate:yyyy-MM-dd} without the obstacle days",
                CreatedByUserId = accountantUserId,
                CreatedAtUtc = DateTime.UtcNow
            });
        }

        holiday.Hundredths = stillTaken;             // what the holiday really cost in the end
        db.Update(holiday);

        obstacle.Status = HolidayRequestStatuses.Approved;
        obstacle.DecidedByUserId = accountantUserId;
        obstacle.DecidedAtUtc = DateTime.UtcNow;
        obstacle.DecisionNote = CleanNote(note);
        db.Update(obstacle);
        Log(accountantUserId, obstacle, "approved");

        transaction.Commit();
    }

    public void Reject(Guid accountantUserId, Guid obstacleId, string? note)
    {
        if (string.IsNullOrWhiteSpace(note))
            throw new ArgumentException("A reason is required when rejecting an obstacle.");

        var obstacle = db.Obstacles.SingleOrDefault(o => o.Id == obstacleId)
                       ?? throw new KeyNotFoundException("Obstacle not found.");

        if (obstacle.Status != HolidayRequestStatuses.Pending)
            throw new InvalidOperationException(
                $"Only pending obstacles can be rejected. This one is {obstacle.Status.ToLowerInvariant()}.");

        using var transaction = db.BeginTransaction();
        obstacle.Status = HolidayRequestStatuses.Rejected;
        obstacle.DecidedByUserId = accountantUserId;
        obstacle.DecidedAtUtc = DateTime.UtcNow;
        obstacle.DecisionNote = note.Trim();
        db.Update(obstacle);                         // the ledger is NOT touched
        Log(accountantUserId, obstacle, "rejected");
        transaction.Commit();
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

    private void Log(Guid byUserId, Obstacle obstacle, string what)
    {
        var name = db.Employees.Single(e => e.Id == obstacle.EmployeeId).FullName;
        changeLog.Add(byUserId,
            $"Obstacle of {name} ({obstacle.Type}, {obstacle.FromDate:yyyy-MM-dd} to {obstacle.ToDate:yyyy-MM-dd}): {what}");
    }

    private static string? CleanNote(string? note) =>
        string.IsNullOrWhiteSpace(note) ? null : note.Trim();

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
