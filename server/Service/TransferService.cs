using System.Globalization;
using Infra;
using Infra.Entities;
using LinqToDB;

namespace Service;

public class TransferService(AppDataConnection db, LedgerService ledger, HolidayRuleService rules, ChangeLogService changeLog)
{
    private static DateOnly Today => DateOnly.FromDateTime(DateTime.Today);
    
    // What can I transfer, and how much?
    public TransferOptionsDto GetOptions(Guid userId)
    {
        var employeeId = ledger.GetEmployeeIdForUser(userId);
        var today = Today;

        if (!rules.GetBool(HolidayRuleKeys.TransferEnabled, today))
            return new TransferOptionsDto(false, "Transferring holiday to the next period is not allowed at the moment.", []);

        return new TransferOptionsDto(true, null, BuildOptions(employeeId, today, null));
    }
    
    public Guid Submit(Guid userId, string account, DateOnly sourceExpiresOn, decimal hours, string? comment)
    {
        var employeeId = ledger.GetEmployeeIdForUser(userId);
        var today = Today;

        // ----- nonsense input -> ArgumentException (400) -----
        if (account != LedgerAccounts.Week15 && account != LedgerAccounts.Week6)
            throw new ArgumentException("Account must be 'Week15' or 'Week6'.");
        if (hours <= 0 || decimal.Round(hours, 2) != hours)
            throw new ArgumentException("Hours must be a positive number with at most two decimals.");

        // does it fit the rules and the data ? 
        if (!rules.GetBool(HolidayRuleKeys.TransferEnabled, today))
            throw new InvalidOperationException("Transferring holiday to the next period is not allowed at the moment.");

        var option = BuildOptions(employeeId, today, null)
                         .FirstOrDefault(o => o.Account == account && o.SourceExpiresOn == sourceExpiresOn)
                     ?? throw new InvalidOperationException(
                         "There is nothing to transfer from that period right now. See GET /api/transfer/options.");

        if (hours > option.MaxTransferableHours)
            throw new InvalidOperationException(
                $"At most {Fmt(option.MaxTransferableHours)} h can be transferred from that period.");

        var row = new TransferRequest
        {
            EmployeeId = employeeId,
            Account = account,
            SourceExpiresOn = sourceExpiresOn,
            Hundredths = (int)(hours * 100m),
            Status = HolidayRequestStatuses.Pending,
            Comment = CleanNote(comment),
            CreatedAtUtc = DateTime.UtcNow
        };

        using var transaction = db.BeginTransaction();
        db.Insert(row);
        Log(userId, row, "submitted");
        transaction.Commit();
        return row.Id;
    }
    
    public void Withdraw(Guid userId, Guid requestId)
    {
        var employeeId = ledger.GetEmployeeIdForUser(userId);

        // Filtering on EmployeeId too: someone else's request looks exactly like "not found".
        var request = db.TransferRequests.SingleOrDefault(r => r.Id == requestId && r.EmployeeId == employeeId)
                      ?? throw new KeyNotFoundException("Transfer request not found.");

        if (request.Status != HolidayRequestStatuses.Pending)
            throw new InvalidOperationException("Only pending transfer requests can be withdrawn.");

        using var transaction = db.BeginTransaction();
        request.Status = HolidayRequestStatuses.Withdrawn;
        request.DecidedByUserId = userId;
        request.DecidedAtUtc = DateTime.UtcNow;
        db.Update(request);
        Log(userId, request, "withdrawn");
        transaction.Commit();
    }
    
    public List<TransferRequestDto> GetMine(Guid userId)
    {
        var employeeId = ledger.GetEmployeeIdForUser(userId);
        return ToDtos(db.TransferRequests.Where(r => r.EmployeeId == employeeId).ToList());
    }

    // For Accountant/ System owner
    public List<TransferRequestDto> GetAll(string? status)
    {
        var requests = db.TransferRequests.ToList();

        if (!string.IsNullOrWhiteSpace(status))
        {
            string[] allowed = [HolidayRequestStatuses.Pending, HolidayRequestStatuses.Approved,
                HolidayRequestStatuses.Rejected, HolidayRequestStatuses.Withdrawn];
            if (!allowed.Contains(status))
                throw new ArgumentException($"Status must be one of: {string.Join(", ", allowed)}.");

            requests = requests.Where(r => r.Status == status).ToList();
        }

        return ToDtos(requests);
    }
    
