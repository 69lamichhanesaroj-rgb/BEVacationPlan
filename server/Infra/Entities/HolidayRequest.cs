using LinqToDB.Mapping;

namespace Infra.Entities;

[Table(Name = "HolidayRequests")]
public class HolidayRequest
{
    [PrimaryKey]
    public Guid Id { get; set; } = Guid.NewGuid();

    [Column(Name = "EmployeeId"), NotNull]
    public Guid EmployeeId { get; set; }

    [Column(Name = "Account"), NotNull]
    public string Account { get; set; } = string.Empty;      // "Week15" or "Week6"

    [Column(Name = "StartDate"), NotNull]
    public DateOnly StartDate { get; set; }

    [Column(Name = "EndDate"), NotNull]
    public DateOnly EndDate { get; set; }

    [Column(Name = "Hundredths"), NotNull]
    public int Hundredths { get; set; }                      // the cost in hours x 100, fixed at submit time

    [Column(Name = "Status"), NotNull]
    public string Status { get; set; } = string.Empty;       // Pending, Approved, Rejected, Withdrawn

    [Column(Name = "Comment")]
    public string? Comment { get; set; }                     // the employee's note (optional)

    [Column(Name = "CreatedAtUtc"), NotNull]
    public DateTime CreatedAtUtc { get; set; }

    [Column(Name = "DecidedByUserId")]
    public Guid? DecidedByUserId { get; set; }                // who approved, rejected or withdrew

    [Column(Name = "DecidedAtUtc")]
    public DateTime? DecidedAtUtc { get; set; }

    [Column(Name = "DecisionNote")]
    public string? DecisionNote { get; set; }                // the accountant's reason (Step 13)
}