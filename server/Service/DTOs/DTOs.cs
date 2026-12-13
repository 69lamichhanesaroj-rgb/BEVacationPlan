using System.ComponentModel.DataAnnotations;

namespace Service;

//A DTO (data transfer object) is the exact shape of what goes in or out of the API.
//We use them so we never expose entities like User directly, since that would leak the hash and salt.

public record LoginRequest([Required, EmailAddress] string Email, [Required] string Password); //[Required] means ASP.NET automatically answers 400 Bad Request if someone sends a login with no username or password
public record LoginResponse(string Token, Guid Id, string Email, string Role);

public record RoleDto(Guid Id, string RoleName);

public record UserDto(Guid Id, string Email, string Role);

public record WorkDayDto(int Weekday, string? From, string? To);  // From/To as "HH:mm". Both null = day off.


public record CreateUserRequest(
    [Required, EmailAddress] string Email,
    Guid RoleId,
    [Required, MinLength(6)] string Password);

public record UpdateUserRequest(
    [Required, EmailAddress] string Email,
    Guid RoleId,
    string? Password); //Password is string? (nullable) because on an update, leaving it empty means “keep the current password”.
    
    
public record CreateEmployeeRequest(
    [Required, EmailAddress] string Email,
    [Required, MinLength(6)] string Password,
    [Required, MinLength(2)] string FullName,
    DateOnly HireDate,
    [Required] List<WorkDayDto> Days);  


public record EmployeeDto(Guid Id,Guid UserId, string Email, string FullName, DateOnly HireDate,DateOnly? EndDate, decimal WeeklyHours);

public record DeactivateEmployeeRequest(DateOnly EndDate); // this is a soft delete pattern the record is kept for history

public record UpdateEmployeeRequest(
    [Required, MinLength(2)] string FullName,
    [Required, EmailAddress] string Email);

// One version of an employee's work schedule. Days always has Monday to Friday (weekday 1-5), From/To null = day off.
public record WorkScheduleDto(Guid EmployeeId, DateOnly ValidFrom, List<WorkDayDto> Days);

// A new schedule version. ValidFrom must be a Monday, the old versions are kept as history.
public record AddScheduleRequest(DateOnly ValidFrom, [Required] List<WorkDayDto> Days);

public record HolidayRuleDto(Guid Id, string Key, string Value, DateOnly EffectiveFrom, Guid? CreatedByUserId, DateTime CreatedAtUtc);

public record AddHolidayRuleRequest([Required] string Key, [Required] string Value, DateOnly EffectiveFrom);

public record ApplyPresetRequest([Required] string PresetName, DateOnly EffectiveFrom);

public record NonWorkingDayDto(Guid Id, DateOnly Date, string Name, string Kind);
public record AddCompanyDayRequest(
    DateOnly Date,
    [Required, MinLength(2), MaxLength(100)] string Name);
    
public record LedgerEntryDto(Guid Id, string Account, string EntryType, DateOnly EntryDate, decimal Hours, Guid? RequestId, string Note, DateOnly? ExpiresOn);

public record ExpiryFlagDto(Guid EmployeeId, string EmployeeName, string Account, DateOnly ExpiresOn, int DaysLeft,
    decimal RemainingHours, decimal MustBeTakenHours, decimal TransferOrPayoutHours, string Advice);

public record SettlementDto(Guid EmployeeId, string EmployeeName, string Account, string Kind, DateOnly Date, decimal Hours, string Note);
public record BalanceLineDto(string Account, decimal TotalHours, decimal AvailableHours);

public record BalanceDto(Guid EmployeeId, DateOnly Date, bool IncludesProjection, List<BalanceLineDto> Accounts);

public record SubmitHolidayRequest([Required] string Account, DateOnly StartDate, DateOnly EndDate, string? Comment);
public record RequestDayDto(DateOnly Date, decimal Hours, string Note);

public record RequestPreviewDto(string Account, DateOnly StartDate, DateOnly EndDate, decimal TotalHours,
    List<RequestDayDto> Days, decimal AvailableBefore, decimal AvailableAfter, bool CanSubmit, List<string> Problems);

public record HolidayRequestDto(Guid Id, Guid EmployeeId, string EmployeeName, string Account, DateOnly StartDate,
    DateOnly EndDate, decimal Hours, string Status, string? Comment, DateTime CreatedAtUtc, string? DecisionNote, DateTime? DecidedAtUtc);

public record DecideRequest(string? Note);

public record CancellationReasonRequest([Required, MinLength(3)] string Reason);

public record RequestEventDto(string EventType, string By, DateTime AtUtc, string? Note);

public record TransferOptionDto(string Account, DateOnly SourceExpiresOn, DateOnly Deadline, DateOnly NewExpiresOn,
    decimal RemainingHours, decimal MaxTransferableHours);

public record TransferOptionsDto(bool Enabled, string? Message, List<TransferOptionDto> Options);

public record SubmitTransferRequest([Required] string Account, DateOnly SourceExpiresOn, decimal Hours, string? Comment);

public record ApproveTransferRequest([Required, MinLength(3)] string AgreementReference, string? Note);

// Answer of the endpoints that only change a status (approve, reject, withdraw...).
public record StatusDto(string Status);

public record TransferRequestDto(Guid Id, Guid EmployeeId, string EmployeeName, string Account, DateOnly SourceExpiresOn,
    decimal Hours, string Status, string? Comment, DateTime CreatedAtUtc, string? AgreementReference,
    string? DecisionNote, DateTime? DecidedAtUtc);

// One holiday period of one person. No hours, no account, no comment, colleagues see only the dates.
public record CalendarPeriodDto(DateOnly StartDate, DateOnly EndDate, string Status);   // "Approved" or "Pending"

public record CalendarEmployeeDto(Guid EmployeeId, string Name, List<CalendarPeriodDto> Periods);

// ClosedReason is "Weekend", a holiday name, or null on a normal working day.
public record CalendarDayDto(DateOnly Date, string? ClosedReason, int Scheduled, int Absent, int Present);

public record CalendarDto(DateOnly From, DateOnly To, List<CalendarEmployeeDto> Employees, List<CalendarDayDto> Days);

public record OutlookDto(string Account, DateOnly StartDate, DateOnly EndDate, int WorkingDays, decimal TotalHours,
    decimal AvailableOnStart, List<string> Problems);


// Type is Illness, ParentalLeave, Strike or Other. The dates must be inside the approved holiday.
public record ReportObstacleRequest(Guid HolidayRequestId, [Required] string Type, DateOnly FromDate, DateOnly ToDate,
    [Required, MinLength(3)] string DocumentationReference);

public record ObstacleDto(Guid Id, Guid HolidayRequestId, Guid EmployeeId, string EmployeeName, string Type,
    DateOnly FromDate, DateOnly ToDate, decimal Hours, string DocumentationReference, string Status,
    DateTime CreatedAtUtc, string? DecisionNote, DateTime? DecidedAtUtc);

// By is the email of who did it, or "System"
public record ChangeLogEntryDto(Guid Id, DateTime AtUtc, string By, string Text);
