using System.Globalization;
using Infra;
using Infra.Entities;
using LinqToDB;

namespace Service;

public static class LedgerAccounts
{
    public const string Week15 = "Week15"; // week 1-5 the holiday act
    public const string Week6 = "Week6"; // week 6 the KL agreement
    
}

public static class LedgerEntryTypes
{
    public const string Accrual = "Accrual"; //  holiday earned, taken, expiry are added  later
}

public class LedgerService(AppDataConnection db, HolidayRuleService rules)
{
    private const decimal DaysPerWeek = 5m; // the m after 5 make it a decimal, so we can do decimal math without casting
    private static readonly DateOnly FirstAccuralMonth = new(2020, 9, 1); // the first month that the new holiday act took effect
    
    // calculated entry that is not saved yet
    private record NewEntry(string Account, DateOnly EntryDate, int Hundredths, string Note);
    
    private static DateOnly Today => DateOnly.FromDateTime(DateTime.Today);
    
    // Returns the employee ID for the given user ID
    public int GetEmployeeIdForUser(int userId)
    {
        var employee = db.Employees.SingleOrDefault(e => e.UserId == userId)
            ?? throw new KeyNotFoundException("No employee found for the given user ID.");
        return employee.Id;
    }

    public List<LedgerEntryDto> GetEntries(int employeeId)
    {
        var employee = GetEmployee(employeeId);
        PostMissingAccruals(employee);
        
        return db.LedgerEntries.Where(e => e.EmployeeId == employeeId)
            .OrderBy(e => e.EntryDate).ThenBy(e =>e.Id).Select(ToDto).ToList();
    }
    
    // Returns the balance for the given employee on the given date. The balance is calculated from the ledger entries and any missing accruals are posted to the ledger.
    public BalanceDto GetBalance(int employeeId, DateOnly date)
    {
        var today = Today;
        if(date> today.AddYears(2))
            throw new ArgumentException("Balance cannot be calculated for a date more than 2 years in the future.");
    
                var employee = GetEmployee(employeeId);
        PostMissingAccruals(employee);
        
        var posted = db.LedgerEntries.Where(e => e.EmployeeId == employeeId ).ToList()
            .Where(e => e.EntryDate <= date).ToList();
            
        // Months after today: calculated for the answer(just to know how long can i take if i wait until this month , Not saved
        var projected = date > today ? CalculateAccruals(employee, date) : new List<NewEntry>();

        var lines = new List<BalanceLineDto>
        {
            BuildLine(LedgerAccounts.Week15, posted, projected, date),
            BuildLine(LedgerAccounts.Week6, posted, projected, date)
        };
        return new BalanceDto (employeeId, date, projected.Count > 0, lines);

    }
    
    // Saves every month that is over and not yet in the ledger. Safe to call again and again
    private void PostMissingAccruals(Employee employee)
    {
        var missing = CalculateAccruals(employee, Today);
        if (missing.Count == 0)
            return;

        using var transaction = db.BeginTransaction();
        foreach (var entry in missing)
        {
            db.Insert(new LedgerEntry
            {
                EmployeeId = employee.Id,
                Account = entry.Account,
                EntryType = LedgerEntryTypes.Accrual,
                EntryDate = entry.EntryDate,
                Hundredths = entry.Hundredths,
                RequestId = null,
                Note = entry.Note,
                CreatedByUserId = null,
                CreatedAtUtc = DateTime.UtcNow
            });
        }
        transaction.Commit();


    }
    
