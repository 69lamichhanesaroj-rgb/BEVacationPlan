using System.Data;
using System.Globalization;
using Infra;
using Infra.Entities;
using LinqToDB;

namespace Service;

public class HolidayRequestsStatuses
{
    public const string Pending = "Pending";
    public const string Approved = "Approved";
    public const string Rejected = "Rejected";
    public const string Withdrawn = "Withdrawn";
    
}

public class HolidayRequestService(
    AppDataConnection db,
    LedgerService ledger,
    HolidayRuleService rules,
    NonWorkingDayService nonWorkingDays)
{
    // The result of checking a request. Nothing is saved by the check itself
    private record Evaluation(int Hundredths, List<RequestDayDto> Days,
        decimal AvailableBefore, decimal AvailableAfter, List<string> Problems);
    
    private static DateOnly Today => DateOnly.FromDateTime(DateTime.Today);
    
    //
    public RequestPreviewDto Preview(int userId, string account, DateOnly start, DateOnly end)
    {
        var employeeId = ledger.GetEmployeeIdForUser(userId);
        var e = Evaluate(employeeId,account, start, end);

        return new RequestPreviewDto(account, start, end, e.Hundredths / 100m, e.Days, e.AvailableBefore,
            e.AvailableAfter, e.Problems.Count == 0, e.Problems);
    }

    public int Submit(int userId, string account, DateOnly start, DateOnly end, string? comment)
    {
        var employeeId = ledger.GetEmployeeIdForUser(userId);
        var e = Evaluate(employeeId, account, start, end); //// the server checks again, never trust the client
        
        if (e.Problems.Count > 0)
            throw new InvalidOperationException(string.Join(" ", e.Problems));
        
        return db.InsertWithInt32Identity(new HolidayRequest
        {
            EmployeeId = employeeId,
            Account = account,
            StartDate = start,
            EndDate = end,
            Hundredths = e.Hundredths,
            Comment = string.IsNullOrWhiteSpace(comment) ? null : comment.Trim(),
            Status = HolidayRequestsStatuses.Pending,
            CreatedAtUtc = DateTime.UtcNow
        });
    }
    
    public void Withdraw(int userId, int requestId)
    {
        var employeeId = ledger.GetEmployeeIdForUser(userId);
        
        // Filtering on EmployeeId too: a user can only withdraw their own requests, not someone else's.
        var request = db.HolidayRequests.SingleOrDefault(r => r.Id == requestId && r.EmployeeId == employeeId)
            ?? throw new InvalidOperationException("Request not found.");
            
        if (request.Status != HolidayRequestsStatuses.Pending)
            throw new InvalidOperationException("Only pending requests can be withdrawn. For approved holiday,ask the accountant to cancel it.");
        
        
        request.Status = HolidayRequestsStatuses.Withdrawn;
        request.DecidedByUserId = userId;
        request.DecidedAtUtc = DateTime.UtcNow;
        db.Update(request);
    }
    
    public List<HolidayRequestDto> GetMine(int userId)
    {
        var employeeId = ledger.GetEmployeeIdForUser(userId);
        return ToDtos(db.HolidayRequests.Where(r => r.EmployeeId == employeeId).ToList());
    }
    
    //Accountant
    public List<HolidayRequestDto> GetAll(string? status)
    {
        var requests = db.HolidayRequests.ToList();
        if (!string.IsNullOrEmpty(status))
        {
            string[] allowed = [HolidayRequestsStatuses.Pending, HolidayRequestsStatuses.Approved, 
                HolidayRequestsStatuses.Rejected, HolidayRequestsStatuses.Withdrawn];
            
            if(!allowed.Contains(status))
                throw new ArgumentException($"Status must be one of: {string.Join(", ", allowed)}");
            
            requests = requests.Where(r => allowed.Contains(r.Status)).ToList();
        }
        return ToDtos(requests);
        
    }

    private Evaluation Evaluate(int employeeId, string account, DateOnly start, DateOnly end)
    {
        var today = Today;

        // Checking input that makes no sense at all
        if (account != LedgerAccounts.Week15 && account != LedgerAccounts.Week6)
            throw new ArgumentException("Account must be 'Week15' or 'Week6'.");
        if (end < start)
            throw new ArgumentException("The end date cannot be before the start date.");
        if (start < today)
            throw new ArgumentException("A holiday cannot start in the past.");
        if (start > today.AddYears(1))
            throw new ArgumentException("A holiday can be requested at most 1 year ahead.");
        if (end.DayNumber - start.DayNumber > 365)
            throw new ArgumentException("A request can cover at most one year.");
        if (account == LedgerAccounts.Week6 && !rules.GetBool(HolidayRuleKeys.Week6Enabled, start))
            throw new ArgumentException("The sixth holiday week is not enabled for that date.");

        var employee = db.Employees.SingleOrDefault(e => e.Id == employeeId)
                       ?? throw new KeyNotFoundException("Employee not found.");

        if (start < employee.HireDate)
            throw new ArgumentException("A holiday cannot start before the hire date.");
        if (employee.EndDate.HasValue && end > employee.EndDate.Value)
            throw new ArgumentException("A holiday cannot end after the employment end date.");


        // the cost go through every date in the range, skipping weekends and non-working days, and summing up the cost of each day.
        var schedule = db.WorkScheduleDays.Where(d => d.EmployeeId == employee.Id).ToList();
        var nonWorking = nonWorkingDays.GetRange(start, end).ToDictionary(d => d.Date, d => d.Name);

        var days = new List<RequestDayDto>();
        var totalMinutes = 0;

        for (var date = start; date <= end; date = date.AddDays(1))
        {
            if (date.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday)
            {
                days.Add(new RequestDayDto(date, 0m, "Weekend"));
                continue;
            }

            if (nonWorking.TryGetValue(date, out var holidayName))
            {
                days.Add(new RequestDayDto(date, 0m, holidayName));
                continue;
            }

            var minutes = EmployeeService.WorkMinutesOn(schedule, date);
            if (minutes == 0)
            {
                days.Add(new RequestDayDto(date, 0m, "No Work Schedule"));
                continue;
            }

            totalMinutes += minutes;
            days.Add(new RequestDayDto(date, Math.Round(minutes / 60m, 2), ""));
        }

        var hundredths =
            (int)Math.Round(totalMinutes / 60m * 100, MidpointRounding.AwayFromZero); // convert to hundredths of hours
        var hours = hundredths / 100m;

        var problems = new List<string>();

        if(hundredths == 0)
            problems.Add("The request covers no working days, so there is nothing to request.");
        var overlap = db.HolidayRequests.Where(r => r.EmployeeId == employee.Id).ToList()
            .FirstOrDefault(r => (r.Status == HolidayRequestsStatuses.Pending || r.Status == HolidayRequestsStatuses.Approved)
                                 && r.StartDate <= end && r.EndDate >= start);
        if(overlap != null)
            problems.Add($"The request overlaps with an existing {overlap.Status} request from {overlap.StartDate:yyyy-MM-dd} to {overlap.EndDate:yyyy-MM-dd}.");
        
        // What is available on the start date? Pending requests are not in the ledger yet, so we reserve them.

        var line = ledger.GetBalance(employee.Id, start).Accounts.Single(a => a.Account == account);
        var reserved = db.HolidayRequests.Where(r => r.EmployeeId == employee.Id && r.Account == account).ToList()
            .Where(r => r.Status == HolidayRequestsStatuses.Pending).Sum(r => r.Hundredths)/100m;
        
        var availableBefore = line.AvailableHours - reserved;
        var availableAfter = availableBefore - hours;
        
        //Weeks 1-5 may go into debt (rule: DebtMaxWeeks, in this person's hours)
        var floor = 0m;
        if (account == LedgerAccounts.Week15)
        {
            var weeklyHours = EmployeeService.WeeklyHoursOn(schedule, start);
            floor = -rules.GetDecimal(HolidayRuleKeys.DebtMaxWeeks, start) * weeklyHours; //  -1 × 37 = -37
        }

        if (availableAfter < floor)
        {
            problems.Add(account == LedgerAccounts.Week15
                ? $"Not enough holiday. You have {Fmt(availableBefore)} h available on {start:yyyy-MM-dd} and this request needs {Fmt(hours)} h. A debt of up to {Fmt(-floor)} h is allowed."
                : $"Not enough week-6 hours. You have {Fmt(availableBefore)} h available on {start:yyyy-MM-dd} and this request needs {Fmt(hours)} h. Week-6 hours earned in a year can first be used on 1 May the year after.");
        }
        
        // The balance on the next 31 August must be 0 or more (weeks 1-5)
        if (account == LedgerAccounts.Week15)
        {
            // Take 31 August of the start year, and if it has already passed, use next year's
            var aug31 = new DateOnly(start.Year, 8, 31);
            if(aug31<start)
                aug31 = aug31.AddYears(1);
            
            var atYearEnd = ledger.GetBalance(employee.Id,aug31).Accounts.Single(a => a.Account == account).TotalHours;
            var afterYearEnd = atYearEnd - reserved - hours;
            
            if(afterYearEnd < 0)
                problems.Add($"On {aug31:yyyy-MM-dd} your balance would be {Fmt(afterYearEnd)} h. It must be 0 or more on 31 August.");
        }

        return new Evaluation(hundredths, days, availableBefore, availableAfter, problems);
    }
    
    // helper methods
    private static string Fmt(decimal value) => value.ToString("0.##", CultureInfo.InvariantCulture);

    private List<HolidayRequestDto> ToDtos(List<HolidayRequest> requests)
    {
        var names = db.Employees.ToList().ToDictionary(e => e.Id, e => e.FullName);

        return requests
            .OrderByDescending(r => r.StartDate)
            .Select(r => new HolidayRequestDto(r.Id, r.EmployeeId, names.GetValueOrDefault(r.EmployeeId, "?"),
                r.Account, r.StartDate, r.EndDate, r.Hundredths / 100m, r.Status, r.Comment, r.CreatedAtUtc))
            .ToList();
    }
}