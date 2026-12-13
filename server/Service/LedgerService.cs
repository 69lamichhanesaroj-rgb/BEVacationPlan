﻿using System.Globalization;
using Infra;
using Infra.Entities;
using LinqToDB;

namespace Service;

public static class LedgerAccounts
{
    public const string Week15 = "Week15";   // weeks 1-5, the Holiday Act
    public const string Week6 = "Week6";     // week 6, the KL agreement
}

public static class LedgerEntryTypes
{
    public const string Accrual = "Accrual";         // holiday earned (+)
    public const string Taken = "Taken";             // holiday spent, written when a request is approved (-)
    public const string Restored = "Restored";       // holiday given back, written when a cancellation is approved (+)
    public const string PaidOut = "PaidOut";         // expired hours that are paid out (-)
    public const string Forfeited = "Forfeited";     // expired hours of the first 4 weeks that go to the holiday fund (-)
    public const string TransferOut = "TransferOut"; //hours moved out of a period (-). RequestId = the TRANSFER request
    public const string TransferIn = "TransferIn";   //the same hours arriving in the next period (+)
}

// When do earned hours expire, and when may they be transferred? Fixed by the Holiday Act and the KL agreement.
public static class ExpiryCalendar
{
    // Weeks 1-5: earned 1 Sep - 31 Aug, usable until 31 Dec of the following year.
    public static DateOnly Week15Expiry(DateOnly earnedOn)
    {
        var holidayYearStart = earnedOn.Month >= 9 ? earnedOn.Year : earnedOn.Year - 1;
        return new DateOnly(holidayYearStart + 1, 12, 31);
    }

    // Week 6: earned in calendar year Y, usable 1 May Y+1 - 30 Apr Y+2.
    public static DateOnly Week6Expiry(DateOnly earnedOn) => new(earnedOn.Year + 2, 4, 30);

    // The first day hours with this expiry date can be used.
    public static DateOnly UsableFrom(string account, DateOnly expiresOn) =>
        account == LedgerAccounts.Week6 ? expiresOn.AddYears(-1).AddDays(1) : DateOnly.MinValue;

    // the last day of the period in which these hours were earned.
    // Weeks 1-5: 31 August before the expiry year. Week 6: 31 December two years before the expiry.
    public static DateOnly EarningEnds(string account, DateOnly expiresOn) =>
        account == LedgerAccounts.Week6 ? new DateOnly(expiresOn.Year - 2, 12, 31) : new DateOnly(expiresOn.Year - 1, 8, 31);

    // the last day a written transfer agreement can be made.
    // Weeks 1-5: 31 December (the expiry date). Week 6: 30 September in the year before the expiry.
    public static DateOnly TransferDeadline(string account, DateOnly expiresOn) =>
        account == LedgerAccounts.Week6 ? new DateOnly(expiresOn.Year - 1, 9, 30) : expiresOn;
}

// hours that have not expired yet, grouped by expiry date. Used by the transfer logic.
public record OpenLot(string Account, DateOnly ExpiresOn, decimal RemainingHours, decimal TransferredOutHours);

public class LedgerService(AppDataConnection db, HolidayRuleService rules)
{
    private const decimal DaysPerWeek = 5m; // the m after 5 make it a decimal, so we can do decimal math without casting
    private static readonly DateOnly FirstAccrualMonth = new(2020, 9, 1);  // the first month that the new holiday act took effect
    private static readonly string[] Accounts = [LedgerAccounts.Week15, LedgerAccounts.Week6];

    // calculated entry that is not saved yet
    private record NewEntry(string Account, string EntryType, DateOnly EntryDate, int Hundredths, DateOnly? ExpiresOn, string Note);

    // One ledger line, saved or calculated, in one simple shape.
    private record Row(string Account, string EntryType, DateOnly EntryDate, int Hundredths, DateOnly? ExpiresOn, Guid? RequestId);