    // Walks month by month from the hire month and works out what was earned.
    // Only returns months that are over (month end <= upTo) and not already saved.
    private List<NewEntry> CalculateAccruals(Employee employee, DateOnly upTo)
    {
        var result = new List<NewEntry>();
        var schedule = db.WorkScheduleDays.Where(d => d.EmployeeId == employee.Id).ToList();
        
        // which accruals are already saved. one account and one date identifies one
        var alreadyPosted = db.LedgerEntries.Where(e => e.EmployeeId == employee.Id && e.EntryType == LedgerEntryTypes.Accrual)
            .ToList().Select(e => (e.Account, e.EntryDate)).ToHashSet();

        var endDate = employee.EndDate;
        
        
        var hireMonth = new DateOnly(employee.HireDate.Year, employee.HireDate.Month, 1); 
        var month = hireMonth> FirstAccuralMonth ? hireMonth : FirstAccuralMonth;


        while (true)
        {
            var monthEnd = month.AddMonths(1).AddDays(-1); //September: 1 October minus one day gives 30 September.
            if (monthEnd > upTo) // an accrual is posted when the month is over
                break;
            if(endDate.HasValue && month > endDate.Value) // the employee is already gone
                break;
            
            //The days of this month the person was employed
            var workedFrom = month > employee.HireDate ? month : employee.HireDate;
            var workedTo = endDate.HasValue && endDate.Value < monthEnd ? endDate.Value : monthEnd;
            
            var daysWorked = workedTo.DayNumber - workedFrom.DayNumber + 1; // inclusive
            var fullMonth = workedFrom == month && workedTo == monthEnd;
            
            // The schedule in force on the last day worked this month.
            var weeklyHours = EmployeeService.WeeklyHoursOn(schedule, workedTo);
            
            // weeks 1-5 days earned x weekly hours / 5
            if(!alreadyPosted.Contains((LedgerAccounts.Week15, monthEnd)))
            {
                var days = fullMonth
                    ? rules.GetDecimal(HolidayRuleKeys.Week15DaysPerMonth, month)
                    : rules.GetDecimal(HolidayRuleKeys.Week15DaysPerCalendarDay, month) * daysWorked;
                
                var hours = days * weeklyHours / DaysPerWeek;
                //We write down how the number was calculated, so the accountant can see it
                var note = string.Create(CultureInfo.InvariantCulture, $"{days:0.####} days x {weeklyHours:0.##} h/week / 5");
                result.Add(new NewEntry(LedgerAccounts.Week15, monthEnd, ToHundredths(hours), note)); // InvariantCulture means "always use the dot as the decimal point"
            }
            
            // week 6 (full time hours x(weekly hours / 37)
            if (rules.GetBool(HolidayRuleKeys.Week6Enabled, month) && !alreadyPosted.Contains((LedgerAccounts.Week6, monthEnd)))
            {
                var fullTimeWeekly = rules.GetDecimal(HolidayRuleKeys.FullTimeWeeklyHours, month);
                var fullTimeHours = fullMonth 
                    ? rules.GetDecimal(HolidayRuleKeys.Week6HoursPerMonth, month)
                    : rules.GetDecimal(HolidayRuleKeys.Week6HoursPerCalendarDay, month) * daysWorked;
                var hours = fullTimeHours * weeklyHours / fullTimeWeekly;
                //We write down how the number was calculated, so the accountant can see it
                var note = string.Create(CultureInfo.InvariantCulture, $"{fullTimeHours:0.####} h x {weeklyHours:0.##}  / {fullTimeWeekly:0.##} h");
                result.Add(new NewEntry(LedgerAccounts.Week6, monthEnd, ToHundredths(hours), note));
            }
            month = month.AddMonths(1);
        }
        return result;
    }
    
    // helper methods
    private static BalanceLineDto BuildLine(string account, List<LedgerEntry> posted, List<NewEntry> projected, DateOnly date)
    {
        // Saved and calculated entries get the same simple DTO, so we can combine them and sort by date.
        var rows = posted.Where(e => e.Account == account).Select(e => (e.EntryType, e.EntryDate, e.Hundredths))
            .Concat(projected.Where(p => p.Account == account)
                .Select(p => (EntryType: LedgerEntryTypes.Accrual, p.EntryDate, p.Hundredths)))
            .ToList();
        
        var total = rows.Sum(r => r.Hundredths);
        var available = rows.Where(r => IsUsable(account, r.EntryType, r.EntryDate, date)).Sum(r => r.Hundredths);
        return new BalanceLineDto(account, total/100m, available/100m);
    }
    
    // Week 6 hours earned in year Y can first be used on 1 May of year Y+1. Everything else is usable at once.
    private static bool IsUsable(string account, string entryType, DateOnly entryDate, DateOnly on)
    {
        if (account != LedgerAccounts.Week6 || entryType != LedgerEntryTypes.Accrual)
            return true;
        
        return new DateOnly(entryDate.Year + 1, 5, 1) <= on;
    }
    
    //15.392 hours => 1539 hundredths Always the same rounding rule. halves go up
    private static int ToHundredths(decimal hours) => 
        (int)Math.Round(hours * 100m, MidpointRounding.AwayFromZero); // AwayFromZero means that 1.5 rounds to 2, -1.5 rounds to -2
    
    private Employee GetEmployee(int employeeId) =>
        db.Employees.SingleOrDefault(e => e.Id == employeeId)
        ?? throw new KeyNotFoundException("Employee not found");
    
    private static LedgerEntryDto ToDto(LedgerEntry e) =>
        new(e.Id,e.Account, e.EntryType, e.EntryDate, e.Hundredths / 100m, e.RequestId, e.Note);
    
    







}