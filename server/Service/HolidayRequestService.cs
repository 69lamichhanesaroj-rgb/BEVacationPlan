using System.Data;
using System.Globalization;
using Infra;
using Infra.Entities;
using LinqToDB;

namespace Service;

public static class HolidayRequestStatuses
{
    public const string Pending = "Pending";
    public const string Approved = "Approved";
    public const string Rejected = "Rejected";
    public const string Withdrawn = "Withdrawn";
    public const string CancellationRequested = "CancellationRequested"; // approved, but the employee asked to cancel it
    public const string Cancelled = "Cancelled"; // the accountant agreed and the hours were given back

    // Statuses where the dates are still taken, they block overlapping requests and company-day removal.
    public static bool BlocksDates(string status) =>
        status is Pending or Approved or CancellationRequested;
}

public static class HolidayRequestEventTypes
{
    public const string Submitted = "Submitted";
    public const string Withdrawn = "Withdrawn";
    public const string Approved = "Approved";
    public const string Rejected = "Rejected";
    public const string CancellationRequested = "CancellationRequested";
    public const string CancellationApproved = "CancellationApproved";
    public const string CancellationDenied = "CancellationDenied";
}

public class HolidayRequestService(
    AppDataConnection db,
    LedgerService ledger,
    HolidayRuleService rules,
    NonWorkingDayService nonWorkingDays,
    ChangeLogService changeLog)
{
    // The result of checking a request. Nothing is saved by the check itself
    private record Evaluation(int Hundredths, List<RequestDayDto> Days,
        decimal AvailableBefore, decimal AvailableAfter, List<string> Problems);
    
    private static DateOnly Today => DateOnly.FromDateTime(DateTime.Today);
    
    
    public RequestPreviewDto Preview(Guid userId, string account, DateOnly start, DateOnly end)
    {
        var employeeId = ledger.GetEmployeeIdForUser(userId);
        var e = Evaluate(employeeId,account, start, end);

        return new RequestPreviewDto(account, start, end, e.Hundredths / 100m, e.Days, e.AvailableBefore,
            e.AvailableAfter, e.Problems.Count == 0, e.Problems);
    }

    public Guid Submit(Guid userId, string account, DateOnly start, DateOnly end, string? comment)
    {
        var employeeId = ledger.GetEmployeeIdForUser(userId);
        var e = Evaluate(employeeId, account, start, end); // the server checks again, never trust the client
        
        if (e.Problems.Count > 0)
            throw new InvalidOperationException(string.Join(" ", e.Problems));
        var cleanComment = CleanNote(comment);
        using var transaction = db.BeginTransaction();
        
        var holidayRequest = new HolidayRequest
        {
            EmployeeId = employeeId,
            Account = account,
            StartDate = start,
            EndDate = end,
            Hundredths = e.Hundredths,
            Comment = string.IsNullOrWhiteSpace(comment) ? null : comment.Trim(),
            Status = HolidayRequestStatuses.Pending,
            CreatedAtUtc = DateTime.UtcNow
        };
        db.Insert(holidayRequest);
        var id = holidayRequest.Id;
        AddEvent(id, HolidayRequestEventTypes.Submitted, userId, cleanComment);
        transaction.Commit();
        return id;
    }
    
    public void Withdraw(Guid userId, Guid requestId)
    {
        var employeeId = ledger.GetEmployeeIdForUser(userId);
        
        // Filtering on EmployeeId too, a user can only withdraw their own requests, not someone else's.
        var request = db.HolidayRequests.SingleOrDefault(r => r.Id == requestId && r.EmployeeId == employeeId)
            ?? throw new InvalidOperationException("Request not found.");
            
        if (request.Status != HolidayRequestStatuses.Pending)
            throw new InvalidOperationException("Only pending requests can be withdrawn. For approved holiday,ask the accountant to cancel it.");

        using var transaction = db.BeginTransaction();
        
        request.Status = HolidayRequestStatuses.Withdrawn;
        request.DecidedByUserId = userId;
        request.DecidedAtUtc = DateTime.UtcNow;
        db.Update(request);
        AddEvent(request.Id, HolidayRequestEventTypes.Withdrawn, userId, null);
        
        transaction.Commit();
    }
    
    public List<HolidayRequestDto> GetMine(Guid userId)
    {
        var employeeId = ledger.GetEmployeeIdForUser(userId);
        return ToDtos(db.HolidayRequests.Where(r => r.EmployeeId == employeeId).ToList());
    }

    // to know how long can i take off ?
    public OutlookDto OutLook(Guid userId, string account, DateOnly start)
    {
        var employeeId = ledger.GetEmployeeIdForUser(userId);
        // The first check also validates the input(account,start date)
        var first = Evaluate(employeeId, account, start, start);

        // A request fits when it has no problem
        bool Fits(Evaluation evaluation) =>
            evaluation.Problems.Count == 0 ||
            (evaluation.Hundredths == 0 && evaluation.Problems.Count == 1);

        Evaluation? TryEvaluate(DateOnly end)
        {
            try
            {

                return Evaluate(employeeId, account, start, end);
            }
            catch (ArgumentException)
            {
                return null;
            }
        }

        var best = first;
        var low = start;

        if (Fits(first))
        {
            var high = start.AddDays(364); // the longest request we allow
            // Binary search, try the middle. If it fits, the answer is there or later. If not, it is earlier.
            while (low < high)
            {
                var mid = low.AddDays((high.DayNumber - low.DayNumber + 1) / 2);   // rounded up, so the loop always moves
                var candidate = TryEvaluate(mid);

                if (candidate is not null && Fits(candidate))
                {
                    low = mid;
                    best = candidate;
                }
                else
                {
                    high = mid.AddDays(-1);
                }
            }
        }

        var workingDays = Fits(first) ? best.Days.Count(d => d.Hours > 0) : 0;
        var lastWorkingDay = best.Days.LastOrDefault(d => d.Hours > 0)?.Date ?? start;

        var problems = new List<string>();
        if (workingDays == 0)
            problems = (TryEvaluate(start.AddDays(6)) ?? first).Problems;

        return new OutlookDto(account, start, lastWorkingDay, workingDays, best.Hundredths / 100m,
            best.AvailableBefore, problems);
    }
    
    
    //Accountant
    public List<HolidayRequestDto> GetAll(string? status)
    {
        var requests = db.HolidayRequests.ToList();
        if (!string.IsNullOrEmpty(status))
        {
            string[] allowed = [HolidayRequestStatuses.Pending, HolidayRequestStatuses.Approved,
                HolidayRequestStatuses.Rejected, HolidayRequestStatuses.Withdrawn,
                HolidayRequestStatuses.CancellationRequested, HolidayRequestStatuses.Cancelled];
            
            if(!allowed.Contains(status))
                throw new ArgumentException($"Status must be one of: {string.Join(", ", allowed)}");
            
            requests = requests.Where(r => allowed.Contains(r.Status)).ToList();
        }
        return ToDtos(requests);
        
    }
    
public void Approve(Guid accountantUserId, Guid requestId, string? note)
{
    var request = db.HolidayRequests.SingleOrDefault(r => r.Id == requestId)
                  ?? throw new KeyNotFoundException("Request not found.");

    if (request.Status != HolidayRequestStatuses.Pending)
        throw new InvalidOperationException(
            $"Only pending requests can be approved. This one is {request.Status.ToLowerInvariant()}.");

    if (request.StartDate < Today)
        throw new InvalidOperationException("This holiday has already started. Reject it instead.");

    // Check everything again. The request must not count against itself.
    Evaluation e;
    try
    {
        e = Evaluate(request.EmployeeId, request.Account, request.StartDate, request.EndDate, request.Id);
    }
    catch (ArgumentException ex)
    {
        // The accountant sent nothing wrong, so this is a conflict (409), not a bad request (400).
        throw new InvalidOperationException("This request is no longer valid: " + ex.Message);
    }

    if (e.Problems.Count > 0)
        throw new InvalidOperationException("Cannot approve: " + string.Join(" ", e.Problems));

    // checks are done before the transaction
    using var transaction = db.BeginTransaction();

    db.Insert(new LedgerEntry
    {
        EmployeeId = request.EmployeeId,
        Account = request.Account,
        EntryType = LedgerEntryTypes.Taken,
        EntryDate = request.StartDate,
        Hundredths = -e.Hundredths, // NEGATIVE because this is what lowers the balance
        RequestId = request.Id,
        Note = string.Create(CultureInfo.InvariantCulture,
            $"Holiday {request.StartDate:yyyy-MM-dd} to {request.EndDate:yyyy-MM-dd}"),
        CreatedByUserId = accountantUserId,
        CreatedAtUtc = DateTime.UtcNow
    });

    request.Hundredths = e.Hundredths;                 // the hours actually spent
    request.Status = HolidayRequestStatuses.Approved;
    request.DecidedByUserId = accountantUserId;
    request.DecidedAtUtc = DateTime.UtcNow;
    request.DecisionNote = CleanNote(note);
    db.Update(request);
    AddEvent(requestId, HolidayRequestEventTypes.Approved, accountantUserId, request.DecisionNote);

    transaction.Commit();   // ledger entry and new status together
}

public void Reject(Guid accountantUserId, Guid requestId, string? note)
{
    if (string.IsNullOrWhiteSpace(note))
        throw new ArgumentException("A reason is required when rejecting a request.");

    var request = db.HolidayRequests.SingleOrDefault(r => r.Id == requestId)
                  ?? throw new KeyNotFoundException("Request not found.");

    if (request.Status != HolidayRequestStatuses.Pending)
        throw new InvalidOperationException(
            $"Only pending requests can be rejected. This one is {request.Status.ToLowerInvariant()}.");

    using var transaction = db.BeginTransaction();
    
    request.Status = HolidayRequestStatuses.Rejected;
    request.DecidedByUserId = accountantUserId;
    request.DecidedAtUtc = DateTime.UtcNow;
    request.DecisionNote = note.Trim();
    db.Update(request); // the ledger is NOT touched
    
    AddEvent(request.Id, HolidayRequestEventTypes.Rejected, accountantUserId, request.DecisionNote);

    transaction.Commit();
}

// The employee ask accountant for request cancellation for approved holiday. Nothing changes in the ledger yet.
public void RequestCancellation(Guid userId, Guid requestId, string reason)
{
    var employeeId = ledger.GetEmployeeIdForUser(userId);

    var request = db.HolidayRequests.SingleOrDefault(r => r.Id == requestId && r.EmployeeId == employeeId)
                  ?? throw new KeyNotFoundException("Request not found.");

    if (request.Status != HolidayRequestStatuses.Approved)
        throw new InvalidOperationException(
            $"Only approved holiday can be cancelled. This request is {request.Status.ToLowerInvariant()}.");

    if (request.StartDate <= Today)
        throw new InvalidOperationException("This holiday has already started or been used, so it cannot be cancelled.");

    // An approved obstacle has already rebooked this holiday in the ledger
    if (db.Obstacles.Any(o => o.HolidayRequestId == request.Id && o.Status == HolidayRequestStatuses.Approved))
        throw new InvalidOperationException("This holiday has an approved obstacle, so it cannot be cancelled.");

    using var transaction = db.BeginTransaction();

    request.Status = HolidayRequestStatuses.CancellationRequested;
    db.Update(request);
    AddEvent(request.Id, HolidayRequestEventTypes.CancellationRequested, userId, reason.Trim());

    transaction.Commit();
}

// The accountant says yes and the hours come back.
public void ApproveCancellation(Guid accountantUserId, Guid requestId, string? note)
{
    var request = db.HolidayRequests.SingleOrDefault(r => r.Id == requestId)
                  ?? throw new KeyNotFoundException("Request not found.");

    if (request.Status != HolidayRequestStatuses.CancellationRequested)
        throw new InvalidOperationException(
            $"There is no cancellation request to approve. This request is {request.Status.ToLowerInvariant()}.");

    if (request.StartDate <= Today)
        throw new InvalidOperationException(
            "This holiday has already started, so it can no longer be cancelled. Deny the cancellation instead.");

    // The entry we are undoing, the "Taken" row that approval wrote.
    var taken = db.LedgerEntries.ToList()
                    .SingleOrDefault(e => e.RequestId == request.Id && e.EntryType == LedgerEntryTypes.Taken)
                ?? throw new InvalidOperationException("The ledger entry for this holiday was not found.");

    using var transaction = db.BeginTransaction();

    db.Insert(new LedgerEntry
    {
        EmployeeId = request.EmployeeId,
        Account = taken.Account,
        EntryType = LedgerEntryTypes.Restored,
        EntryDate = taken.EntryDate,            // the same date as "Taken", the two cancel out exactly
        Hundredths = -taken.Hundredths,         // positive because the hours come back
        RequestId = request.Id,
        Note = string.Create(CultureInfo.InvariantCulture,
            $"Cancelled holiday {request.StartDate:yyyy-MM-dd} to {request.EndDate:yyyy-MM-dd}"),
        CreatedByUserId = accountantUserId,
        CreatedAtUtc = DateTime.UtcNow
    });

    request.Status = HolidayRequestStatuses.Cancelled;
    db.Update(request);
    AddEvent(request.Id, HolidayRequestEventTypes.CancellationApproved, accountantUserId, CleanNote(note));

    transaction.Commit();   // ledger entry and status 
}

// The accountant says No and the holiday stays approved, and the reason is recorded.
public void DenyCancellation(Guid accountantUserId, Guid requestId, string? note)
{
    if (string.IsNullOrWhiteSpace(note))
        throw new ArgumentException("A reason is required when denying a cancellation.");

    var request = db.HolidayRequests.SingleOrDefault(r => r.Id == requestId)
                  ?? throw new KeyNotFoundException("Request not found.");

    if (request.Status != HolidayRequestStatuses.CancellationRequested)
        throw new InvalidOperationException(
            $"There is no cancellation request to deny. This request is {request.Status.ToLowerInvariant()}.");

    using var transaction = db.BeginTransaction();

    request.Status = HolidayRequestStatuses.Approved;     // back to approved, the ledger was never touched
    db.Update(request);
    AddEvent(request.Id, HolidayRequestEventTypes.CancellationDenied, accountantUserId, note.Trim());

    transaction.Commit();
}

// Employees see their own requests,the accountant and owner see all.
public List<RequestEventDto> GetEvents(Guid userId, bool seeAll, Guid requestId)
{
    var request = db.HolidayRequests.SingleOrDefault(r => r.Id == requestId)
                  ?? throw new KeyNotFoundException("Request not found.");

    if (!seeAll && request.EmployeeId != ledger.GetEmployeeIdForUser(userId))
        throw new KeyNotFoundException("Request not found.");     // someone else's request looks like "not found"

    var users = db.Users.ToList().ToDictionary(u => u.Id, u => u.Email);

    return db.HolidayRequestEvents.Where(e => e.RequestId == requestId).ToList()
        .OrderBy(e => e.AtUtc)
        .Select(e => new RequestEventDto(e.EventType, users.GetValueOrDefault(e.ByUserId, "?"), e.AtUtc, e.Note))
        .ToList();
}

    private Evaluation Evaluate(Guid employeeId, string account, DateOnly start, DateOnly end, Guid? excludeRequestId = null)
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
            .FirstOrDefault(r => r.Id != excludeRequestId
                                 && HolidayRequestStatuses.BlocksDates(r.Status)
                                 && r.StartDate <= end && r.EndDate >= start);
        if(overlap != null)
            problems.Add($"The request overlaps with an existing {overlap.Status} request from {overlap.StartDate:yyyy-MM-dd} to {overlap.EndDate:yyyy-MM-dd}.");
        
        // What is available on the start date? Pending requests are not in the ledger yet, so we reserve them.

        var line = ledger.GetBalance(employee.Id, start).Accounts.Single(a => a.Account == account);
        var reserved = db.HolidayRequests.Where(r => r.EmployeeId == employee.Id && r.Account == account).ToList()
            .Where(r => r.Status == HolidayRequestStatuses.Pending &&  r.Id != excludeRequestId).Sum(r => r.Hundredths)/100m;
        
        var availableBefore = line.AvailableHours - reserved;
        var availableAfter = availableBefore - hours;
        
        //Weeks 1-5 may go into debt ( our rule: DebtMaxWeeks, in this person's hours)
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
                r.Account, r.StartDate, r.EndDate, r.Hundredths / 100m, r.Status, r.Comment, r.CreatedAtUtc, r.DecisionNote, r.DecidedAtUtc))
            .ToList();
        
        
    }
    private void AddEvent(Guid requestId, string eventType, Guid byUserId, string? note)
    {
        db.Insert(new HolidayRequestEvent
        {
            RequestId = requestId,
            EventType = eventType,
            ByUserId = byUserId,
            AtUtc = DateTime.UtcNow,
            Note = note
        });

        // The same event also goes into the change log, so the admin sees everything in one place
        var request = db.HolidayRequests.Single(r => r.Id == requestId);
        var name = db.Employees.Single(e => e.Id == request.EmployeeId).FullName;
        changeLog.Add(byUserId, $"Holiday request of {name} ({request.StartDate:yyyy-MM-dd} to {request.EndDate:yyyy-MM-dd}): {eventType}");
    }

    private static string? CleanNote(string? note) =>
        string.IsNullOrWhiteSpace(note) ? null : note.Trim();
}