    // All hours with the same expiry date. Remaining and TransferredOut are in hundredths.
    private class Lot
    {
        public DateOnly ExpiresOn { get; init; }
        public int Remaining { get; set; }
        public int TransferredOut { get; set; }   // how much of this lot has already been moved to the next period
    }

    private static DateOnly Today => DateOnly.FromDateTime(DateTime.Today);

    
    public Guid GetEmployeeIdForUser(Guid userId)
    {
        var employee = db.Employees.SingleOrDefault(e => e.UserId == userId)
                       ?? throw new KeyNotFoundException("This login has no employee profile.");
        return employee.Id;
    }

    // The statement: every entry, oldest first.
    public List<LedgerEntryDto> GetEntries(Guid employeeId)
    {
        var employee = GetEmployee(employeeId);
        BringUpToDate(employee);

        return db.LedgerEntries.Where(e => e.EmployeeId == employeeId).ToList()
            .OrderBy(e => e.EntryDate).ThenBy(e => e.CreatedAtUtc)
            .Select(ToDto).ToList();
    }

    // The balance on a date. A date in the future includes months and expiries that have not happened yet.
    public BalanceDto GetBalance(Guid employeeId, DateOnly date)
    {
        var today = Today;
        if (date > today.AddYears(3))
            throw new ArgumentException("The date can be at most 3 years ahead.");

        var employee = GetEmployee(employeeId);
        BringUpToDate(employee);

        var saved = LoadRows(employeeId);

        // Months after today: calculated for the answer(just to know how long can i take if i wait until this month , Not saved
        var projected = new List<NewEntry>();
        if (date > today)
        {
            var accruals = CalculateAccruals(employee, date);
            projected.AddRange(accruals);

            // Expiry is worked out from the saved rows plus the projected accruals.
            var withAccruals = saved.Concat(accruals.Select(ToRow)).ToList();
            projected.AddRange(CalculateExpiries(employee, withAccruals, date));
        }

        var all = saved.Concat(projected.Select(ToRow)).Where(r => r.EntryDate <= date).ToList();

        var lines = new List<BalanceLineDto>
        {
            BuildLine(LedgerAccounts.Week15, all, date),
            BuildLine(LedgerAccounts.Week6, all, date)
        };

        return new BalanceDto(employeeId, date, projected.Count > 0, lines);
    }

    // What expires when, for one employee.
    public List<ExpiryFlagDto> GetExpiryFlags(Guid employeeId)
    {
        var employee = GetEmployee(employeeId);
        BringUpToDate(employee);
        return BuildFlags(employee, LoadRows(employee.Id));
    }

    // the hours that have not expired yet, per expiry date. The transfer logic decides what can be moved.
    public List<OpenLot> GetOpenLots(Guid employeeId)
    {
        var employee = GetEmployee(employeeId);
        BringUpToDate(employee);

        var rows = LoadRows(employee.Id);
        var today = Today;
        var result = new List<OpenLot>();

        foreach (var account in Accounts)
        {
            foreach (var lot in ReplayLots(account, rows).Where(l => l.Remaining > 0 && l.ExpiresOn >= today))
                result.Add(new OpenLot(account, lot.ExpiresOn, lot.Remaining / 100m, lot.TransferredOut / 100m));
        }

        return result;
    }

    // For accounting: everything that expires within the next X days, for all current employees.
    public List<ExpiryFlagDto> GetCompanyExpiry(int withinDays)
    {
        if (withinDays < 1 || withinDays > 800)
            throw new ArgumentException("withinDays must be between 1 and 800.");

        var today = Today;
        var result = new List<ExpiryFlagDto>();

        foreach (var employee in db.Employees.ToList().Where(e => e.EndDate is null || e.EndDate >= today))
        {
            BringUpToDate(employee);
            result.AddRange(BuildFlags(employee, LoadRows(employee.Id)).Where(f => f.DaysLeft <= withinDays));
        }

        return result.OrderBy(f => f.ExpiresOn).ThenBy(f => f.EmployeeName).ToList();
    }

