using LinqToDB.Mapping;
namespace Infra.Entities;

//Rows are only inserted and never updated or deleted, so we don't need to track the actorUserId or timestamps.
[Table(Name = "LedgerEntries")]
public class LedgerEntry
{
    [PrimaryKey]
    public Guid Id { get; set; } = Guid.NewGuid();
    
    [Column(Name = "EmployeeId"), NotNull]
    public Guid EmployeeId { get; set; }
    
    [Column(Name = "Account"), NotNull] // week 1-5 or week 6
    public string Account { get; set; } = string.Empty;
    
    [Column(Name = "EntryType"), NotNull] // Accrual, Adjustment, Correction, Taken etc. will come later
    public string EntryType { get; set; } = string.Empty;

    [Column(Name = "EntryDate"), NotNull] // the day the entry takes effect
    public DateOnly EntryDate { get; set; }

    [Column(Name = "Hundredths"), NotNull]  // hours x 100, positive = earned, negative = spent

    public int Hundredths { get; set; }

    [Column(Name = "RequestId")]   // null = posted by the system
    public Guid? RequestId { get; set; }
    
    [Column(Name = "CreatedAtUtc"), NotNull]
    public DateTime CreatedAtUtc { get; set; }
    
    [Column(Name = "Note"), NotNull]
    public string Note { get; set; } = string.Empty;
    
    [Column(Name = "CreatedByUserId")]
    public Guid? CreatedByUserId { get; set; }
    
    [Column(Name = "ExpiresOn")]
    public DateOnly? ExpiresOn { get; set; } // the last day these hours can be used (set on accruals and settlements)
}