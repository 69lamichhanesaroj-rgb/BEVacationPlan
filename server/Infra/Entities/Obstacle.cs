using LinqToDB.Mapping;

namespace Infra.Entities;

// A holiday obstacle (illness, parental leave, strike...) reported on an approved holiday.
// When the accountant approves it, the hours of these days are given back.
[Table(Name = "Obstacles")]
public class Obstacle
{
    [PrimaryKey]
    public Guid Id { get; set; } = Guid.NewGuid();

    [Column(Name = "HolidayRequestId"), NotNull]
    public Guid HolidayRequestId { get; set; }

    [Column(Name = "EmployeeId"), NotNull]
    public Guid EmployeeId { get; set; }

    [Column(Name = "Type"), NotNull]
    public string Type { get; set; } = string.Empty; // Illness, ParentalLeave, Strike, Other

    [Column(Name = "FromDate"), NotNull]
    public DateOnly FromDate { get; set; }

    [Column(Name = "ToDate"), NotNull]
    public DateOnly ToDate { get; set; }

    [Column(Name = "Hundredths"), NotNull]
    public int Hundredths { get; set; } // the hours of the affected working days x 100

    [Column(Name = "DocumentationReference"), NotNull]
    public string DocumentationReference { get; set; } = string.Empty; // e.g. the number of a doctor's note

    [Column(Name = "Status"), NotNull]
    public string Status { get; set; } = string.Empty; // Pending, Approved, Rejected

    [Column(Name = "CreatedAtUtc"), NotNull]
    public DateTime CreatedAtUtc { get; set; }

    [Column(Name = "DecidedByUserId")]
    public Guid? DecidedByUserId { get; set; }

    [Column(Name = "DecidedAtUtc")]
    public DateTime? DecidedAtUtc { get; set; }

    [Column(Name = "DecisionNote")]
    public string? DecisionNote { get; set; }
}