    // The hours that were paid out or went to the holiday fund in a period. The handover to payroll.
    public List<SettlementDto> GetSettlements(DateOnly fromDate, DateOnly toDate)
    {
        if (toDate < fromDate)
            throw new ArgumentException("'to' cannot be before 'from'.");

        var employees = db.Employees.ToList();
        foreach (var employee in employees)
            BringUpToDate(employee); // make sure everything that is due has been posted

        var names = employees.ToDictionary(e => e.Id, e => e.FullName);

        return db.LedgerEntries.ToList()
            .Where(e => (e.EntryType == LedgerEntryTypes.PaidOut || e.EntryType == LedgerEntryTypes.Forfeited)
                        && e.EntryDate >= fromDate && e.EntryDate <= toDate)
            .OrderBy(e => e.EntryDate).ThenBy(e => names[e.EmployeeId]).ThenBy(e => e.CreatedAtUtc)
            .Select(e => new SettlementDto(e.EmployeeId, names[e.EmployeeId], e.Account, e.EntryType,
                e.EntryDate, -e.Hundredths / 100m, e.Note))
            .ToList();
    }

    // Only one request at a time may post entries, otherwise two requests can try to save the same month twice.
    private static readonly object PostingLock = new();

    // Months first, then expiries (expiry needs the accruals to be saved).
    private void BringUpToDate(Employee employee)
    {
        lock (PostingLock)
        {
            Save(employee, CalculateAccruals(employee, Today));
            Save(employee, CalculateExpiries(employee, LoadRows(employee.Id), Today));
        }
    }

