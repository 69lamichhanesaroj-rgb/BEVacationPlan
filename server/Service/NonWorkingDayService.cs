using Infra;
using Infra.Entities;
using LinqToDB;

namespace Service;

public static class NonWorkingDayKinds
{
    public const string PublicHoliday = "PublicHoliday";
    public const string CompanyDay = "CompanyDay";
}

public class NonWorkingDayService(AppDataConnection db, PublicHolidayClient calendar, ChangeLogService changeLog)
{

    public List<NonWorkingDayDto> GetRange(DateOnly from, DateOnly to)
    {
        if (to < from)
            throw new ArgumentException("'to'" +
                                        " cannot be before 'from'.");

        return db.NonWorkingDays.ToList()
            .Where(d => d.Date >= from && d.Date <= to)
            .OrderBy(d => d.Date)
            .Select(ToDto).ToList();
    }

    //the dates in a period that never count as holiday days
    public HashSet<DateOnly> GetDates(DateOnly from, DateOnly to) =>
        GetRange(from, to).Select(d => d.Date).ToHashSet();
    
    // public holidays are fetched from the Nager.Date API, and stored in our database.
    // This method is called once a year
    public async Task<List<NonWorkingDayDto>> ImportPublicHolidaysAsync(int year, Guid actorUserId)
    {
        if(year<2020 || year > DateTime.Today.Year + 2) //Years before 2020 are before the new Holiday Act, and a year far in the future isn’t useful.
            throw new ArgumentException("Invalid year. Please specify a year between 2020 and " + (DateTime.Today.Year + 2));
        
        // one import per year, A saved year is never overwritten, it is a record,like a ledger.
        if (db.NonWorkingDays.ToList().Any(d => d.Kind == NonWorkingDayKinds.PublicHoliday && d.Date.Year == year))
            throw new InvalidOperationException($"Public holidays for {year} have already been imported.");
        
        // fetch the public holidays from the Nager.Date API
        var fromApi = await calendar.GetPublicHolidaysAsync(year);
        
        var wanted = fromApi.Where(h => h.Global) //h.Global keeps nationwide holidays and drops regional ones.
            .Where(h => h.Types is null || h.Types.Length == 0 || h.Types.Contains("Public"))
            .Where(h => h.Date.Year == year)
            .GroupBy(h => h.Date).Select(g => g.First()) // remove duplicates, just in case
            .ToList();
        
        if(wanted.Count == 0)
            throw new InvalidOperationException($"No public holidays found for {year}.");
        
        
        // save everything in one transaction, so we don't end up with a half-imported year if something goes wrong.
        using var transaction = db.BeginTransaction();
        
        var takenDates = db.NonWorkingDays.ToList().Select(d => d.Date).ToHashSet();
        foreach (var holiday in wanted)
        {
            if (takenDates.Contains(holiday.Date))
                continue; // the owner of the system may have already added this date as a company day, so we don't want to overwrite it.
            
            Insert(holiday.Date, holiday.LocalName, NonWorkingDayKinds.PublicHoliday, actorUserId);
        }

        changeLog.Add(actorUserId, $"Public holidays for {year} imported");
        transaction.Commit();

        return GetRange(new DateOnly(year, 1, 1), new DateOnly(year, 12, 31))
            .Where(d => d.Kind == NonWorkingDayKinds.PublicHoliday).ToList();
        
        
    }
    
    // Company days typed in by the system owner
    public Guid AddCompanyDay(DateOnly date, string description, Guid actorUserId)
    {
        var today = DateOnly.FromDateTime(DateTime.Today);
        if (date <= today)
            throw new ArgumentException("Invalid date. Please specify a date in the future.");
        
        if (date.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday)
            throw new ArgumentException("Invalid date. Please specify a weekday.");
        
        var existing = db.NonWorkingDays.ToList().FirstOrDefault(d => d.Date == date);
        if (existing != null)
            throw new InvalidOperationException("A non-working day already exists for this date.");
        
        var id = Insert(date, description.Trim(), NonWorkingDayKinds.CompanyDay, actorUserId);
        changeLog.Add(actorUserId, $"Company day {date:yyyy-MM-dd} ({description.Trim()}) added");
        return id;
    }
    
    public void RemoveCompanyDay(Guid id, Guid actorUserId)
    {
        var day = db.NonWorkingDays.SingleOrDefault(d => d.Id == id)
                  ?? throw new KeyNotFoundException("Non-working day not found.");
        
        if (day.Kind != NonWorkingDayKinds.CompanyDay)
            throw new InvalidOperationException("Public holidays come from the calendar. Only company days can be removed.");
        
        if(day.Date <= DateOnly.FromDateTime(DateTime.Today))
            throw new InvalidOperationException("Only future company days can be removed.");
        
        
        // A pending or approved request across this date was calculated WITHOUT this day costing hours.
        // Removing it now would make that calculation wrong.
        var covered = db.HolidayRequests.ToList().Any(r =>
            HolidayRequestStatuses.BlocksDates(r.Status)
            && r.StartDate <= day.Date && r.EndDate >= day.Date);
        if (covered)
            throw new InvalidOperationException("A holiday request covers this date. Reject or cancel it first.");

        using var transaction = db.BeginTransaction();
        db.Delete(day);
        changeLog.Add(actorUserId, $"Company day {day.Date:yyyy-MM-dd} ({day.Name}) removed");
        transaction.Commit();
    }
    
    // Helper methods
    private Guid Insert(DateOnly date, string name, string kind, Guid actorUserId)
    {
        var row = new NonWorkingDay
        {
            Date = date,
            Name = name,
            Kind = kind,
            CreatedByUserId = actorUserId,
            CreatedAtUtc = DateTime.UtcNow
        };
        db.Insert(row);
        return row.Id;
    }
    
    private static NonWorkingDayDto ToDto(NonWorkingDay d) =>
        new(d.Id, d.Date, d.Name, d.Kind);
}