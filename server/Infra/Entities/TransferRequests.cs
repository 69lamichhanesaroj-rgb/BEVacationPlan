using LinqToDB.Mapping;

namespace Infra.Entities;

[Table(Name = "TransferRequests")]
public class TransferRequest
{
    [PrimaryKey]
    public Guid Id { get; set; } = Guid.NewGuid();

    [Column(Name = "EmployeeId"), NotNull]
    public Guid EmployeeId { get; set; }

    [Column(Name = "Account"), NotNull]
    public string Account { get; set; } = string.Empty;

    [Column(Name = "SourceExpiresOn"), NotNull]
    public DateOnly SourceExpiresOn { get; set; } // which lot of hours the transfer comes from

    [Column(Name = "Hundredths"), NotNull]
    public int Hundredths { get; set; }

    [Column(Name = "Status"), NotNull]
    public string Status { get; set; } = string.Empty; // Pending, Approved, Rejected, Withdrawn

    [Column(Name = "Comment")]
    public string? Comment { get; set; }

    [Column(Name = "CreatedAtUtc"), NotNull]
    public DateTime CreatedAtUtc { get; set; }

    [Column(Name = "DecidedByUserId")]
    public Guid? DecidedByUserId { get; set; }

    [Column(Name = "DecidedAtUtc")]
    public DateTime? DecidedAtUtc { get; set; }

    [Column(Name = "DecisionNote")]
    public string? DecisionNote { get; set; }

    [Column(Name = "AgreementReference")]
    public string? AgreementReference { get; set; } // the written agreement the accountant recorded
}