    // Saves calculated entries in one transaction. Safe to call again and again: nothing due = nothing saved.
    private void Save(Employee employee, List<NewEntry> entries)
    {
        if (entries.Count == 0)
            return;

        using var transaction = db.BeginTransaction();

        foreach (var entry in entries)
        {
            db.Insert(new LedgerEntry
            {
                EmployeeId = employee.Id,
                Account = entry.Account,
                EntryType = entry.EntryType,
                EntryDate = entry.EntryDate,
                Hundredths = entry.Hundredths,
                RequestId = null,
                Note = entry.Note,
                ExpiresOn = entry.ExpiresOn,
                CreatedByUserId = null,                  // null = posted by the system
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

        // Which accruals are already saved? One account + one date identifies one.
        var alreadyPosted = db.LedgerEntries
            .Where(e => e.EmployeeId == employee.Id && e.EntryType == LedgerEntryTypes.Accrual)
            .ToList()
            .Select(e => (e.Account, e.EntryDate))
            .ToHashSet();

        var endDate = employee.EndDate;   // DateOnly? : null while still employed

        var hireMonth = new DateOnly(employee.HireDate.Year, employee.HireDate.Month, 1);
        var month = hireMonth > FirstAccrualMonth ? hireMonth : FirstAccrualMonth;

        while (true)
        {
            var monthEnd = month.AddMonths(1).AddDays(-1);

            if (monthEnd > upTo)
                break;                                           // this month is not over yet
            if (endDate.HasValue && month > endDate.Value)
                break;                                           // the employee had already left

            // The days of this month the person was employed: the LATER start, the earlier end.
            var workedFrom = month > employee.HireDate ? month : employee.HireDate;
            var workedTo = endDate.HasValue && endDate.Value < monthEnd ? endDate.Value : monthEnd;

            var daysWorked = workedTo.DayNumber - workedFrom.DayNumber + 1;
            var fullMonth = workedFrom == month && workedTo == monthEnd;

            // The schedule in force on the last day worked this month.
            var weeklyHours = EmployeeService.WeeklyHoursOn(schedule, workedTo);

            // weeks 1-5: days earned x weekly hours / 5 
            if (!alreadyPosted.Contains((LedgerAccounts.Week15, monthEnd)))
            {
                var days = fullMonth
                    ? rules.GetDecimal(HolidayRuleKeys.Week15DaysPerMonth, month)
                    : rules.GetDecimal(HolidayRuleKeys.Week15DaysPerCalendarDay, month) * daysWorked;

                var hours = days * weeklyHours / DaysPerWeek;
                var note = string.Create(CultureInfo.InvariantCulture,
                    $"{days:0.####} days x {weeklyHours:0.##} h/week / 5");

                result.Add(new NewEntry(LedgerAccounts.Week15, LedgerEntryTypes.Accrual, monthEnd,
                    ToHundredths(hours), ExpiryCalendar.Week15Expiry(monthEnd), note));
            }

            // week 6: full-time hours x (weekly hours / full-time hours)
            if (rules.GetBool(HolidayRuleKeys.Week6Enabled, month)
                && !alreadyPosted.Contains((LedgerAccounts.Week6, monthEnd)))
            {
                var fullTimeWeekly = rules.GetDecimal(HolidayRuleKeys.FullTimeWeeklyHours, month);

                var fullTimeHours = fullMonth
                    ? rules.GetDecimal(HolidayRuleKeys.Week6HoursPerMonth, month)
                    : rules.GetDecimal(HolidayRuleKeys.Week6HoursPerCalendarDay, month) * daysWorked;

                var hours = fullTimeHours * weeklyHours / fullTimeWeekly;
                var note = string.Create(CultureInfo.InvariantCulture,
                    $"{fullTimeHours:0.####} h x {weeklyHours:0.##} / {fullTimeWeekly:0.##} h");

                result.Add(new NewEntry(LedgerAccounts.Week6, LedgerEntryTypes.Accrual, monthEnd,
                    ToHundredths(hours), ExpiryCalendar.Week6Expiry(monthEnd), note));
            }

            month = month.AddMonths(1);
        }

        return result;
    }
    
    // Replays one account's rows in date order and returns what is left in each expiry "lot".
    private static List<Lot> ReplayLots(string account, List<Row> allRows)
    {
        var rows = allRows.Where(r => r.Account == account).ToList();

        // A cancelled holiday: its "Taken" and "Restored" rows cancel out exactly, so we leave both out.
        var cancelled = rows.Where(r => r.EntryType == LedgerEntryTypes.Restored && r.RequestId is not null)
            .Select(r => r.RequestId).ToHashSet();

        rows = rows.Where(r => r.EntryType != LedgerEntryTypes.Restored
                               && !(r.EntryType == LedgerEntryTypes.Taken && r.RequestId is not null && cancelled.Contains(r.RequestId)))
            .ToList();

        var lots = new List<Lot>();
        var overdraft = 0;   // holiday taken that nothing could cover yet (debt, weeks 1-5)

        // On the same date, hours that arrive (accrual, transfer in) come first, so they can be used that day.
        foreach (var row in rows.OrderBy(r => r.EntryDate)
                     .ThenBy(r => (r.EntryType == LedgerEntryTypes.Accrual || r.EntryType == LedgerEntryTypes.TransferIn) ? 0 : 1))
        {
            switch (row.EntryType)
            {
                case LedgerEntryTypes.Accrual:
                case LedgerEntryTypes.TransferIn:
                {
                    var expires = row.ExpiresOn ?? throw new InvalidOperationException("An entry has no expiry date.");

                    var lot = lots.FirstOrDefault(l => l.ExpiresOn == expires);
                    if (lot is null)
                    {
                        lot = new Lot { ExpiresOn = expires };
                        lots.Add(lot);
                    }

                    var repay = Math.Min(overdraft, row.Hundredths);   // an earlier debt is paid back first
                    overdraft -= repay;
                    lot.Remaining += row.Hundredths - repay;
                    break;
                }

                case LedgerEntryTypes.Taken:
                {
                    var need = -row.Hundredths;

                    // Oldest expiry first FIFO, only lots that are usable and not expired on that date.
                    var usable = lots.Where(l => l.Remaining > 0
                                                 && l.ExpiresOn >= row.EntryDate
                                                 && ExpiryCalendar.UsableFrom(account, l.ExpiresOn) <= row.EntryDate)
                        .OrderBy(l => l.ExpiresOn).ToList();

                    foreach (var lot in usable)
                    {
                        var use = Math.Min(need, lot.Remaining);
                        lot.Remaining -= use;
                        need -= use;
                        if (need == 0)
                            break;
                    }

                    overdraft += need;   // what could not be covered is a debt
                    break;
                }

                case LedgerEntryTypes.TransferOut:
                {
                    var lot = lots.FirstOrDefault(l => l.ExpiresOn == row.ExpiresOn);
                    if (lot is not null)
                    {
                        lot.Remaining += row.Hundredths;        // negative, the hours leave this lot
                        lot.TransferredOut -= row.Hundredths;   // remember how much was moved out
                    }
                    break;
                }

                case LedgerEntryTypes.PaidOut:
                case LedgerEntryTypes.Forfeited:
                {
                    var lot = lots.FirstOrDefault(l => l.ExpiresOn == row.ExpiresOn);
                    if (lot is not null)
                        lot.Remaining += row.Hundredths;   // negative, the lot is closed
                    break;
                }
            }
        }

        return lots;
    }

    // Which lots have expired (by upTo) and not been settled yet? Returns the PaidOut 
    private List<NewEntry> CalculateExpiries(Employee employee, List<Row> rows, DateOnly upTo)
    {
        var result = new List<NewEntry>();
        var schedule = db.WorkScheduleDays.Where(d => d.EmployeeId == employee.Id).ToList();

        foreach (var account in Accounts)
        {
            // Settlement is dated the day after the last usable day.
            var expired = ReplayLots(account, rows)
                .Where(l => l.Remaining > 0 && l.ExpiresOn.AddDays(1) <= upTo)
                .OrderBy(l => l.ExpiresOn);

            foreach (var lot in expired)
            {
                var settledOn = lot.ExpiresOn.AddDays(1);

                if (account == LedgerAccounts.Week6)
                {
                    // Week 6 that is not used by 30 April is paid out.
                    result.Add(new NewEntry(account, LedgerEntryTypes.PaidOut, settledOn, -lot.Remaining, lot.ExpiresOn,
                        $"Week-6 hours earned in {lot.ExpiresOn.Year - 2} were not used by {lot.ExpiresOn:yyyy-MM-dd}: paid out"));
                    continue;
                }

                // Weeks 1-5,the 5th week (one week of this person's hours, minus what was already transferred) is paid out;
                // the rest goes to the holiday fund.
                var oneWeek = ToHundredths(EmployeeService.WeeklyHoursOn(schedule, lot.ExpiresOn));
                var fifthWeekLeft = Math.Max(0, oneWeek - lot.TransferredOut);
                var payout = Math.Min(lot.Remaining, fifthWeekLeft);
                var forfeit = lot.Remaining - payout;

                if (payout > 0)
                    result.Add(new NewEntry(account, LedgerEntryTypes.PaidOut, settledOn, -payout, lot.ExpiresOn,
                        $"5th week not taken or transferred by {lot.ExpiresOn:yyyy-MM-dd}: paid out"));

                if (forfeit > 0)
                    result.Add(new NewEntry(account, LedgerEntryTypes.Forfeited, settledOn, -forfeit, lot.ExpiresOn,
                        $"First 4 weeks not taken by {lot.ExpiresOn:yyyy-MM-dd}: goes to the holiday fund"));
            }
        }

        return result;
    }

    // What expires when, and what that means. Only lots that have NOT expired yet.
    private List<ExpiryFlagDto> BuildFlags(Employee employee, List<Row> rows)
    {
        var today = Today;
        var schedule = db.WorkScheduleDays.Where(d => d.EmployeeId == employee.Id).ToList();
        var flags = new List<ExpiryFlagDto>();

        foreach (var account in Accounts)
        {
            var open = ReplayLots(account, rows).Where(l => l.Remaining > 0 && l.ExpiresOn >= today);

            foreach (var lot in open)
            {
                var remaining = lot.Remaining / 100m;
                var expires = $"{lot.ExpiresOn:yyyy-MM-dd}";

                decimal mustBeTaken;
                decimal transferOrPayout;
                string advice;

                if (account == LedgerAccounts.Week6)
                {
                    mustBeTaken = 0m;
                    transferOrPayout = remaining;
                    advice = $"{Fmt(remaining)} h will be paid out after {expires} unless taken or transferred.";
                }
                else
                {
                    var oneWeek = EmployeeService.WeeklyHoursOn(schedule, lot.ExpiresOn);
                    var fifthWeekLeft = Math.Max(0m, oneWeek - lot.TransferredOut / 100m);
                    transferOrPayout = Math.Min(remaining, fifthWeekLeft);
                    mustBeTaken = remaining - transferOrPayout;

                    advice = mustBeTaken > 0
                        ? $"Take at least {Fmt(mustBeTaken)} h before {expires}: unused hours go to the holiday fund. The last {Fmt(transferOrPayout)} h (the 5th week) are paid out unless transferred."
                        : $"{Fmt(transferOrPayout)} h (the 5th week) will be paid out after {expires} unless taken or transferred.";
                }

                flags.Add(new ExpiryFlagDto(employee.Id, employee.FullName, account, lot.ExpiresOn,
                    lot.ExpiresOn.DayNumber - today.DayNumber, remaining, mustBeTaken, transferOrPayout, advice));
            }
        }

        return flags.OrderBy(f => f.ExpiresOn).ThenBy(f => f.Account).ToList();
    }
    
    // helper methods
    private List<Row> LoadRows(Guid employeeId) =>
        db.LedgerEntries.Where(e => e.EmployeeId == employeeId).ToList()
            .Select(e => new Row(e.Account, e.EntryType, e.EntryDate, e.Hundredths, e.ExpiresOn, e.RequestId))
            .ToList();

    private static Row ToRow(NewEntry e) =>
        new(e.Account, e.EntryType, e.EntryDate, e.Hundredths, e.ExpiresOn, null);

    // One account's line: total earned/spent, and how much of it can be used on that date.
    private static BalanceLineDto BuildLine(string account, List<Row> rows, DateOnly date)
    {
        var mine = rows.Where(r => r.Account == account).ToList();

        var total = mine.Sum(r => r.Hundredths);
        var available = mine.Where(r => IsUsable(r, date)).Sum(r => r.Hundredths);

        return new BalanceLineDto(account, total / 100m, available / 100m);
    }

    // Earned hours (accrual or transfer in) can only be used from their "usable from" date
    // (week 6: 1 May the year after). Everything else counts at once.
    private static bool IsUsable(Row row, DateOnly on)
    {
        var earned = row.EntryType == LedgerEntryTypes.Accrual || row.EntryType == LedgerEntryTypes.TransferIn;
        if (!earned || row.ExpiresOn is null)
            return true;

        return ExpiryCalendar.UsableFrom(row.Account, row.ExpiresOn.Value) <= on;
    }

    // 15.392 -> 1539. Always the same rounding rule, halves go up.
    private static int ToHundredths(decimal hours) =>
        (int)Math.Round(hours * 100m, MidpointRounding.AwayFromZero);

    private static string Fmt(decimal value) => value.ToString("0.##", CultureInfo.InvariantCulture);

    private Employee GetEmployee(Guid employeeId) =>
        db.Employees.SingleOrDefault(e => e.Id == employeeId)
        ?? throw new KeyNotFoundException("Employee not found.");

    private static LedgerEntryDto ToDto(LedgerEntry e) =>
        new(e.Id, e.Account, e.EntryType, e.EntryDate, e.Hundredths / 100m, e.RequestId, e.Note, e.ExpiresOn);
}