    public void Approve(Guid accountantUserId, Guid requestId, string agreementReference, string? note)
    {
        if (string.IsNullOrWhiteSpace(agreementReference))
            throw new ArgumentException("A reference to the written agreement is required.");

        var request = db.TransferRequests.SingleOrDefault(r => r.Id == requestId)
                      ?? throw new KeyNotFoundException("Transfer request not found.");

        if (request.Status != HolidayRequestStatuses.Pending)
            throw new InvalidOperationException(
                $"Only pending requests can be approved. This one is {request.Status.ToLowerInvariant()}.");

        // Check everything again with today's facts. The request must not count against itself.
        var today = Today;

        if (!rules.GetBool(HolidayRuleKeys.TransferEnabled, today))
            throw new InvalidOperationException("Transferring holiday is not allowed at the moment.");

        var option = BuildOptions(request.EmployeeId, today, request.Id)
                         .FirstOrDefault(o => o.Account == request.Account && o.SourceExpiresOn == request.SourceExpiresOn)
                     ?? throw new InvalidOperationException(
                         "The transfer window for that period is closed, or there is nothing left to transfer.");

        var hours = request.Hundredths / 100m;
        if (hours > option.MaxTransferableHours)
            throw new InvalidOperationException(
                $"Only {Fmt(option.MaxTransferableHours)} h can be transferred from that period now.");

        var cleanReference = agreementReference.Trim();
        
        using var transaction = db.BeginTransaction();

        db.Insert(new LedgerEntry
        {
            EmployeeId = request.EmployeeId,
            Account = request.Account,
            EntryType = LedgerEntryTypes.TransferOut,
            EntryDate = today,
            Hundredths = -request.Hundredths, // leaves the old period
            RequestId = request.Id, // the TRANSFER request (see the entry type)
            Note = $"Transferred to the next period. Agreement: {cleanReference}",
            ExpiresOn = request.SourceExpiresOn,
            CreatedByUserId = accountantUserId,
            CreatedAtUtc = DateTime.UtcNow
        });

        db.Insert(new LedgerEntry
        {
            EmployeeId = request.EmployeeId,
            Account = request.Account,
            EntryType = LedgerEntryTypes.TransferIn,
            EntryDate = today,
            Hundredths = request.Hundredths, // arrives in the next period
            RequestId = request.Id,
            Note = $"Transferred from the period ending {request.SourceExpiresOn:yyyy-MM-dd}. Agreement: {cleanReference}",
            ExpiresOn = request.SourceExpiresOn.AddYears(1),   // one year later
            CreatedByUserId = accountantUserId,
            CreatedAtUtc = DateTime.UtcNow
        });

        request.Status = HolidayRequestStatuses.Approved;
        request.DecidedByUserId = accountantUserId;
        request.DecidedAtUtc = DateTime.UtcNow;
        request.DecisionNote = CleanNote(note);
        request.AgreementReference = cleanReference;
        db.Update(request);
        Log(accountantUserId, request, $"approved (agreement: {cleanReference})");

        transaction.Commit();
    }
    
    public void Reject(Guid accountantUserId, Guid requestId, string? note)
    {
        if (string.IsNullOrWhiteSpace(note))
            throw new ArgumentException("A reason is required when rejecting a request.");

        var request = db.TransferRequests.SingleOrDefault(r => r.Id == requestId)
                      ?? throw new KeyNotFoundException("Transfer request not found.");

        if (request.Status != HolidayRequestStatuses.Pending)
            throw new InvalidOperationException(
                $"Only pending requests can be rejected. This one is {request.Status.ToLowerInvariant()}.");

        using var transaction = db.BeginTransaction();
        request.Status = HolidayRequestStatuses.Rejected;
        request.DecidedByUserId = accountantUserId;
        request.DecidedAtUtc = DateTime.UtcNow;
        request.DecisionNote = note.Trim();
        db.Update(request);                                    // the ledger is NOT touched
        Log(accountantUserId, request, "rejected");
        transaction.Commit();
    }
    
     // helper methods

    // Which lots may be transferred from today, and how much? excludeRequestId = a request we are approving.
    private List<TransferOptionDto> BuildOptions(Guid employeeId, DateOnly today, Guid? excludeRequestId)
    {
        var schedule = db.WorkScheduleDays.Where(d => d.EmployeeId == employeeId).ToList();
        var maxDays = rules.GetDecimal(HolidayRuleKeys.TransferMaxDays, today);

        var pending = db.TransferRequests.Where(r => r.EmployeeId == employeeId).ToList()
            .Where(r => r.Status == HolidayRequestStatuses.Pending && r.Id != excludeRequestId)
            .ToList();

        var result = new List<TransferOptionDto>();

        foreach (var lot in ledger.GetOpenLots(employeeId))
        {
            var windowOpens = ExpiryCalendar.EarningEnds(lot.Account, lot.ExpiresOn);
            var deadline = ExpiryCalendar.TransferDeadline(lot.Account, lot.ExpiresOn);

            if (today <= windowOpens || today > deadline)
                continue;                                       // the window is not open

            // One week of this person's hours (the rule says how many days that is).
            var oneWeek = EmployeeService.WeeklyHoursOn(schedule, lot.ExpiresOn);
            var cap = maxDays * oneWeek / 5m;

            // Hours already promised in other pending requests are not available again.
            var reserved = pending
                .Where(r => r.Account == lot.Account && r.SourceExpiresOn == lot.ExpiresOn)
                .Sum(r => r.Hundredths) / 100m;

            var max = Math.Min(lot.RemainingHours - reserved, cap - lot.TransferredOutHours - reserved);
            max = Math.Round(max, 2);

            if (max <= 0)
                continue;

            result.Add(new TransferOptionDto(lot.Account, lot.ExpiresOn, deadline,
                lot.ExpiresOn.AddYears(1), lot.RemainingHours, max));
        }

        return result;
    }

    private void Log(Guid byUserId, TransferRequest request, string what)
    {
        var name = db.Employees.Single(e => e.Id == request.EmployeeId).FullName;
        changeLog.Add(byUserId, $"Transfer request of {name} ({Fmt(request.Hundredths / 100m)} h {request.Account}): {what}");
    }

    private static string Fmt(decimal value) => value.ToString("0.##", CultureInfo.InvariantCulture);

    private static string? CleanNote(string? note) =>
        string.IsNullOrWhiteSpace(note) ? null : note.Trim();

    private List<TransferRequestDto> ToDtos(List<TransferRequest> requests)
    {
        var names = db.Employees.ToList().ToDictionary(e => e.Id, e => e.FullName);

        return requests
            .OrderByDescending(r => r.CreatedAtUtc)
            .Select(r => new TransferRequestDto(r.Id, r.EmployeeId, names.GetValueOrDefault(r.EmployeeId, "?"),
                r.Account, r.SourceExpiresOn, r.Hundredths / 100m, r.Status, r.Comment, r.CreatedAtUtc,
                r.AgreementReference, r.DecisionNote, r.DecidedAtUtc))
            .ToList();
    }
}